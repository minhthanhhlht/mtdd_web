// Chấm công vào/ra công ty (PostgreSQL): API cho giao diện, quản lý API key cá nhân và API công khai (/api/external).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { BACKUP_ROOT, query, queryAll, queryOne, withTransaction } from './db.js';
import { handle } from './auth.js';

function bad(message) {
  const error = new Error(message);
  error.invalid = true;
  return error;
}

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function bodyOf(req) {
  if (req.body === undefined || req.body === null) return {};
  if (typeof req.body !== 'object' || Array.isArray(req.body)) throw bad('Dữ liệu gửi lên phải là object');
  return req.body;
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw bad('id không hợp lệ');
  return id;
}

function parseDay(value, name) {
  if (value === undefined || value === '') return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  const date = match ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))) : null;
  if (!date || date.toISOString().slice(0, 10) !== value) throw bad(`${name} phải có dạng YYYY-MM-DD`);
  return value;
}

export async function nowText(modifier = '0 seconds') {
  const row = await queryOne(
    "SELECT to_char(CURRENT_TIMESTAMP + $1::interval, 'YYYY-MM-DD HH24:MI:SS') AS t",
    [modifier],
  );
  return row.t;
}

const pad2 = (n) => String(n).padStart(2, '0');

async function normalizeTime(value) {
  if (value === undefined || value === null || value === '') return nowText();
  const message =
    'thoi_gian phải theo ISO 8601, ví dụ 2026-12-09T08:30:00+07:00 hoặc 2026-12-09 08:30 (không kèm múi giờ thì tính là giờ Việt Nam)';
  const match =
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2})(?:[.,]\d+)?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?$/i.exec(
      String(value).trim(),
    );
  if (!match) throw bad(message);
  const [, y, mo, d, h, mi, s = '00', zone] = match;
  const wall = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s)));
  if (wall.toISOString().slice(0, 19) !== `${y}-${mo}-${d}T${h}:${mi}:${s}`) throw bad(message);
  let text = `${y}-${mo}-${d} ${h}:${mi}:${s}`;
  if (zone) {
    let offset = 0;
    if (zone.toUpperCase() !== 'Z') {
      const digits = zone.slice(1).replace(':', '');
      const offsetHours = Number(digits.slice(0, 2));
      const offsetMinutes = Number(digits.slice(2) || '0');
      if (offsetHours > 14 || offsetMinutes > 59) throw bad(message);
      offset = (zone[0] === '-' ? -1 : 1) * (offsetHours * 60 + offsetMinutes);
    }
    const instant = new Date(wall.getTime() - offset * 60000);
    // Luôn quy đổi về múi giờ Việt Nam (UTC+7), không phụ thuộc TZ của hệ điều hành/container.
    const vn = new Date(instant.getTime() + 7 * 3600000);
    text = `${vn.getUTCFullYear()}-${pad2(vn.getUTCMonth() + 1)}-${pad2(vn.getUTCDate())} ${pad2(vn.getUTCHours())}:${pad2(vn.getUTCMinutes())}:${pad2(vn.getUTCSeconds())}`;
  }
  if (text > (await nowText('1 day'))) throw bad('thoi_gian không được ở tương lai quá 1 ngày');
  return text;
}

function parseType(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const text = String(value).toLowerCase();
  if (text === 'vao' || text === 'in') return 'vao';
  if (text === 'ra' || text === 'out') return 'ra';
  if (text === 'toggle') return undefined;
  throw bad('loai phải là vao hoặc ra (hoặc bỏ trống để tự đảo)');
}

async function lastRecord(userId) {
  return queryOne(
    'SELECT id, loai, thoi_gian FROM cham_cong WHERE user_id = $1 ORDER BY thoi_gian DESC, id DESC LIMIT 1',
    [userId],
  );
}

async function statusOf(userId) {
  const last = await lastRecord(userId);
  return { dang_o_cong_ty: last?.loai === 'vao', lan_cuoi: last };
}

