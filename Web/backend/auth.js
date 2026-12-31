// Đăng nhập, phiên, phân quyền và quản lý tài khoản (PostgreSQL).
import crypto from 'node:crypto';
import express from 'express';
import { query, queryAll, queryOne, withTransaction } from './db.js';
import { getDriveStorageLimit } from './drive.js';
import { getTaskOwnerInfo } from './taskStore.js';

const COOKIE_NAME = 'phien_dang_nhap';
const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,50}$/;

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export const handle = (fn) => (req, res, next) => {
  try {
    const result = fn(req, res, next);
    if (result && typeof result.catch === 'function') result.catch(next);
  } catch (error) {
    next(error);
  }
};

// ===== Mật khẩu =====

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const [scheme, saltHex, hashHex] = String(stored).split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

const DUMMY_HASH = hashPassword(crypto.randomBytes(8).toString('hex'));

export function validateUsername(name) {
  if (typeof name !== 'string' || !USERNAME_PATTERN.test(name)) {
    throw fail(400, 'Tên đăng nhập gồm 3-50 ký tự: chữ, số, dấu chấm, gạch dưới hoặc gạch ngang');
  }
  return name;
}

export function validatePassword(password, minLength = 8) {
  if (typeof password !== 'string' || password.length < minLength) {
    throw fail(400, `Mật khẩu tối thiểu ${minLength} ký tự`);
  }
  if (password.length > 200) throw fail(400, 'Mật khẩu tối đa 200 ký tự');
  if (minLength >= 8) {
    if (!/[A-Z]/.test(password)) throw fail(400, 'Mật khẩu phải có ít nhất 1 ký tự viết hoa');
    if (!/[^A-Za-z0-9]/.test(password)) throw fail(400, 'Mật khẩu phải có ít nhất 1 ký tự đặc biệt');
  }
  return password;
}

export async function ensureDefaultAdmin() {
  const row = await queryOne('SELECT COUNT(*)::int AS n FROM users');
  if ((row?.n ?? 0) > 0) return false;
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  try {
    validateUsername(username);
    validatePassword(password);
  } catch (error) {
    throw new Error(`ADMIN_USERNAME/ADMIN_PASSWORD trong .env không hợp lệ: ${error.message}`);
  }
  await query(
    "INSERT INTO users (ten_dang_nhap, mat_khau, vai_tro, bat_buoc_doi_mat_khau) VALUES ($1, $2, 'admin', 1)",
    [username, hashPassword(password)],
  );
  console.log(`Da tao tai khoan admin mac dinh "${username}" (bat buoc doi mat khau o lan dang nhap dau).`);
  return true;
}

// ===== Phiên đăng nhập =====

const sha256 = (text) => crypto.createHash('sha256').update(text).digest('hex');

function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return undefined;
}

async function createSession(req, res, userId, remember) {
  await query("DELETE FROM sessions WHERE het_han <= to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS')");
  const token = crypto.randomBytes(32).toString('hex');
  const interval = remember ? '30 days' : '12 hours';
  await query(
    "INSERT INTO sessions (ma_bam, user_id, ghi_nho, het_han) VALUES ($1, $2, $3, to_char(CURRENT_TIMESTAMP + $4::interval, 'YYYY-MM-DD HH24:MI:SS'))",
    [sha256(token), userId, remember ? 1 : 0, interval],
  );
  const maxAge = remember ? '; Max-Age=2592000' : '';
  const secure = req.secure ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax${maxAge}${secure}`);
}

function clearCookie(req, res) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${req.secure ? '; Secure' : ''}`,
  );
}

async function findUserBySession(req) {
  const token = readCookie(req, COOKIE_NAME);
  if (!token) return null;
  return queryOne(
    `SELECT u.id, u.ten_dang_nhap, u.vai_tro, u.bat_buoc_doi_mat_khau, u.han_muc_luu_tru,
            u.ho_ten, u.email, u.so_dien_thoai, u.chuc_vu, u.gioi_thieu, u.anh_dai_dien,
            s.ghi_nho, s.ma_bam
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.ma_bam = $1 AND s.het_han > to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS')`,
    [sha256(token)],
  );
}

