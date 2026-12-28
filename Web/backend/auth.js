// Đăng nhập, phiên, phân quyền và quản lý tài khoản (dùng module crypto của Node).
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { db } from './db.js';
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

// ===== Đọc file .env (dùng API có sẵn của Node) =====

export function loadEnv() {
  try {
    process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '.env'));
  } catch {
    // Không có file .env thì dùng giá trị mặc định
  }
}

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

export function ensureDefaultAdmin() {
  loadEnv();
  if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n > 0) return false;
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  try {
    validateUsername(username);
    validatePassword(password);
  } catch (error) {
    throw new Error(`ADMIN_USERNAME/ADMIN_PASSWORD trong .env không hợp lệ: ${error.message}`);
  }
  db.prepare(
    "INSERT INTO users (ten_dang_nhap, mat_khau, vai_tro, bat_buoc_doi_mat_khau) VALUES (?, ?, 'admin', 1)",
  ).run(username, hashPassword(password));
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

function createSession(req, res, userId, remember) {
  db.prepare("DELETE FROM sessions WHERE het_han <= datetime('now','localtime')").run();
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare(
    "INSERT INTO sessions (ma_bam, user_id, ghi_nho, het_han) VALUES (?, ?, ?, datetime('now','localtime', ?))",
  ).run(sha256(token), userId, remember ? 1 : 0, remember ? '+30 days' : '+12 hours');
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

function findUserBySession(req) {
  const token = readCookie(req, COOKIE_NAME);
  if (!token) return null;
  return (
    db
      .prepare(
        `SELECT u.id, u.ten_dang_nhap, u.vai_tro, u.bat_buoc_doi_mat_khau, u.han_muc_luu_tru,
                u.ho_ten, u.email, u.so_dien_thoai, u.chuc_vu, u.gioi_thieu, u.anh_dai_dien,
                s.ghi_nho, s.ma_bam
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.ma_bam = ? AND s.het_han > datetime('now','localtime')`,
      )
      .get(sha256(token)) ?? null
  );
}

export function requireLogin(req, res, next) {
  const user = findUserBySession(req);
  if (!user) return next(fail(401, 'Chưa đăng nhập hoặc phiên đã hết hạn'));
  req.user = {
    id: user.id,
    ten_dang_nhap: user.ten_dang_nhap,
    vai_tro: user.vai_tro,
    ghi_nho: user.ghi_nho,
    bat_buoc_doi_mat_khau: user.bat_buoc_doi_mat_khau,
    han_muc_luu_tru: user.han_muc_luu_tru ?? null,
    session: user.ma_bam,
  };
  return next();
}

export function enforcePasswordChange(req, res, next) {
  if (req.user.bat_buoc_doi_mat_khau) {
    return next(fail(403, 'Bạn cần đổi mật khẩu trước khi tiếp tục'));
  }
  return next();
}

export function enforceAdmin(req, res, next) {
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

authRouter.get(
  '/me',
  handle((req, res) => {
    const user = findUserBySession(req);
    const needsSetup = db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 0;
    res.json({
      user: user ? publicUser(user) : null,
      needs_setup: needsSetup,
      can_setup: needsSetup && isLoopback(req),
    });
  }),
);

authRouter.post(
  '/setup',
  handle((req, res) => {
    const body = req.body ?? {};
    if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n > 0 || !isLoopback(req)) {
      throw fail(403, 'Không thể tạo tài khoản đầu tiên ở đây');
    }
    validateUsername(body.ten_dang_nhap);
    validatePassword(body.mat_khau);
    const result = db
      .prepare("INSERT INTO users (ten_dang_nhap, mat_khau, vai_tro) VALUES (?, ?, 'admin')")
      .run(body.ten_dang_nhap, hashPassword(body.mat_khau));
    createSession(req, res, Number(result.lastInsertRowid), Boolean(body.ghi_nho));
    res.status(201).json({
      user: { ten_dang_nhap: body.ten_dang_nhap, vai_tro: 'admin', bat_buoc_doi_mat_khau: false },
    });
  }),
);

authRouter.post(
  '/login',
  handle((req, res) => {
    const body = req.body ?? {};
    const name = typeof body.ten_dang_nhap === 'string' ? body.ten_dang_nhap.trim() : '';
    const password = typeof body.mat_khau === 'string' ? body.mat_khau : '';
    const ip = req.ip ?? req.socket.remoteAddress ?? '';
    const pairKey = `${ip}|${name.toLowerCase()}`;
    const tooMany = 'Đăng nhập sai quá nhiều lần, hãy thử lại sau 15 phút';
    if (isLocked(pairKey) || isLocked(`ip|${ip}`)) throw fail(429, tooMany);

    const user = name
      ? db.prepare('SELECT * FROM users WHERE ten_dang_nhap = ? COLLATE NOCASE').get(name)
      : undefined;
    const ok = verifyPassword(password, user ? user.mat_khau : DUMMY_HASH) && Boolean(user);
    if (!ok) {
      const pairLocked = recordFailure(pairKey, 5);
      const ipLocked = recordFailure(`ip|${ip}`, 30);
      throw fail(pairLocked || ipLocked ? 429 : 401, pairLocked || ipLocked ? tooMany : 'Sai tên đăng nhập hoặc mật khẩu');
    }
    failures.delete(pairKey);
    createSession(req, res, user.id, Boolean(body.ghi_nho));
    res.json({ user: publicUser(user) });
  }),
);

authRouter.post(
  '/logout',
  handle((req, res) => {
    const token = readCookie(req, COOKIE_NAME);
    if (token) db.prepare('DELETE FROM sessions WHERE ma_bam = ?').run(sha256(token));
    clearCookie(req, res);
    res.json({ ok: true });
  }),
);

authRouter.put(
  '/profile',
  requireLogin,
  enforcePasswordChange,
  handle((req, res) => {
    const body = req.body ?? {};
    const cleanText = (val, maxLen, label) => {
      if (val === undefined || val === null) return '';
      if (typeof val !== 'string') throw fail(400, `${label} không hợp lệ`);
      const trimmed = val.trim();
      if (trimmed.length > maxLen) throw fail(400, `${label} tối đa ${maxLen} ký tự`);
      return trimmed;
    };

    const hoTen = cleanText(body.ho_ten, 100, 'Họ và tên');
    const email = cleanText(body.email, 120, 'Email');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw fail(400, 'Email không hợp lệ');
    }
    const soDienThoai = cleanText(body.so_dien_thoai, 30, 'Số điện thoại');
    const chucVu = cleanText(body.chuc_vu, 100, 'Chức vụ');
    const gioiThieu = cleanText(body.gioi_thieu, 500, 'Giới thiệu');

    let anhDaiDien = '';
    if (body.anh_dai_dien !== undefined && body.anh_dai_dien !== null && body.anh_dai_dien !== '') {
      if (typeof body.anh_dai_dien !== 'string') throw fail(400, 'Ảnh đại diện không hợp lệ');
      if (!/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(body.anh_dai_dien)) {
        throw fail(400, 'Ảnh đại diện phải là định dạng PNG, JPG, WebP hoặc GIF');
      }
      if (body.anh_dai_dien.length > 2 * 1024 * 1024) {
        throw fail(400, 'Ảnh đại diện quá lớn (tối đa 2MB)');
      }
      anhDaiDien = body.anh_dai_dien;
    }

    db.prepare(
      `UPDATE users
       SET ho_ten = ?, email = ?, so_dien_thoai = ?, chuc_vu = ?, gioi_thieu = ?, anh_dai_dien = ?
       WHERE id = ?`,
    ).run(hoTen, email, soDienThoai, chucVu, gioiThieu, anhDaiDien, req.user.id);

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    res.json({ user: publicUser(updated) });
  }),
);