async function addRecord(userId, { loai, thoi_gian, ghi_chu, nguon }) {
  const note = ghi_chu === undefined || ghi_chu === null ? '' : String(ghi_chu).trim();
  if (note.length > 500) throw bad('ghi_chu tối đa 500 ký tự');
  const time = await normalizeTime(thoi_gian);
  const type = parseType(loai) ?? ((await lastRecord(userId))?.loai === 'vao' ? 'ra' : 'vao');
  const row = await queryOne(
    'INSERT INTO cham_cong (user_id, loai, thoi_gian, nguon, ghi_chu) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    [userId, type, time, nguon, note],
  );
  return { id: Number(row.id), loai: type, thoi_gian: time, nguon, ghi_chu: note };
}

const secondsBetween = (from, to) =>
  Math.max(0, Math.round((new Date(to.replace(' ', 'T')) - new Date(from.replace(' ', 'T'))) / 1000));

const REQUIRED_MINUTES = 8 * 60;
const LUNCH_START = '12:00:00';
const LUNCH_END = '13:00:00';

const CHECK_IN_WINDOW = ['07:30', '08:30'];
const CHECK_OUT_WINDOW = ['16:30', '17:30'];
const COUNT_FROM = '07:30:00';
const LEAVE_BUFFER_MINUTES = 3;
const REQUIRED_BY_LEAVE = { ca_ngay: 0, sang: 4 * 60, chieu: 4 * 60 };
const requiredFor = (leave) => REQUIRED_BY_LEAVE[leave] ?? REQUIRED_MINUTES;
const AFTERNOON_START = '13:00:00';

function countedStart(time, leave) {
  const day = time.slice(0, 10);
  if (leave === 'sang') {
    const start = `${day} ${AFTERNOON_START}`;
    return time < start ? start : time;
  }
  const weekday = new Date(`${day}T00:00:00`).getDay();
  const start = `${day} ${COUNT_FROM}`;
  return weekday >= 1 && weekday <= 5 && time < start ? start : time;
}

function officeSeconds(from, to) {
  const day = from.slice(0, 10);
  const lunchStart = `${day} ${LUNCH_START}`;
  const lunchEnd = `${day} ${LUNCH_END}`;
  const overlapFrom = from > lunchStart ? from : lunchStart;
  const overlapTo = to < lunchEnd ? to : lunchEnd;
  const lunch = overlapTo > overlapFrom ? secondsBetween(overlapFrom, overlapTo) : 0;
  return Math.max(0, secondsBetween(from, to) - lunch);
}