export async function requireLogin(req, _res, next) {
  try {
    const user = await findUserBySession(req);
    if (!user) return next(fail(401, 'Chưa đăng nhập hoặc phiên đã hết hạn'));
    req.user = {
      id: user.id,
      ten_dang_nhap: user.ten_dang_nhap,
      vai_tro: user.vai_tro,
      ghi_nho: user.ghi_nho,
      bat_buoc_doi_mat_khau: user.bat_buoc_doi_mat_khau,
      han_muc_luu_tru: user.han_muc_luu_tru !== null ? Number(user.han_muc_luu_tru) : null,
      session: user.ma_bam,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

export function enforcePasswordChange(req, _res, next) {
  if (req.user.bat_buoc_doi_mat_khau) {
    return next(fail(403, 'Bạn cần đổi mật khẩu trước khi tiếp tục'));
  }
  return next();
}

export function enforceAdmin(req, _res, next) {
  if (req.user.vai_tro !== 'admin') {
    return next(fail(403, 'Bạn không có quyền thực hiện thao tác này (cần quản trị viên)'));
  }
  return next();
}

// ===== Giới hạn đăng nhập sai =====

const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map();

function recordFailure(key, limit) {
  const now = Date.now();
  let entry = failures.get(key);
  if (!entry || now - entry.since > WINDOW_MS) entry = { count: 0, since: now, lockedUntil: 0 };
  entry.count += 1;
  if (entry.count > limit) entry.lockedUntil = now + WINDOW_MS;
  failures.set(key, entry);
  return entry.count > limit;
}

function isLocked(key) {
  const entry = failures.get(key);
  return Boolean(entry && entry.lockedUntil > Date.now());
}

// ===== API xác thực (/api/auth) =====

export const authRouter = express.Router();

function isLoopback(req) {
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
}

const publicUser = (user) => ({
  ten_dang_nhap: user.ten_dang_nhap,
  vai_tro: user.vai_tro,
  bat_buoc_doi_mat_khau: Boolean(user.bat_buoc_doi_mat_khau),
  ho_ten: user.ho_ten ?? '',
  email: user.email ?? '',
  so_dien_thoai: user.so_dien_thoai ?? '',
  chuc_vu: user.chuc_vu ?? '',
  gioi_thieu: user.gioi_thieu ?? '',
  anh_dai_dien: user.anh_dai_dien ?? '',
});

function sanitizeSettings(raw) {
  if (!raw || typeof raw !== 'object') return { hasSalaryPin: false };
  const { otSalaryPinHash, otLuongThucTra, ...rest } = raw;
  return { ...rest, hasSalaryPin: Boolean(otSalaryPinHash) };
}

const salaryUnlockMap = new Map();
const SALARY_UNLOCK_TTL_MS = 15 * 60 * 1000;

function salaryUnlockKey(req) {
  const token = String(req.cookies?.[COOKIE_NAME] || req.headers.cookie || '').slice(0, 128);
  return `${req.user?.id}:${token}`;
}

function markSalaryUnlocked(req) {
  salaryUnlockMap.set(salaryUnlockKey(req), Date.now() + SALARY_UNLOCK_TTL_MS);
}

function clearSalaryUnlocked(req) {
  salaryUnlockMap.delete(salaryUnlockKey(req));
}

function isSalaryUnlocked(req) {
  const exp = salaryUnlockMap.get(salaryUnlockKey(req));
  if (!exp) return false;
  if (Date.now() > exp) {
    salaryUnlockMap.delete(salaryUnlockKey(req));
    return false;
  }
  return true;
}

function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(pin), salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPinHash(pin, stored) {
  if (typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(String(pin), salt, 32);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

async function getUserSettings(userId) {
  const row = await queryOne('SELECT settings FROM user_settings WHERE user_id = $1', [userId]);
  return sanitizeSettings(row?.settings);
}

authRouter.get(
  '/me',
  handle(async (req, res) => {
    const user = await findUserBySession(req);
    const needsSetup = (await queryOne('SELECT COUNT(*)::int AS n FROM users')).n === 0;
    res.json({
      user: user ? { ...publicUser(user), settings: await getUserSettings(user.id) } : null,
      needs_setup: needsSetup,
      can_setup: needsSetup && isLoopback(req),
    });
  }),
);

authRouter.post(
  '/setup',
  handle(async (req, res) => {
    const body = req.body ?? {};
    const count = (await queryOne('SELECT COUNT(*)::int AS n FROM users')).n;
    if (count > 0 || !isLoopback(req)) {
      throw fail(403, 'Không thể tạo tài khoản đầu tiên ở đây');
    }
    validateUsername(body.ten_dang_nhap);
    validatePassword(body.mat_khau);
    const inserted = await queryOne(
      "INSERT INTO users (ten_dang_nhap, mat_khau, vai_tro) VALUES ($1, $2, 'admin') RETURNING id",
      [body.ten_dang_nhap, hashPassword(body.mat_khau)],
    );
    await createSession(req, res, inserted.id, Boolean(body.ghi_nho));
    res.status(201).json({
      user: { ten_dang_nhap: body.ten_dang_nhap, vai_tro: 'admin', bat_buoc_doi_mat_khau: false },
    });
  }),
);

authRouter.post(
  '/login',
  handle(async (req, res) => {
    const body = req.body ?? {};
    const name = typeof body.ten_dang_nhap === 'string' ? body.ten_dang_nhap.trim() : '';
    const password = typeof body.mat_khau === 'string' ? body.mat_khau : '';
    const ip = req.ip ?? req.socket.remoteAddress ?? '';
    const pairKey = `${ip}|${name.toLowerCase()}`;
    const tooMany = 'Đăng nhập sai quá nhiều lần, hãy thử lại sau 15 phút';
    if (isLocked(pairKey) || isLocked(`ip|${ip}`)) throw fail(429, tooMany);

    const user = name
      ? await queryOne('SELECT * FROM users WHERE LOWER(ten_dang_nhap) = LOWER($1)', [name])
      : null;
    const ok = verifyPassword(password, user ? user.mat_khau : DUMMY_HASH) && Boolean(user);
    if (!ok) {
      const pairLocked = recordFailure(pairKey, 5);
      const ipLocked = recordFailure(`ip|${ip}`, 30);
      throw fail(pairLocked || ipLocked ? 429 : 401, pairLocked || ipLocked ? tooMany : 'Sai tên đăng nhập hoặc mật khẩu');
    }
    failures.delete(pairKey);
    await createSession(req, res, user.id, Boolean(body.ghi_nho));
    res.json({ user: publicUser(user) });
  }),
);

authRouter.post(
  '/logout',
  handle(async (req, res) => {
    const token = readCookie(req, COOKIE_NAME);
    if (token) await query('DELETE FROM sessions WHERE ma_bam = $1', [sha256(token)]);
    clearCookie(req, res);
    res.json({ ok: true });
  }),
);

authRouter.post(
  '/password',
  requireLogin,
  handle(async (req, res) => {
    const { mat_khau_cu: oldPassword, mat_khau_moi: newPassword } = req.body ?? {};
    const user = await queryOne('SELECT * FROM users WHERE id = $1', [req.user.id]);
    if (typeof oldPassword !== 'string' || !verifyPassword(oldPassword, user.mat_khau)) {
      throw fail(400, 'Mật khẩu hiện tại không đúng');
    }
    validatePassword(newPassword);
    if (newPassword === oldPassword) throw fail(400, 'Mật khẩu mới phải khác mật khẩu hiện tại');
    await withTransaction(async (client) => {
      await client.query('UPDATE users SET mat_khau = $1, bat_buoc_doi_mat_khau = 0 WHERE id = $2', [
        hashPassword(newPassword),
        user.id,
      ]);
      await client.query('DELETE FROM sessions WHERE user_id = $1 AND ma_bam <> $2', [user.id, req.user.session]);
    });
    res.json({ ok: true });
  }),
);

authRouter.get(
  '/settings',
  requireLogin,
  handle(async (req, res) => {
    res.json({ settings: await getUserSettings(req.user.id) });
  }),
);

authRouter.put(
  '/settings',
  requireLogin,
  handle(async (req, res) => {
    const body = req.body ?? {};
    if (typeof body !== 'object' || Array.isArray(body)) {
      throw fail(400, 'Dữ liệu cài đặt không hợp lệ');
    }
    const patch = {};
    if (body.theme !== undefined) {
      if (!['light', 'dark', 'system'].includes(body.theme)) {
        throw fail(400, 'theme phải là light, dark hoặc system');
      }
      patch.theme = body.theme;
    }
    if (body.storageViewMode !== undefined) {
      if (!['table', 'compact', 'grid'].includes(body.storageViewMode)) {
        throw fail(400, 'storageViewMode không hợp lệ');
      }
      patch.storageViewMode = body.storageViewMode;
    }
    if (body.pageSize !== undefined) {
      const ps = Number(body.pageSize);
      if (!Number.isInteger(ps) || ps < 1 || ps > 200) {
        throw fail(400, 'pageSize phải từ 1 đến 200');
      }
      patch.pageSize = ps;
    }
    if (body.sidebarCollapsed !== undefined) {
      patch.sidebarCollapsed = Boolean(body.sidebarCollapsed);
    }
    if (body.otLuongThucTra !== undefined) {
      if (!isSalaryUnlocked(req)) {
        throw fail(403, 'Vui lòng xác thực mã PIN trước khi cập nhật lương');
      }
      const salary = Number(body.otLuongThucTra);
      if (!Number.isFinite(salary) || salary < 0 || salary > 10000000000) {
        throw fail(400, 'otLuongThucTra không hợp lệ');
      }
      patch.otLuongThucTra = Math.round(salary);
    }

    const row = await queryOne(
      `INSERT INTO user_settings (user_id, settings, updated_at)
       VALUES ($1, $2::jsonb, to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS'))
       ON CONFLICT (user_id) DO UPDATE SET
         settings = COALESCE(user_settings.settings, '{}'::jsonb) || EXCLUDED.settings,
         updated_at = EXCLUDED.updated_at
       RETURNING settings`,
      [req.user.id, JSON.stringify(patch)],
    );
    res.json({ settings: sanitizeSettings(row?.settings) });
  }),
);

authRouter.post(
  '/salary-pin',
  requireLogin,
  enforcePasswordChange,
  handle(async (req, res) => {
    const body = req.body ?? {};
    const pin = String(body.pin ?? '').trim();
    if (!/^\d{4,8}$/.test(pin)) {
      throw fail(400, 'Mã PIN phải gồm 4 đến 8 chữ số');
    }
    const row = await queryOne('SELECT settings FROM user_settings WHERE user_id = $1', [req.user.id]);
    const currentHash = row?.settings?.otSalaryPinHash;
    if (currentHash) {
      const currentPin = String(body.currentPin ?? '').trim();
      if (!verifyPinHash(currentPin, currentHash)) {
        throw fail(401, 'Mã PIN hiện tại không đúng');
      }
    }
    const nextPatch = { otSalaryPinHash: hashPin(pin) };
    const updated = await queryOne(
      `INSERT INTO user_settings (user_id, settings, updated_at)
       VALUES ($1, $2::jsonb, to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS'))
       ON CONFLICT (user_id) DO UPDATE SET
         settings = COALESCE(user_settings.settings, '{}'::jsonb) || EXCLUDED.settings,
         updated_at = EXCLUDED.updated_at
       RETURNING settings`,
      [req.user.id, JSON.stringify(nextPatch)],
    );
    markSalaryUnlocked(req);
    res.json({
      settings: sanitizeSettings(updated?.settings),
      otLuongThucTra: Number(updated?.settings?.otLuongThucTra || 0),
    });
  }),
);

authRouter.post(
  '/salary-pin/verify',
  requireLogin,
  enforcePasswordChange,
  handle(async (req, res) => {
    const body = req.body ?? {};
    const pin = String(body.pin ?? '').trim();
    if (!pin) throw fail(400, 'Vui lòng nhập mã PIN');
    const row = await queryOne('SELECT settings FROM user_settings WHERE user_id = $1', [req.user.id]);
    const currentHash = row?.settings?.otSalaryPinHash;
    if (!currentHash) throw fail(400, 'Chưa thiết lập mã PIN');
    if (!verifyPinHash(pin, currentHash)) {
      throw fail(401, 'Mã PIN không đúng');
    }
    markSalaryUnlocked(req);
    res.json({ ok: true, otLuongThucTra: Number(row?.settings?.otLuongThucTra || 0) });
  }),
);

authRouter.post(
  '/salary-pin/lock',
  requireLogin,
  handle(async (req, res) => {
    clearSalaryUnlocked(req);
    res.json({ ok: true });
  }),
);

authRouter.put(
  '/profile',
  requireLogin,
  enforcePasswordChange,
  handle(async (req, res) => {
    const body = req.body ?? {};
    const cleanText = (val, max, label) => {
      if (val === undefined || val === null) return '';
      if (typeof val !== 'string') throw fail(400, `${label} không hợp lệ`);
      const trimmed = val.trim();
      if (trimmed.length > max) throw fail(400, `${label} tối đa ${max} ký tự`);
      return trimmed;
    };

    const hoTen = cleanText(body.ho_ten, 100, 'Họ và tên');
    const email = cleanText(body.email, 120, 'Email');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw fail(400, 'Email không đúng định dạng');
    }
    const sdt = cleanText(body.so_dien_thoai, 30, 'Số điện thoại');
    const chucVu = cleanText(body.chuc_vu, 100, 'Chức vụ');
    const gioiThieu = cleanText(body.gioi_thieu, 500, 'Giới thiệu');

    let anhDaiDien = '';
    if (body.anh_dai_dien !== undefined && body.anh_dai_dien !== null && body.anh_dai_dien !== '') {
      if (typeof body.anh_dai_dien !== 'string') throw fail(400, 'Ảnh đại diện không hợp lệ');
      if (
        !/^data:image\/(png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(body.anh_dai_dien) &&
        !/^https?:\/\/\S+$/i.test(body.anh_dai_dien)
      ) {
        throw fail(400, 'Ảnh đại diện phải là ảnh hợp lệ');
      }
      if (body.anh_dai_dien.length > 1_500_000) throw fail(400, 'Ảnh đại diện quá lớn (tối đa ~1 MB)');
      anhDaiDien = body.anh_dai_dien;
    }

    await query(
      `UPDATE users
       SET ho_ten = $1, email = $2, so_dien_thoai = $3, chuc_vu = $4, gioi_thieu = $5, anh_dai_dien = $6
       WHERE id = $7`,
      [hoTen, email, sdt, chucVu, gioiThieu, anhDaiDien, req.user.id],
    );

    const updated = await queryOne(
      'SELECT ten_dang_nhap, vai_tro, bat_buoc_doi_mat_khau, ho_ten, email, so_dien_thoai, chuc_vu, gioi_thieu, anh_dai_dien FROM users WHERE id = $1',
      [req.user.id],
    );
    res.json({ user: publicUser(updated) });
  }),
);

// ===== Quản lý tài khoản (/api/users, chỉ admin) =====

export const usersRouter = express.Router();

function parseUserId(req) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) throw fail(400, 'id không hợp lệ');
  return id;
}

const countAdmins = async () =>
  (await queryOne("SELECT COUNT(*)::int AS n FROM users WHERE vai_tro = 'admin'")).n;

function parseQuota(val) {
  if (val === undefined) return undefined;
  if (val === null || val === '') return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) throw fail(400, 'Hạn mức lưu trữ phải là số >= 0');
  return Math.round(n);
}

function formatGb(bytes) {
  return `${(bytes / 1024 ** 3).toFixed(2).replace(/\.00$/, '')} GB`;
}

async function assertQuotaWithinDriveLimit(nextQuota, excludeUserId = null) {
  if (nextQuota === undefined || nextQuota === null) return;
  const driveLimit = await getDriveStorageLimit();
  if (!driveLimit) return;

  if (nextQuota > driveLimit) {
    throw fail(
      400,
      `Hạn mức cấp (${formatGb(nextQuota)}) vượt quá tổng dung lượng Google Drive (${formatGb(driveLimit)})`,
    );
  }

  const row = excludeUserId
    ? await queryOne('SELECT COALESCE(SUM(han_muc_luu_tru), 0)::bigint AS total FROM users WHERE id <> $1', [
        excludeUserId,
      ])
    : await queryOne('SELECT COALESCE(SUM(han_muc_luu_tru), 0)::bigint AS total FROM users');
  const otherAllocated = Number(row?.total || 0);
  if (otherAllocated + nextQuota > driveLimit) {
    const remaining = Math.max(0, driveLimit - otherAllocated);
    throw fail(
      400,
      `Tổng hạn mức cấp cho các tài khoản (${formatGb(otherAllocated + nextQuota)}) vượt quá giới hạn Google Drive (${formatGb(driveLimit)}). Hạn mức tối đa có thể cấp thêm: ${formatGb(remaining)}.`,
    );
  }
}

usersRouter.get(
  '/',
  handle(async (_req, res) => {
    const items = await queryAll(
      `SELECT u.id, u.ten_dang_nhap, u.vai_tro, u.bat_buoc_doi_mat_khau, u.han_muc_luu_tru, u.tao_luc,
              (SELECT COUNT(*)::int FROM sessions s WHERE s.user_id = u.id AND s.het_han > to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS')) AS so_phien
       FROM users u ORDER BY u.id`,
    );
    const normalizedItems = items.map((u) => ({
      ...u,
      han_muc_luu_tru: u.han_muc_luu_tru !== null ? Number(u.han_muc_luu_tru) : null,
    }));
    const allocatedTotal = normalizedItems.reduce(
      (sum, u) => sum + (Number(u.han_muc_luu_tru) > 0 ? Number(u.han_muc_luu_tru) : 0),
      0,
    );
    const totalLimit = await getDriveStorageLimit().catch(() => null);
    const remaining = totalLimit !== null ? Math.max(0, totalLimit - allocatedTotal) : null;
    res.json({
      items: normalizedItems,
      storageSummary: { totalLimit, allocatedTotal, remaining },
    });
  }),
);

usersRouter.post(
  '/:id/reset-salary-pin',
  handle(async (req, res) => {
    const id = parseUserId(req);
    const user = await queryOne('SELECT id FROM users WHERE id = $1', [id]);
    if (!user) throw fail(404, 'Không tìm thấy tài khoản');
    await query(
      `UPDATE user_settings
       SET settings = COALESCE(settings, '{}'::jsonb) - 'otSalaryPinHash',
           updated_at = to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS')
       WHERE user_id = $1`,
      [id],
    );
    res.json({ ok: true });
  }),
);

usersRouter.post(
  '/',
  handle(async (req, res) => {
    const body = req.body ?? {};
    validateUsername(body.ten_dang_nhap);
    validatePassword(body.mat_khau, 4);
    const role = body.vai_tro ?? 'user';
    if (!['admin', 'user'].includes(role)) throw fail(400, 'vai_tro phải là admin hoặc user');
    const quota = parseQuota(body.han_muc_luu_tru) ?? null;
    await assertQuotaWithinDriveLimit(quota);
    if (await queryOne('SELECT 1 FROM users WHERE LOWER(ten_dang_nhap) = LOWER($1)', [body.ten_dang_nhap])) {
      throw fail(400, 'Tên đăng nhập đã tồn tại');
    }
    const created = await queryOne(
      'INSERT INTO users (ten_dang_nhap, mat_khau, vai_tro, bat_buoc_doi_mat_khau, han_muc_luu_tru) VALUES ($1, $2, $3, 1, $4) RETURNING id, ten_dang_nhap, vai_tro, bat_buoc_doi_mat_khau, han_muc_luu_tru, tao_luc',
      [body.ten_dang_nhap, hashPassword(body.mat_khau), role, quota],
    );
    res.status(201).json({
      ...created,
      han_muc_luu_tru: created.han_muc_luu_tru !== null ? Number(created.han_muc_luu_tru) : null,
    });
  }),
);

usersRouter.put(
  '/:id',
  handle(async (req, res) => {
    const id = parseUserId(req);
    const body = req.body ?? {};
    const user = await queryOne('SELECT * FROM users WHERE id = $1', [id]);
    if (!user) throw fail(404, 'Không tìm thấy tài khoản');
    const nextQuota = parseQuota(body.han_muc_luu_tru);
    if (nextQuota !== undefined) {
      await assertQuotaWithinDriveLimit(nextQuota, id);
    }
    await withTransaction(async (client) => {
      if (body.vai_tro !== undefined) {
        if (!['admin', 'user'].includes(body.vai_tro)) throw fail(400, 'vai_tro phải là admin hoặc user');
        if (user.vai_tro === 'admin' && body.vai_tro !== 'admin' && (await countAdmins()) <= 1) {
          throw fail(400, 'Phải còn ít nhất một quản trị viên');
        }
        await client.query('UPDATE users SET vai_tro = $1 WHERE id = $2', [body.vai_tro, id]);
      }
      if (nextQuota !== undefined) {
        await client.query('UPDATE users SET han_muc_luu_tru = $1 WHERE id = $2', [nextQuota, id]);
      }
      if (body.mat_khau !== undefined) {
        validatePassword(body.mat_khau, 4);
        await client.query('UPDATE users SET mat_khau = $1, bat_buoc_doi_mat_khau = 1 WHERE id = $2', [
          hashPassword(body.mat_khau),
          id,
        ]);
        await client.query('DELETE FROM sessions WHERE user_id = $1', [id]);
      }
    });
    const updated = await queryOne(
      'SELECT id, ten_dang_nhap, vai_tro, bat_buoc_doi_mat_khau, han_muc_luu_tru, tao_luc FROM users WHERE id = $1',
      [id],
    );
    res.json({
      ...updated,
      han_muc_luu_tru: updated.han_muc_luu_tru !== null ? Number(updated.han_muc_luu_tru) : null,
    });
  }),
);

usersRouter.delete(
  '/:id',
  handle(async (req, res) => {
    const id = parseUserId(req);
    const user = await queryOne('SELECT * FROM users WHERE id = $1', [id]);
    if (!user) throw fail(404, 'Không tìm thấy tài khoản');
    if (id === req.user.id) throw fail(400, 'Không thể tự xóa tài khoản đang đăng nhập');
    if (user.vai_tro === 'admin' && (await countAdmins()) <= 1) {
      throw fail(400, 'Phải còn ít nhất một quản trị viên');
    }
    await query('DELETE FROM users WHERE id = $1', [id]);
    res.status(204).end();
  }),
);

// ===== Phân quyền Task & Attendance =====

const WRITE_METHODS = ['POST', 'PUT', 'DELETE'];
const ADMIN_ONLY_TASK_RULES = [
  [['PUT'], /^\/tasks\/\d+\/owner$/],
  [null, /^\/deleted-tasks(\/|$)/],
  [null, /^\/backups(\/|$)/],
  [WRITE_METHODS, /^\/statuses(\/|$)/],
  [WRITE_METHODS, /^\/data-items(\/|$)/],
  [['PUT'], /^\/checklist-templates$/],
  [['POST'], /^\/checklist-templates\/apply$/],
  [['GET'], /^\/api-keys\/all$/],
];

export function enforceTaskRoles(req, _res, next) {
  const adminOnly = ADMIN_ONLY_TASK_RULES.some(
    ([methods, pattern]) => (!methods || methods.includes(req.method)) && pattern.test(req.path),
  );
  if (adminOnly && req.user.vai_tro !== 'admin') {
    return next(fail(403, 'Bạn không có quyền thực hiện thao tác này (cần quản trị viên)'));
  }
  return next();
}

export function getOwnerScope(req) {
  return req.user.vai_tro === 'admin' ? undefined : req.user.id;
}

export async function assertTaskAccess(req, taskId) {
  const info = await getTaskOwnerInfo(taskId);
  if (!info || (req.user.vai_tro !== 'admin' && info.nguoi_tao_id !== req.user.id)) {
    throw fail(404, 'Không tìm thấy task');
  }
  return info;
}