authRouter.post(
  '/password',
  requireLogin,
  handle((req, res) => {
    const { mat_khau_cu: oldPassword, mat_khau_moi: newPassword } = req.body ?? {};
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (typeof oldPassword !== 'string' || !verifyPassword(oldPassword, user.mat_khau)) {
      throw fail(400, 'Mật khẩu hiện tại không đúng');
    }
    validatePassword(newPassword);
    if (newPassword === oldPassword) throw fail(400, 'Mật khẩu mới phải khác mật khẩu hiện tại');
    db.transaction(() => {
      db.prepare('UPDATE users SET mat_khau = ?, bat_buoc_doi_mat_khau = 0 WHERE id = ?').run(
        hashPassword(newPassword),
        user.id,
      );
      db.prepare('DELETE FROM sessions WHERE user_id = ? AND ma_bam <> ?').run(user.id, req.user.session);
    })();
    res.json({ ok: true });
  }),
);

authRouter.put(
  '/profile',
  requireLogin,
  enforcePasswordChange,
  handle((req, res) => {
    const body = req.body ?? {};
    const cleanText = (val, maxLen, label) => {
      if (val === undefined || val === null) return '';
      if (typeof val !== 'string') throw fail(400, `${label} không hợp lệ`);
      const trimmed = val.trim();
      if (trimmed.length > maxLen) throw fail(400, `${label} tối đa ${maxLen} ký tự`);
      return trimmed;
    };

    const hoTen = cleanText(body.ho_ten, 100, 'Họ và tên');
    const email = cleanText(body.email, 120, 'Email');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw fail(400, 'Email không hợp lệ');
    }
    const soDienThoai = cleanText(body.so_dien_thoai, 30, 'Số điện thoại');
    const chucVu = cleanText(body.chuc_vu, 100, 'Chức vụ');
    const gioiThieu = cleanText(body.gioi_thieu, 500, 'Giới thiệu');

    let anhDaiDien = '';
    if (body.anh_dai_dien !== undefined && body.anh_dai_dien !== null && body.anh_dai_dien !== '') {
      if (typeof body.anh_dai_dien !== 'string') throw fail(400, 'Ảnh đại diện không hợp lệ');
      if (!/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(body.anh_dai_dien)) {
        throw fail(400, 'Ảnh đại diện phải là định dạng PNG, JPG, WebP hoặc GIF');
      }
      if (body.anh_dai_dien.length > 2 * 1024 * 1024) {
        throw fail(400, 'Ảnh đại diện quá lớn (tối đa 2MB)');
      }
      anhDaiDien = body.anh_dai_dien;
    }

    db.prepare(
      `UPDATE users
       SET ho_ten = ?, email = ?, so_dien_thoai = ?, chuc_vu = ?, gioi_thieu = ?, anh_dai_dien = ?
       WHERE id = ?`,
    ).run(hoTen, email, soDienThoai, chucVu, gioiThieu, anhDaiDien, req.user.id);

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    res.json({ user: publicUser(updated) });
  }),
);