function addSeconds(text, seconds) {
  const d = new Date(text.replace(' ', 'T'));
  d.setSeconds(d.getSeconds() + seconds);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

export function leaveTimeFor8h(open, committedSeconds, requiredSeconds = REQUIRED_MINUTES * 60) {
  const remaining = requiredSeconds - committedSeconds;
  if (remaining <= 0) return null;
  const day = open.slice(0, 10);
  const lunchStart = `${day} ${LUNCH_START}`;
  const lunchEnd = `${day} ${LUNCH_END}`;
  const start = open >= lunchStart && open < lunchEnd ? lunchEnd : open;
  if (start < lunchStart) {
    const beforeLunch = secondsBetween(start, lunchStart);
    if (remaining <= beforeLunch) return addSeconds(start, remaining);
    return addSeconds(lunchEnd, remaining - beforeLunch);
  }
  return addSeconds(start, remaining);
}

function checkWindows(entry, stillIn, beforeCutoff, leave) {
  const canh_bao = [];
  let sai_khung = false;
  if (leave === 'ca_ngay' || entry.luot.length === 0) return { canh_bao, sai_khung };
  const hm = (value) => value.slice(11, 16);
  const hms = (value) => value.slice(11, 19);
  if (!entry.vao_dau) canh_bao.push('Thiếu lượt vào');
  else if (!leave || leave === 'chieu') {
    const t = hm(entry.vao_dau);
    if (t > CHECK_IN_WINDOW[1]) {
      canh_bao.push(`Vào muộn: ${hms(entry.vao_dau)}`);
      sai_khung = true;
    }
  }
  if (entry.luot[entry.luot.length - 1].loai === 'ra') {
    const t = hm(entry.ra_cuoi);
    if (!leave && t < CHECK_OUT_WINDOW[0] && !beforeCutoff) canh_bao.push(`Ra sớm: ${hms(entry.ra_cuoi)}`);
  } else if (!stillIn) canh_bao.push('Thiếu lượt ra');
  return { canh_bao, sai_khung };
}

export async function summarize(userId, from, to) {
  const rows = await queryAll(
    'SELECT id, loai, thoi_gian FROM cham_cong WHERE user_id = $1 AND LEFT(thoi_gian, 10) >= $2 AND LEFT(thoi_gian, 10) <= $3 ORDER BY thoi_gian, id',
    [userId, from, to],
  );
  const now = await nowText();
  const today = now.slice(0, 10);
  const leaveRows = await queryAll(
    'SELECT ngay, loai FROM ngay_nghi WHERE user_id = $1 AND ngay >= $2 AND ngay <= $3',
    [userId, from, to],
  );
  const loggedLeaveRows = await queryAll(
    "SELECT ngay FROM ot_kr_logs WHERE user_id = $1 AND ngay >= $2 AND ngay <= $3 AND loai = 'nghi_phep' AND da_log = TRUE",
    [userId, from, to],
  );
  const loggedLeaveDays = new Set(loggedLeaveRows.map((r) => r.ngay));
  const leaves = new Map(leaveRows.map((r) => [r.ngay, r.loai]));
  const days = new Map();

  for (const row of rows) {
    const day = row.thoi_gian.slice(0, 10);
    if (!days.has(day)) {
      days.set(day, { ngay: day, vao_dau: null, ra_cuoi: null, so_lan_vao: 0, tong_giay: 0, dang_o_cong_ty: false, luot: [], open: null });
    }
    const entry = days.get(day);
    const previous = entry.luot.length ? entry.luot[entry.luot.length - 1].loai : null;
    entry.luot.push({ loai: row.loai, thoi_gian: row.thoi_gian, lap: false });
    if (row.loai === 'vao') {
      if (previous === 'vao') continue;
      entry.so_lan_vao += 1;
      if (!entry.vao_dau) entry.vao_dau = row.thoi_gian;
      entry.open = countedStart(row.thoi_gian, leaves.get(entry.ngay));
    } else if (previous === 'ra') {
      if (entry.extendable) entry.tong_giay += officeSeconds(entry.ra_cuoi, row.thoi_gian);
      entry.ra_cuoi = row.thoi_gian;
    } else {
      entry.ra_cuoi = row.thoi_gian;
      entry.extendable = entry.open !== null;
      if (entry.open) {
        entry.tong_giay += officeSeconds(entry.open, row.thoi_gian);
        entry.open = null;
      }
    }
  }

  for (const day of leaves.keys()) {
    if (!days.has(day)) {
      days.set(day, { ngay: day, vao_dau: null, ra_cuoi: null, so_lan_vao: 0, tong_giay: 0, dang_o_cong_ty: false, luot: [], open: null });
    }
  }

  return [...days.values()]
    .map((entry) => {
      const leaveType = leaves.get(entry.ngay) ?? null;
      const required = requiredFor(leaveType);
      const requiredSeconds = required * 60;
      const stillIn = entry.open !== null && entry.ngay === today;
      const autoOut = entry.open !== null && entry.ngay < today;
      const autoTime = autoOut ? (leaveTimeFor8h(entry.open, entry.tong_giay, requiredSeconds) ?? entry.open) : null;
      const totalSeconds =
        entry.tong_giay + (stillIn ? officeSeconds(entry.open, now) : autoOut ? officeSeconds(entry.open, autoTime) : 0);
      const total = Math.floor(totalSeconds / 60);
      const { open, extendable, tong_giay, ...rest } = entry;
      entry.luot.forEach((record, index) => {
        const before = entry.luot[index - 1];
        const after = entry.luot[index + 1];
        record.lap = record.loai === 'vao' ? before?.loai === 'vao' : after?.loai === 'ra';
      });
      const beforeCutoff = entry.ngay === today && now.slice(11, 16) < CHECK_OUT_WINDOW[0];
      const { canh_bao, sai_khung } = checkWindows(entry, stillIn || autoOut, beforeCutoff, leaveType);
      if (autoOut && leaveType !== 'ca_ngay') canh_bao.push(`Quên quẹt ra, tự tính ra: ${autoTime.slice(11, 19)}`);

      let leave = {};
      const awayToday =
        !stillIn && entry.ngay === today && entry.luot.length > 0 && entry.luot[entry.luot.length - 1].loai === 'ra' && totalSeconds < requiredSeconds;
      if ((stillIn || awayToday) && leaveType !== 'ca_ngay') {
        const reached = stillIn
          ? leaveTimeFor8h(entry.open, entry.tong_giay, requiredSeconds)
          : leaveTimeFor8h(now, totalSeconds, requiredSeconds);
        const earliest = reached ? addSeconds(reached, LEAVE_BUFFER_MINUTES * 60) : now;
        leave = { ra_som_nhat: earliest, co_the_ra_ngay: stillIn && earliest <= now };
      }
      return {
        ...rest,
        ...leave,
        tong_phut: total,
        thieu_phut: Math.ceil(Math.max(0, requiredSeconds - totalSeconds) / 60),
        du_phut: Math.floor(Math.max(0, totalSeconds - requiredSeconds) / 60),
        du_gio: totalSeconds >= requiredSeconds,
        nghi: leaveType,
        nghi_da_log: loggedLeaveDays.has(entry.ngay),
        yeu_cau_phut: required,
        canh_bao,
        sai_khung,
        chua_den_han: beforeCutoff && total < required,
        ra_tu_dong: autoTime,
        dang_o_cong_ty: stillIn,
      };
    })
    .sort((a, b) => (a.ngay < b.ngay ? 1 : -1));
}

export const attendanceRouter = express.Router();

attendanceRouter.get('/status', handle(async (req, res) => res.json(await statusOf(req.user.id))));

attendanceRouter.get('/', handle(async (req, res) => {
  const from = parseDay(req.query.from, 'from') ?? '0000-01-01';
  const to = parseDay(req.query.to, 'to') ?? '9999-12-31';
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 50 : Number(req.query.limit);
  if (!Number.isSafeInteger(page) || page < 1) throw bad('page không hợp lệ');
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) throw bad('limit phải từ 1 đến 200');

  const totalRow = await queryOne(
    'SELECT COUNT(*)::int AS n FROM cham_cong WHERE user_id = $1 AND LEFT(thoi_gian, 10) >= $2 AND LEFT(thoi_gian, 10) <= $3',
    [req.user.id, from, to],
  );
  const items = await queryAll(
    'SELECT id, loai, thoi_gian, nguon, ghi_chu FROM cham_cong WHERE user_id = $1 AND LEFT(thoi_gian, 10) >= $2 AND LEFT(thoi_gian, 10) <= $3 ORDER BY thoi_gian DESC, id DESC LIMIT $4 OFFSET $5',
    [req.user.id, from, to, limit, (page - 1) * limit],
  );
  res.json({ items, total: totalRow.n });
}));

attendanceRouter.get('/summary', handle(async (req, res) => {
  const to = parseDay(req.query.to, 'to') ?? (await nowText()).slice(0, 10);
  const defaultFrom = (await queryOne("SELECT to_char($1::date - interval '30 days', 'YYYY-MM-DD') AS d", [to])).d;
  const from = parseDay(req.query.from, 'from') ?? defaultFrom;
  if (from > to) throw bad('from không được sau to');
  const diffDays = (await queryOne('SELECT ($1::date - $2::date)::int AS n', [to, from])).n;
  if (diffDays > 366) throw bad('Khoảng thời gian tối đa 366 ngày');
  res.json({ items: await summarize(req.user.id, from, to) });
}));

attendanceRouter.post('/', handle(async (req, res) => {
  const body = bodyOf(req);
  res.status(201).json(await addRecord(req.user.id, { loai: body.loai, thoi_gian: body.thoi_gian, ghi_chu: body.ghi_chu, nguon: 'web' }));
}));

const LEAVE_TYPES = ['ca_ngay', 'sang', 'chieu'];
const LEAVE_NOTE_LABELS = {
  ca_ngay: 'Nghỉ cả ngày',
  sang: 'Nghỉ buổi sáng',
  chieu: 'Nghỉ buổi chiều',
};