// ===== Quản lý tài khoản (/api/users — chỉ admin) =====

export const usersRouter = express.Router();

function parseUserId(req) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) throw fail(400, 'id không hợp lệ');
  return id;
}

const countAdmins = () => db.prepare("SELECT COUNT(*) AS n FROM users WHERE vai_tro = 'admin'").get().n;

function parseQuotaBytes(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw fail(400, 'Hạn mức lưu trữ phải là số dương (hoặc để trống)');
  }
  return Math.floor(num);
}

function formatGB(bytes) {
  const gb = bytes / (1024 * 1024 * 1024);
  return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
}

async function assertQuotaWithinDriveLimit(quotaBytes, excludeUserId = 0) {
  if (quotaBytes === null) return;
  const limit = await getDriveStorageLimit().catch(() => null);
  if (limit === null) return;

  if (quotaBytes > limit) {
    throw fail(400, `Hạn mức vượt quá tổng dung lượng Google Drive (${formatGB(limit)})`);
  }
  const others = db
    .prepare("SELECT COALESCE(SUM(han_muc_luu_tru), 0) AS total FROM users WHERE vai_tro <> 'admin' AND id <> ?")
    .get(excludeUserId).total;
  if (others + quotaBytes > limit) {
    throw fail(
      400,
      `Tổng hạn mức cấp cho các user (${formatGB(others + quotaBytes)}) vượt quá tổng dung lượng Google Drive (${formatGB(limit)})`,
    );
  }
}