attendanceRouter.get('/leave', handle(async (req, res) => {
  const items = await queryAll('SELECT id, ngay, loai FROM ngay_nghi WHERE user_id = $1 ORDER BY ngay DESC LIMIT 100', [req.user.id]);
  res.json({ items });
}));

attendanceRouter.post('/leave', handle(async (req, res) => {
  const body = bodyOf(req);
  const day = parseDay(body.ngay, 'ngay');
  if (!day) throw bad('Vui lòng chọn ngày nghỉ');
  if (!LEAVE_TYPES.includes(body.loai)) throw bad('loai phải là ca_ngay, sang hoặc chieu');
  const row = await queryOne(
    'INSERT INTO ngay_nghi (user_id, ngay, loai) VALUES ($1, $2, $3) ON CONFLICT (user_id, ngay) DO UPDATE SET loai = EXCLUDED.loai RETURNING id, ngay, loai',
    [req.user.id, day, body.loai],
  );
  const existingLog = await queryOne(
    "SELECT id, ghi_chu FROM ot_kr_logs WHERE user_id = $1 AND ngay = $2 AND loai = 'nghi_phep' LIMIT 1",
    [req.user.id, day],
  );
  const defaultNote = LEAVE_NOTE_LABELS[body.loai];
  if (!existingLog) {
    await query(
      "INSERT INTO ot_kr_logs (user_id, ngay, loai, da_log, gio_ot, he_so, ghi_chu) VALUES ($1, $2, 'nghi_phep', FALSE, 0, 0, $3)",
      [req.user.id, day, defaultNote],
    );
  } else if (!existingLog.ghi_chu || Object.values(LEAVE_NOTE_LABELS).includes(existingLog.ghi_chu)) {
    await query('UPDATE ot_kr_logs SET ghi_chu = $1 WHERE id = $2', [defaultNote, existingLog.id]);
  }
  res.status(201).json(row);
}));

attendanceRouter.delete('/leave/:id', handle(async (req, res) => {
  const deleted = await queryOne(
    'DELETE FROM ngay_nghi WHERE id = $1 AND user_id = $2 RETURNING ngay',
    [parseId(req.params.id), req.user.id],
  );
  if (!deleted) throw Object.assign(new Error('Không tìm thấy ngày nghỉ'), { notFound: true });
  await query("DELETE FROM ot_kr_logs WHERE user_id = $1 AND ngay = $2 AND loai = 'nghi_phep'", [
    req.user.id,
    deleted.ngay,
  ]);
  res.status(204).end();
}));

const OT_KR_TYPES = ['ot', 'nghi_kr', 'nghi_phep'];

attendanceRouter.get('/ot-kr', handle(async (req, res) => {
  await query(
    `INSERT INTO ot_kr_logs (user_id, ngay, loai, da_log, gio_ot, he_so, ghi_chu)
     SELECT n.user_id, n.ngay, 'nghi_phep', FALSE, 0, 0,
            CASE n.loai WHEN 'ca_ngay' THEN 'Nghỉ cả ngày' WHEN 'sang' THEN 'Nghỉ buổi sáng' ELSE 'Nghỉ buổi chiều' END
     FROM ngay_nghi n
     WHERE n.user_id = $1
       AND NOT EXISTS (
         SELECT 1 FROM ot_kr_logs o
         WHERE o.user_id = n.user_id AND o.ngay = n.ngay AND o.loai = 'nghi_phep'
       )`,
    [req.user.id],
  );
  const from = parseDay(req.query.from, 'from');
  const to = parseDay(req.query.to, 'to');
  const params = [req.user.id];
  let where = 'user_id = $1';
  if (from && to) {
    params.push(from, to);
    where += ' AND ngay >= $2 AND ngay <= $3';
  }
  const items = await queryAll(
    `SELECT id, ngay, loai, da_log, gio_ot::float AS gio_ot, he_so::float AS he_so, ghi_chu, tao_luc FROM ot_kr_logs WHERE ${where} ORDER BY ngay DESC, id DESC LIMIT 200`,
    params,
  );
  res.json({ items });
}));

attendanceRouter.post('/ot-kr', handle(async (req, res) => {
  const body = bodyOf(req);
  const day = parseDay(body.ngay, 'ngay');
  if (!day) throw bad('Vui lòng chọn ngày');
  if (!OT_KR_TYPES.includes(body.loai)) throw bad('loai phải là ot, nghi_kr hoặc nghi_phep');
  const daLog = Boolean(body.da_log);
  const rawHours = body.loai === 'ot' ? Number(body.gio_ot ?? 0) : 0;
  if (!Number.isFinite(rawHours) || rawHours < 0 || rawHours > 24) throw bad('gio_ot phải từ 0 đến 24');
  const gioOt = Math.round(rawHours * 100) / 100;
  const rawMult = body.loai === 'ot' ? Number(body.he_so ?? 1.5) : 0;
  if (!Number.isFinite(rawMult) || rawMult < 0 || rawMult > 10) throw bad('he_so không hợp lệ');
  const heSo = Math.round(rawMult * 100) / 100;
  const ghiChu = typeof body.ghi_chu === 'string' ? body.ghi_chu.trim().slice(0, 500) : '';
  const editId = body.id !== undefined && body.id !== null ? parseId(body.id) : null;

  const row = editId
    ? await queryOne(
        `UPDATE ot_kr_logs
         SET ngay = $1, loai = $2, da_log = $3, gio_ot = $4, he_so = $5, ghi_chu = $6
         WHERE id = $7 AND user_id = $8
         RETURNING id, ngay, loai, da_log, gio_ot::float AS gio_ot, he_so::float AS he_so, ghi_chu, tao_luc`,
        [day, body.loai, daLog, gioOt, heSo, ghiChu, editId, req.user.id],
      )
    : await queryOne(
        `INSERT INTO ot_kr_logs (user_id, ngay, loai, da_log, gio_ot, he_so, ghi_chu)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, ngay, loai, da_log, gio_ot::float AS gio_ot, he_so::float AS he_so, ghi_chu, tao_luc`,
        [req.user.id, day, body.loai, daLog, gioOt, heSo, ghiChu],
      );
  if (!row) throw Object.assign(new Error('Không tìm thấy ghi chú OT/nghỉ'), { notFound: true });
  res.status(editId ? 200 : 201).json(row);
}));

attendanceRouter.delete('/ot-kr/:id', handle(async (req, res) => {
  const result = await query('DELETE FROM ot_kr_logs WHERE id = $1 AND user_id = $2', [parseId(req.params.id), req.user.id]);
  if (result.rowCount === 0) throw Object.assign(new Error('Không tìm thấy ghi chú OT/nghỉ'), { notFound: true });
  res.status(204).end();
}));

attendanceRouter.delete('/:id', handle(async (req, res) => {
  const id = parseId(req.params.id);
  const result = await query('DELETE FROM cham_cong WHERE id = $1 AND user_id = $2', [id, req.user.id]);
  if (result.rowCount === 0) throw Object.assign(new Error('Không tìm thấy lượt chấm công'), { notFound: true });
  res.status(204).end();
}));

attendanceRouter.post('/delete', handle(async (req, res) => {
  const { ids } = bodyOf(req);
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 500) throw bad('ids phải là danh sách từ 1 đến 500 id');
  const unique = [...new Set(ids.map((value) => (typeof value === 'number' ? value : NaN)))];
  if (unique.some((id) => !Number.isSafeInteger(id) || id <= 0)) throw bad('id không hợp lệ');

  const deleted = await withTransaction(async (client) => {
    const own = (await client.query('SELECT COUNT(*)::int AS n FROM cham_cong WHERE user_id = $1 AND id = ANY($2::int[])', [req.user.id, unique])).rows[0].n;
    if (own !== unique.length) throw Object.assign(new Error('Không tìm thấy lượt chấm công'), { notFound: true });
    const del = await client.query('DELETE FROM cham_cong WHERE user_id = $1 AND id = ANY($2::int[])', [req.user.id, unique]);
    return del.rowCount;
  });
  res.json({ deleted });
}));