usersRouter.get(
  '/',
  handle(async (_req, res) => {
    const items = db
      .prepare(
        `SELECT u.id, u.ten_dang_nhap, u.vai_tro, u.bat_buoc_doi_mat_khau, u.han_muc_luu_tru, u.ho_ten, u.anh_dai_dien, u.tao_luc,
         (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.het_han > datetime('now','localtime')) AS so_phien
         FROM users u ORDER BY u.id`,
      )
      .all();
    const allocatedTotal = items
      .filter((u) => u.vai_tro !== 'admin' && u.han_muc_luu_tru)
      .reduce((sum, u) => sum + Number(u.han_muc_luu_tru), 0);
    const totalLimit = await getDriveStorageLimit().catch(() => null);
    const remaining = totalLimit !== null ? Math.max(0, totalLimit - allocatedTotal) : null;
    res.json({
      items,
      storageSummary: { totalLimit, allocatedTotal, remaining },
    });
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
    if (db.prepare('SELECT 1 FROM users WHERE ten_dang_nhap = ? COLLATE NOCASE').get(body.ten_dang_nhap)) {
      throw fail(400, 'Tên đăng nhập đã tồn tại');
    }
    const quota = role === 'admin' ? null : parseQuotaBytes(body.han_muc_luu_tru);
    await assertQuotaWithinDriveLimit(quota);
    const result = db
      .prepare(
        'INSERT INTO users (ten_dang_nhap, mat_khau, vai_tro, bat_buoc_doi_mat_khau, han_muc_luu_tru) VALUES (?, ?, ?, 1, ?)',
      )
      .run(body.ten_dang_nhap, hashPassword(body.mat_khau), role, quota);
    res.status(201).json(
      db
        .prepare('SELECT id, ten_dang_nhap, vai_tro, bat_buoc_doi_mat_khau, han_muc_luu_tru, tao_luc FROM users WHERE id = ?')
        .get(Number(result.lastInsertRowid)),
    );
  }),
);

usersRouter.put(
  '/:id',
  handle(async (req, res) => {
    const id = parseUserId(req);
    const body = req.body ?? {};
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!user) throw fail(404, 'Không tìm thấy tài khoản');
    const nextQuota = body.han_muc_luu_tru !== undefined ? parseQuotaBytes(body.han_muc_luu_tru) : undefined;
    if (nextQuota !== undefined) {
      await assertQuotaWithinDriveLimit(nextQuota, id);
    }
    db.transaction(() => {
      if (body.vai_tro !== undefined) {
        if (!['admin', 'user'].includes(body.vai_tro)) throw fail(400, 'vai_tro phải là admin hoặc user');
        if (user.vai_tro === 'admin' && body.vai_tro !== 'admin' && countAdmins() <= 1) {
          throw fail(400, 'Phải còn ít nhất một quản trị viên');
        }
        db.prepare('UPDATE users SET vai_tro = ? WHERE id = ?').run(body.vai_tro, id);
      }
      if (nextQuota !== undefined) {
        db.prepare('UPDATE users SET han_muc_luu_tru = ? WHERE id = ?').run(nextQuota, id);
      }
      if (body.mat_khau !== undefined) {
        validatePassword(body.mat_khau, 4);
        db.prepare('UPDATE users SET mat_khau = ?, bat_buoc_doi_mat_khau = 1 WHERE id = ?').run(
          hashPassword(body.mat_khau),
          id,
        );
        db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
      }
    })();
    res.json(
      db
        .prepare('SELECT id, ten_dang_nhap, vai_tro, bat_buoc_doi_mat_khau, han_muc_luu_tru, tao_luc FROM users WHERE id = ?')
        .get(id),
    );
  }),
);

usersRouter.delete(
  '/:id',
  handle((req, res) => {
    const id = parseUserId(req);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!user) throw fail(404, 'Không tìm thấy tài khoản');
    if (id === req.user.id) throw fail(400, 'Không thể tự xóa tài khoản đang đăng nhập');
    if (user.vai_tro === 'admin' && countAdmins() <= 1) throw fail(400, 'Phải còn ít nhất một quản trị viên');
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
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

export function enforceTaskRoles(req, res, next) {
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

export function assertTaskAccess(req, taskId) {
  const info = getTaskOwnerInfo(taskId);
  if (!info || (req.user.vai_tro !== 'admin' && info.nguoi_tao_id !== req.user.id)) {
    throw fail(404, 'Không tìm thấy task');
  }
  return info;
}