// ===== API Keys (/api/api-keys) =====

const sha256 = (text) => crypto.createHash('sha256').update(text).digest('hex');

let encryptionKey = null;
function getEncryptionKey() {
  if (encryptionKey) return encryptionKey;
  let secret = process.env.API_KEY_SECRET;
  if (!secret) {
    const file = path.join(BACKUP_ROOT, 'api-key.secret');
    if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
    secret = fs.readFileSync(file, 'utf8').trim();
  }
  encryptionKey = crypto.createHash('sha256').update(secret).digest();
  return encryptionKey;
}

function encryptKey(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((part) => part.toString('base64')).join('.');
}

function decryptKey(blob) {
  if (!blob) return null;
  try {
    const [iv, tag, data] = blob.split('.').map((part) => Buffer.from(part, 'base64'));
    const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

export const apiKeysRouter = express.Router();

apiKeysRouter.get('/all', handle(async (_req, res) => {
  const rows = await queryAll(
    `SELECT k.id, k.ten, k.tien_to, k.tao_luc, k.dung_lan_cuoi, k.het_han, k.khoa_ma_hoa, u.ten_dang_nhap AS chu_so_huu
     FROM api_keys k JOIN users u ON u.id = k.user_id ORDER BY k.id DESC`,
  );
  res.json({ items: rows.map(({ khoa_ma_hoa: blob, ...rest }) => ({ ...rest, khoa: decryptKey(blob) })) });
}));

apiKeysRouter.get('/', handle(async (req, res) => {
  const items = await queryAll(
    'SELECT id, ten, tien_to, tao_luc, dung_lan_cuoi, het_han FROM api_keys WHERE user_id = $1 ORDER BY id DESC',
    [req.user.id],
  );
  res.json({ items });
}));

apiKeysRouter.post('/', handle(async (req, res) => {
  const body = bodyOf(req);
  const name = String(body.ten ?? '').trim();
  if (!name) throw bad('Vui lòng nhập tên cho key');
  if (name.length > 100) throw bad('Tên key tối đa 100 ký tự');
  const count = (await queryOne('SELECT COUNT(*)::int AS n FROM api_keys WHERE user_id = $1', [req.user.id])).n;
  if (count >= 10) throw bad('Mỗi tài khoản tối đa 10 key');

  let expiresAt = null;
  const days = body.han_su_dung !== undefined && body.han_su_dung !== null && body.han_su_dung !== ''
    ? Number(body.han_su_dung)
    : null;
  if (days !== null) {
    if (!Number.isInteger(days) || days < 0 || days > 3650) {
      throw bad('han_su_dung phải là số ngày từ 0 đến 3650');
    }
    if (days > 0) {
      expiresAt = await nowText(`${days} days`);
    }
  } else if (body.het_han !== undefined && body.het_han !== null && String(body.het_han).trim() !== '') {
    const rawExp = String(body.het_han).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawExp)) {
      expiresAt = `${rawExp} 23:59:59`;
    } else if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?$/.test(rawExp)) {
      const normalized = rawExp.replace('T', ' ');
      expiresAt = normalized.length === 16 ? `${normalized}:00` : normalized;
    } else {
      throw bad('het_han phải có dạng YYYY-MM-DD hoặc YYYY-MM-DD HH:mm:ss');
    }
    if (expiresAt <= (await nowText())) {
      throw bad('Thời hạn hết hạn phải lớn hơn thời điểm hiện tại');
    }
  }

  const key = `ck_${crypto.randomBytes(24).toString('hex')}`;
  const inserted = await queryOne(
    'INSERT INTO api_keys (user_id, ten, tien_to, ma_bam, khoa_ma_hoa, het_han) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, het_han',
    [req.user.id, name, key.slice(0, 9), sha256(key), encryptKey(key), expiresAt],
  );
  res.status(201).json({
    id: Number(inserted.id),
    ten: name,
    tien_to: key.slice(0, 9),
    khoa: key,
    het_han: inserted.het_han ?? null,
  });
}));

apiKeysRouter.delete('/:id', handle(async (req, res) => {
  const id = parseId(req.params.id);
  const result = await query('DELETE FROM api_keys WHERE id = $1 AND user_id = $2', [id, req.user.id]);
  if (result.rowCount === 0) throw Object.assign(new Error('Không tìm thấy key'), { notFound: true });
  res.status(204).end();
}));

// ===== API công khai (/api/external) =====

const keyFailures = new Map();
const MAX_KEY_FAILURES = 30;
const KEY_WINDOW_MS = 15 * 60 * 1000;

function isKeyBlocked(ip) {
  const entry = keyFailures.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.since > KEY_WINDOW_MS) {
    keyFailures.delete(ip);
    return false;
  }
  return entry.count >= MAX_KEY_FAILURES;
}

function recordKeyFailure(ip) {
  const entry = keyFailures.get(ip);
  if (!entry || Date.now() - entry.since > KEY_WINDOW_MS) keyFailures.set(ip, { count: 1, since: Date.now() });
  else entry.count += 1;
}

async function requireApiKey(req, _res, next) {
  try {
    const ip = req.ip ?? req.socket.remoteAddress ?? '';
    if (isKeyBlocked(ip)) return next(fail(429, 'Sai API key quá nhiều lần, thử lại sau 15 phút'));
    const header = req.get('authorization') ?? '';
    const key = (/^Bearer\s+(\S+)$/i.exec(header)?.[1] ?? req.get('x-api-key') ?? '').trim();
    const row = key
      ? await queryOne(
          'SELECT k.id AS key_id, k.het_han, u.id, u.ten_dang_nhap FROM api_keys k JOIN users u ON u.id = k.user_id WHERE k.ma_bam = $1',
          [sha256(key)],
        )
      : null;
    if (!row) {
      recordKeyFailure(ip);
      return next(fail(401, 'API key không hợp lệ hoặc thiếu (gửi header Authorization: Bearer <key>)'));
    }
    if (row.het_han && row.het_han <= (await nowText())) {
      return next(fail(401, 'API key đã hết hạn'));
    }
    await query("UPDATE api_keys SET dung_lan_cuoi = to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS') WHERE id = $1", [
      row.key_id,
    ]);
    req.apiUser = { id: row.id, ten_dang_nhap: row.ten_dang_nhap };
    return next();
  } catch (err) {
    return next(err);
  }
}

export const externalRouter = express.Router();
externalRouter.use(requireApiKey);

externalRouter.post('/attendance', handle(async (req, res) => {
  const body = bodyOf(req);
  const record = await addRecord(req.apiUser.id, {
    loai: body.loai ?? req.query.loai,
    thoi_gian: body.thoi_gian ?? req.query.thoi_gian,
    ghi_chu: body.ghi_chu ?? req.query.ghi_chu,
    nguon: 'api',
  });
  res.status(201).json({ ...record, nguoi: req.apiUser.ten_dang_nhap, ...(await statusOf(req.apiUser.id)) });
}));

externalRouter.post('/attendance/:loai', handle(async (req, res) => {
  const body = bodyOf(req);
  const record = await addRecord(req.apiUser.id, {
    loai: req.params.loai,
    thoi_gian: body.thoi_gian ?? req.query.thoi_gian,
    ghi_chu: body.ghi_chu ?? req.query.ghi_chu,
    nguon: 'api',
  });
  res.status(201).json({ ...record, nguoi: req.apiUser.ten_dang_nhap, ...(await statusOf(req.apiUser.id)) });
}));

externalRouter.get('/attendance/status', handle(async (req, res) => {
  res.json({ nguoi: req.apiUser.ten_dang_nhap, ...(await statusOf(req.apiUser.id)) });
}));
