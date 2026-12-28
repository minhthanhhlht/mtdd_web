// Lớp lưu trữ Task, Checklist, Vấn đề, Trạng thái, Danh mục & EOD trên PostgreSQL.
import { AsyncLocalStorage } from 'node:async_hooks';
import { query, queryAll, queryOne, withTransaction } from './db.js';
import { isRichNote, noteToPlainText, sanitizeNote } from './noteHtml.js';

const DEFAULT_STATUSES = [
  ['OPEN', 'gray', 0, 0], ['TO DO', 'gray', 0, 0], ['Assign to BRSE', 'purple', 0, 0],
  ['IN PROGRESS', 'blue', 0, 0], ['IN DEVELOPMENT', 'blue', 0, 0], ['IN DESIG', 'blue', 0, 0],
  ['IN DESIGNER CHECKING', 'orange', 0, 0], ['IN DESIGNER TEST', 'orange', 0, 0], ['IN FUNC TEST', 'orange', 0, 0],
  ['IN GDCF REVIEW', 'orange', 0, 0], ['IN GDCF TEST', 'orange', 0, 0], ['IN CUSTOMER TEST', 'orange', 0, 0],
  ['IN 3rd TEST', 'orange', 0, 0], ['IN REPORTER CHECKING', 'orange', 0, 0], ['Checking TM/TE', 'purple', 0, 0],
  ['REOPEN', 'red', 0, 0], ['CLOSED', 'green', 1, 1], ['CANCELED', 'gray', 1, 0],
];

const DEFAULT_TEMPLATE_ITEMS = [
  'Comment nhận task trên Pwire',
  'Assign to me trên Pwire',
  'Note task lên file quản lý Task: Innotek_Task Management & Monitoring',
  'Điền đầy đủ thông tin ở file quản lý: Innotek_Task Management & Monitoring',
  'Tạo group cho Task(HQ, team QA, người VNB). Mẫu: (VNB) CR_CO_PP000017-XXXXXX',
  'Tuân thủ coding convention, naming rule, chuẩn test case',
  'Up test case lên Pwire',
  'Điền CTS trước khi chuyển status trên Pwire',
  'Comment thông báo (dev done, CTS, object...) vào Pwire',
  'Cập nhật status task vào file quản lý: Innotek_Task Management & Monitoring',
  'Cập nhật tiến độ đến khi CLOSED',
];

export const STATUS_COLORS = ['gray', 'blue', 'orange', 'purple', 'green', 'red', 'yellow'];
export const DATA_GROUPS = [{ key: 'dev', label: 'Dev', taskColumn: 'dev_cross_check' }];
const TASK_CODE_PATTERN = /^PP000017-\d+$/;

function taskIdFromCode(code) {
  const match = /^PP000017-(\d+)$/i.exec(String(code).trim());
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

const EDITABLE_TASK_COLUMNS = [
  'ma_task', 'ten', 'ngay_nhan', 'deadline', 'nguoi_giao', 'tien_do', 'trang_thai',
  'ghi_chu', 'link_test_case', 'dev_cross_check', 'dev_hoan_thanh_thuc_te',
];

const FIELD_LABELS = {
  ma_task: ['Số Pwire', 'task'],
  ten: ['Tên task', 'task'],
  ngay_nhan: ['Ngày giờ nhận', 'task'],
  deadline: ['Deadline', 'task'],
  dev_hoan_thanh_thuc_te: ['Thực tế dev hoàn thành', 'task'],
  nguoi_giao: ['Người giao', 'task'],
  link_test_case: ['Link Pwire', 'task'],
  dev_cross_check: ['Dev Cross check', 'task'],
  tien_do: ['Tiến độ', 'tien_do'],
  trang_thai: ['Trạng thái', 'tien_do'],
  ghi_chu: ['Ghi chú', 'tien_do'],
};

export const actorStorage = new AsyncLocalStorage();
function currentActor() {
  return actorStorage.getStore() ?? null;
}

function invalid(message) {
  const error = new Error(message);
  error.invalid = true;
  return error;
}

function notFound(message) {
  const error = new Error(message);
  error.notFound = true;
  return error;
}

export async function ensureTaskDefaults() {
  await withTransaction(async () => {
    const statusCount = (await queryOne('SELECT COUNT(*)::int AS n FROM task_statuses')).n;
    if (statusCount === 0) {
      for (let i = 0; i < DEFAULT_STATUSES.length; i += 1) {
        const [ten, mau, done, need] = DEFAULT_STATUSES[i];
        await query(
          'INSERT INTO task_statuses (ten, mau, la_hoan_thanh, yeu_cau_hoan_tat, thu_tu) VALUES ($1, $2, $3, $4, $5)',
          [ten, mau, done, need, i + 1],
        );
      }
    }
    const tplCount = (await queryOne('SELECT COUNT(*)::int AS n FROM checklist_templates')).n;
    if (tplCount === 0) {
      for (let i = 0; i < DEFAULT_TEMPLATE_ITEMS.length; i += 1) {
        await query('INSERT INTO checklist_templates (ten_muc, thu_tu) VALUES ($1, $2)', [
          DEFAULT_TEMPLATE_ITEMS[i],
          i + 1,
        ]);
      }
    }
  });
}

function parsePositiveInt(value, message) {
  if (!Number.isSafeInteger(value) || value <= 0) throw invalid(message);
  return value;
}

function normalizeDateTime(value, field) {
  const message = `${field} phải có dạng YYYY-MM-DD HH:mm`;
  if (typeof value !== 'string') throw invalid(message);
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/.exec(value.trim());
  if (!match) throw invalid(message);
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const hour = Number(match[4] ?? 0);
  const minute = Number(match[5] ?? 0);
  const date = new Date(Date.UTC(year, month - 1, day));
  const realDate = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  if (!realDate || hour > 23 || minute > 59) throw invalid(message);
  return `${match[1]}-${match[2]}-${match[3]} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function requireText(value, field, max) {
  if (typeof value !== 'string' || !value.trim()) throw invalid(`${field} không được để trống`);
  if (value.trim().length > max) throw invalid(`${field} tối đa ${max} ký tự`);
  return value.trim();
}

function escapeLike(text) {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

async function findStatus(name) {
  if (typeof name !== 'string') return null;
  return queryOne('SELECT * FROM task_statuses WHERE LOWER(ten) = LOWER($1)', [name.trim()]);
}

async function addHistory(taskId, type, field, oldValue, newValue, description) {
  await query(
    'INSERT INTO task_history (task_id, loai, truong, gia_tri_cu, gia_tri_moi, mo_ta, nguoi_thay_doi) VALUES ($1, $2, $3, $4, $5, $6, $7)',
    [taskId, type, field, oldValue, newValue, description, currentActor()],
  );
}

function clip(text, max) {
  const value = String(text ?? '');
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function formatHistoryValue(field, value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (field === 'ghi_chu') text = noteToPlainText(text);
  if (text === '') return '(trống)';
  if (field === 'tien_do') text += '%';
  return clip(text, 500);
}

const TASK_SELECT = `
  SELECT t.*,
    (SELECT COUNT(*)::int FROM checklist_items c WHERE c.task_id = t.id AND c.da_xong = 1) AS checklist_da_xong,
    (SELECT COUNT(*)::int FROM checklist_items c WHERE c.task_id = t.id) AS checklist_tong,
    (SELECT MAX(ngay) FROM progress_log p WHERE p.task_id = t.id) AS ngay_cap_nhat_cuoi,
    (SELECT cap_nhat_luc FROM progress_log p WHERE p.task_id = t.id ORDER BY ngay DESC LIMIT 1) AS gio_cap_nhat_cuoi,
    u.ten_dang_nhap AS chu_so_huu
  FROM tasks t LEFT JOIN users u ON u.id = t.nguoi_tao_id`;

const SORT_EXPRESSIONS = {
  chu_so_huu: ['LOWER(chu_so_huu)'],
  ma_task: ["NULLIF(regexp_replace(substr(ma_task, 10), '[^0-9]', '', 'g'), '')::bigint", 'LOWER(ma_task)'],
  ten: ['LOWER(ten)'],
  link_test_case: ["NULLIF(link_test_case, '')"],
  nguoi_giao: ['LOWER(nguoi_giao)'],
  deadline: ['deadline'],
  dev_hoan_thanh_thuc_te: ['dev_hoan_thanh_thuc_te'],
  tien_do: ['tien_do'],
  trang_thai: ['(SELECT thu_tu FROM task_statuses s WHERE LOWER(s.ten) = LOWER(trang_thai) LIMIT 1)'],
  checklist: ['(checklist_da_xong * 1.0 / NULLIF(checklist_tong, 0))'],
  cap_nhat: ['gio_cap_nhat_cuoi'],
  xoa_luc: ['xoa_luc'],
  nguoi_xoa: ['LOWER(nguoi_xoa)'],
};

function toListItem(row) {
  const rich = isRichNote(row.ghi_chu);
  return { ...row, ghi_chu_rich: rich, ghi_chu: rich ? noteToPlainText(row.ghi_chu).slice(0, 500) : row.ghi_chu };
}

function buildTaskFilter({ ownerId, status, q, archived, notUpdated, deleted }) {
  const where = [];
  const params = [];
  const pushParam = (val) => {
    params.push(val);
    return `$${params.length}`;
  };
  const completed = 'SELECT ten FROM task_statuses WHERE la_hoan_thanh = 1';
  if (deleted) {
    where.push('t.xoa_luc IS NOT NULL');
  } else {
    where.push('t.xoa_luc IS NULL');
    where.push(archived ? `t.trang_thai IN (${completed})` : `t.trang_thai NOT IN (${completed})`);
  }
  if (ownerId !== undefined) {
    where.push(`t.nguoi_tao_id = ${pushParam(ownerId)}`);
  }
  if (status) {
    where.push(`LOWER(t.trang_thai) = LOWER(${pushParam(status)})`);
  }
  if (notUpdated) {
    where.push(
      "NOT EXISTS (SELECT 1 FROM progress_log p WHERE p.task_id = t.id AND p.ngay = to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD'))",
    );
  }
  if (q) {
    const columns = [
      't.ma_task', 't.ten', 't.link_test_case', 't.nguoi_giao',
      't.dev_cross_check', 't.ghi_chu', 'u.ten_dang_nhap',
    ];
    const p = pushParam(`%${escapeLike(q)}%`);
    where.push(`(${columns.map((c) => `${c} ILIKE ${p} ESCAPE '\\'`).join(' OR ')})`);
  }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

export async function listTasks(options) {
  const { sort, dir, page, limit } = options;
  const filter = buildTaskFilter(options);
  const totalRow = await queryOne(
    `SELECT COUNT(*)::int AS n FROM tasks t LEFT JOIN users u ON u.id = t.nguoi_tao_id ${filter.sql}`,
    filter.params,
  );
  let orderBy = 'id DESC';
  if (sort) {
    const [first, ...rest] = SORT_EXPRESSIONS[sort];
    const direction = dir === 'desc' ? 'DESC' : 'ASC';
    orderBy = [
      `(${first}) IS NULL`,
      `${first} ${direction}`,
      ...rest.map((e) => `${e} ${direction}`),
      'id DESC',
    ].join(', ');
  }
  const pLimit = `$${filter.params.length + 1}`;
  const pOffset = `$${filter.params.length + 2}`;
  const rows = await queryAll(
    `SELECT * FROM (${TASK_SELECT} ${filter.sql}) sub ORDER BY ${orderBy} LIMIT ${pLimit} OFFSET ${pOffset}`,
    [...filter.params, limit, (page - 1) * limit],
  );
  return { items: rows.map(toListItem), total: totalRow.n };
}

export function isValidSort(sort) {
  return Object.prototype.hasOwnProperty.call(SORT_EXPRESSIONS, sort);
}

export async function listChecklists(options) {
  const result = await listTasks({ ...options, sort: undefined });
  if (result.items.length === 0) return result;
  const ids = result.items.map((t) => t.id);
  const items = await queryAll(
    'SELECT * FROM checklist_items WHERE task_id = ANY($1::int[]) ORDER BY id',
    [ids],
  );
  const byTask = new Map(ids.map((id) => [id, []]));
  items.forEach((item) => byTask.get(item.task_id).push(item));
  return { total: result.total, items: result.items.map((t) => ({ ...t, checklist_items: byTask.get(t.id) })) };
}

export async function getTaskOwnerInfo(taskId) {
  return queryOne('SELECT id, nguoi_tao_id FROM tasks WHERE id = $1 AND xoa_luc IS NULL', [taskId]);
}

export async function getChecklistItemTaskId(itemId) {
  return (await queryOne('SELECT task_id FROM checklist_items WHERE id = $1', [itemId]))?.task_id;
}

export async function getIssueTaskId(issueId) {
  return (await queryOne('SELECT task_id FROM issues WHERE id = $1', [issueId]))?.task_id;
}

export async function getTask(id) {
  const task = await queryOne(`${TASK_SELECT} WHERE t.id = $1 AND t.xoa_luc IS NULL`, [id]);
  if (!task) throw notFound('Không tìm thấy task');
  const [checklist_items, issues, progress_log] = await Promise.all([
    queryAll('SELECT * FROM checklist_items WHERE task_id = $1 ORDER BY id', [id]),
    queryAll('SELECT * FROM issues WHERE task_id = $1 ORDER BY id DESC', [id]),
    queryAll('SELECT * FROM progress_log WHERE task_id = $1 ORDER BY ngay DESC', [id]),
  ]);
  return {
    ...task,
    ghi_chu_rich: isRichNote(task.ghi_chu),
    checklist_items,
    issues,
    progress_log,
  };
}

async function getTaskWithCounts(id) {
  const task = await queryOne(`${TASK_SELECT} WHERE t.id = $1`, [id]);
  return { ...task, ghi_chu_rich: isRichNote(task.ghi_chu) };
}

export async function getTaskHistory(taskId, page, limit) {
  const total = (await queryOne('SELECT COUNT(*)::int AS n FROM task_history WHERE task_id = $1', [taskId])).n;
  const items = await queryAll(
    'SELECT id, thoi_gian, loai, truong, gia_tri_cu, gia_tri_moi, mo_ta, nguoi_thay_doi FROM task_history WHERE task_id = $1 ORDER BY id DESC LIMIT $2 OFFSET $3',
    [taskId, limit, (page - 1) * limit],
  );
  return { items, total };
}

async function normalizeTaskInput(body, existing) {
  const out = {};
  const isCreate = !existing;
  if (isCreate) {
    for (const field of ['ma_task', 'ten', 'ngay_nhan', 'nguoi_giao']) {
      if (body[field] === undefined || body[field] === null || body[field] === '') throw invalid(`${field} là bắt buộc`);
    }
  }
  const has = (field) => body[field] !== undefined;

  if (has('ma_task')) {
    const code = requireText(body.ma_task, 'ma_task', 500);
    if (isCreate || code !== existing.ma_task) {
      if (!TASK_CODE_PATTERN.test(code) || taskIdFromCode(code) === null) {
        throw invalid('Số Pwire phải bắt đầu bằng PP000017- và sau dấu - chỉ gồm chữ số, ví dụ PP000017-205779');
      }
      const duplicate = await queryOne(
        'SELECT xoa_luc FROM tasks WHERE (LOWER(ma_task) = LOWER($1) OR id = $2) AND id <> $3',
        [code, taskIdFromCode(code), existing?.id ?? 0],
      );
      if (duplicate) {
        throw invalid(
          duplicate.xoa_luc
            ? 'Số Pwire đã tồn tại trong mục Task đã xóa (nhờ quản trị viên khôi phục hoặc xóa vĩnh viễn)'
            : 'Số Pwire đã tồn tại',
        );
      }
    }
    out.ma_task = code;
  }
  if (has('ten')) out.ten = requireText(body.ten, 'ten', 500);
  if (has('nguoi_giao')) out.nguoi_giao = requireText(body.nguoi_giao, 'nguoi_giao', 200);
  if (has('ngay_nhan')) out.ngay_nhan = normalizeDateTime(body.ngay_nhan, 'ngay_nhan');
  for (const field of ['deadline', 'dev_hoan_thanh_thuc_te']) {
    if (has(field)) out[field] = body[field] === '' || body[field] === null ? null : normalizeDateTime(body[field], field);
  }
  if (has('tien_do')) {
    if (!Number.isInteger(body.tien_do) || body.tien_do < 0 || body.tien_do > 100) {
      throw invalid('tien_do phải là số nguyên từ 0 đến 100');
    }
    out.tien_do = body.tien_do;
  }
  if (has('trang_thai')) {
    const status = await findStatus(body.trang_thai);
    if (!status) throw invalid('trang_thai không hợp lệ');
    out.trang_thai = status.ten;
  }
  if (has('link_test_case')) {
    const link = body.link_test_case === null ? '' : body.link_test_case;
    if (typeof link !== 'string' || link.trim().length > 2000) throw invalid('Link Pwire tối đa 2000 ký tự');
    const trimmed = link.trim();
    if (trimmed && (isCreate || trimmed !== existing.link_test_case) && !/^https?:\/\/\S+$/i.test(trimmed)) {
      throw invalid('Link Pwire phải là địa chỉ bắt đầu bằng http:// hoặc https://');
    }
    out.link_test_case = trimmed;
  }
  if (has('dev_cross_check')) {
    const dev = body.dev_cross_check === null ? '' : body.dev_cross_check;
    if (typeof dev !== 'string') throw invalid('dev_cross_check không hợp lệ');
    if (dev.trim() === '') out.dev_cross_check = '';
    else {
      const item = await queryOne("SELECT ten FROM data_items WHERE nhom = 'dev' AND LOWER(ten) = LOWER($1)", [dev.trim()]);
      if (!item) throw invalid('dev_cross_check không có trong danh sách Dev');
      out.dev_cross_check = item.ten;
    }
  }
  if (has('ghi_chu')) out.ghi_chu = normalizeNote(body.ghi_chu);
  return out;
}

function normalizeNote(value) {
  const note = value === null ? '' : value;
  if (typeof note !== 'string') throw invalid('ghi_chu phải là chuỗi');
  if (note.length > 8000000) throw invalid('ghi_chu quá dài (tối đa 8.000.000 ký tự)');
  return sanitizeNote(note);
}

async function assertFullProgressOnlyWhenClosed(status, progress, prefix = '') {
  if (progress !== 100 || status.la_hoan_thanh) return;
  const rows = await queryAll('SELECT ten FROM task_statuses WHERE la_hoan_thanh = 1 ORDER BY thu_tu, id');
  const names = rows.map((row) => row.ten);
  if (names.length === 0) return;
  throw invalid(`${prefix}Tiến độ 100% chỉ đặt được khi trạng thái là ${names.join(' / ')} (hiện là ${status.ten})`);
}

async function assertCompletionRule(taskId, status, progress, prefix = '') {
  if (!status.yeu_cau_hoan_tat) return;
  if (progress !== 100) {
    throw invalid(`${prefix}Chưa thể chuyển sang ${status.ten}: tiến độ phải là 100% (hiện tại ${progress}%)`);
  }
  const left = (await queryOne('SELECT COUNT(*)::int AS n FROM checklist_items WHERE task_id = $1 AND da_xong = 0', [taskId])).n;
  if (left > 0) throw invalid(`${prefix}Chưa thể chuyển sang ${status.ten}: còn ${left} mục checklist chưa tick`);
}

async function upsertProgressToday(taskId, progress, statusName, note) {
  await query(
    `INSERT INTO progress_log (task_id, ngay, tien_do, trang_thai, ghi_chu, cap_nhat_luc)
     VALUES ($1, to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD'), $2, $3, $4, to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS'))
     ON CONFLICT (task_id, ngay) DO UPDATE SET
       tien_do = EXCLUDED.tien_do,
       trang_thai = EXCLUDED.trang_thai,
       ghi_chu = EXCLUDED.ghi_chu,
       cap_nhat_luc = EXCLUDED.cap_nhat_luc`,
    [taskId, progress, statusName, noteToPlainText(note).slice(0, 2000)],
  );
}

function sameValue(a, b) {
  return (a ?? '') === (b ?? '');
}

export async function createTask(body, ownerId) {
  return withTransaction(async () => {
    const data = await normalizeTaskInput(body, null);
    const firstStatus = await queryOne('SELECT ten FROM task_statuses ORDER BY thu_tu, id LIMIT 1');
    if (!firstStatus) throw invalid('Chưa có trạng thái nào');
    const taskId = taskIdFromCode(data.ma_task);
    await query(
      `INSERT INTO tasks (id, ma_task, ten, ngay_nhan, deadline, nguoi_giao, tien_do, trang_thai, ghi_chu, link_test_case,
        dev_hoan_thanh_thuc_te, dev_cross_check, nguoi_tao_id)
       VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $9, $10, $11, $12)`,
      [
        taskId, data.ma_task, data.ten, data.ngay_nhan, data.deadline ?? null, data.nguoi_giao,
        firstStatus.ten, data.ghi_chu ?? '', data.link_test_case ?? '',
        data.dev_hoan_thanh_thuc_te ?? null, data.dev_cross_check ?? '', ownerId,
      ],
    );
    await query(
      'INSERT INTO checklist_items (task_id, ten_muc) SELECT $1, ten_muc FROM checklist_templates ORDER BY thu_tu, id',
      [taskId],
    );
    await addHistory(taskId, 'task', null, null, null, 'Tạo task');
    return getTaskWithCounts(taskId);
  });
}

export async function updateTask(id, body) {
  return withTransaction(async () => {
    const existing = await queryOne('SELECT * FROM tasks WHERE id = $1 AND xoa_luc IS NULL', [id]);
    if (!existing) throw notFound('Không tìm thấy task');
    const filtered = Object.fromEntries(Object.entries(body).filter(([k]) => EDITABLE_TASK_COLUMNS.includes(k)));
    const data = await normalizeTaskInput(filtered, existing);
    if (Object.keys(data).length === 0) throw invalid('Không có trường nào để sửa');

    const nextProgress = data.tien_do ?? existing.tien_do;
    const nextStatusName = data.trang_thai ?? existing.trang_thai;
    const statusChanged = nextStatusName.toLowerCase() !== existing.trang_thai.toLowerCase();
    if (statusChanged || (data.tien_do !== undefined && data.tien_do !== existing.tien_do)) {
      const nextStatus = await findStatus(nextStatusName);
      await assertFullProgressOnlyWhenClosed(nextStatus, nextProgress);
      await assertCompletionRule(id, nextStatus, nextProgress);
    }

    let taskId = id;
    if (data.ma_task !== undefined && data.ma_task !== existing.ma_task) {
      const newId = taskIdFromCode(data.ma_task);
      if (newId !== id) {
        await query(
          `INSERT INTO tasks (id, ma_task, ten, ngay_nhan, deadline, nguoi_giao, tien_do, trang_thai, ghi_chu, link_test_case,
            dev_hoan_thanh_thuc_te, dev_cross_check, tao_luc, cap_nhat_luc, nguoi_tao_id, xoa_luc, nguoi_xoa)
           SELECT $1, ma_task, ten, ngay_nhan, deadline, nguoi_giao, tien_do, trang_thai, ghi_chu, link_test_case,
            dev_hoan_thanh_thuc_te, dev_cross_check, tao_luc, cap_nhat_luc, nguoi_tao_id, xoa_luc, nguoi_xoa
           FROM tasks WHERE id = $2`,
          [newId, id],
        );
        for (const table of ['checklist_items', 'issues', 'progress_log', 'task_history']) {
          await query(`UPDATE ${table} SET task_id = $1 WHERE task_id = $2`, [newId, id]);
        }
        await query('DELETE FROM tasks WHERE id = $1', [id]);
        taskId = newId;
      }
    }

    const changed = Object.keys(data).filter((field) => !sameValue(data[field], existing[field]));
    const keys = Object.keys(data);
    const sets = keys.map((field, idx) => `${field} = $${idx + 1}`);
    await query(
      `UPDATE tasks SET ${sets.join(', ')}, cap_nhat_luc = to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS') WHERE id = $${keys.length + 1}`,
      [...keys.map((k) => data[k]), taskId],
    );

    for (const field of changed) {
      const [label, type] = FIELD_LABELS[field];
      const oldText = formatHistoryValue(field, existing[field]);
      const newText = formatHistoryValue(field, data[field]);
      await addHistory(taskId, type, label, oldText, newText, `${label}: ${oldText} → ${newText}`);
    }
    if (changed.includes('tien_do')) {
      await upsertProgressToday(taskId, nextProgress, nextStatusName, data.ghi_chu ?? existing.ghi_chu);
    }
    return getTaskWithCounts(taskId);
  });
}

export async function deleteTask(id) {
  return withTransaction(async () => {
    if (!(await queryOne('SELECT 1 FROM tasks WHERE id = $1 AND xoa_luc IS NULL', [id]))) {
      throw notFound('Không tìm thấy task');
    }
    await query(
      "UPDATE tasks SET xoa_luc = to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS'), nguoi_xoa = $1 WHERE id = $2",
      [currentActor(), id],
    );
    await addHistory(id, 'task', null, null, null, 'Xóa task');
  });
}

export async function deleteTasks(ids) {
  return withTransaction(async () => {
    for (const id of ids) {
      await deleteTask(id);
    }
    return ids.length;
  });
}

export async function restoreTask(id) {
  return withTransaction(async () => {
    const task = await queryOne('SELECT * FROM tasks WHERE id = $1 AND xoa_luc IS NOT NULL', [id]);
    if (!task) throw notFound('Không tìm thấy task đã xóa');
    await query(
      "UPDATE tasks SET xoa_luc = NULL, nguoi_xoa = NULL, cap_nhat_luc = to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS') WHERE id = $1",
      [id],
    );
    await addHistory(id, 'task', null, null, null, 'Khôi phục task');
    return getTaskWithCounts(id);
  });
}

export async function purgeTask(id) {
  const res = await query('DELETE FROM tasks WHERE id = $1 AND xoa_luc IS NOT NULL', [id]);
  if (res.rowCount === 0) throw notFound('Không tìm thấy task đã xóa');
}

export async function transferTask(id, newOwnerId) {
  return withTransaction(async () => {
    const task = await queryOne('SELECT * FROM tasks WHERE id = $1 AND xoa_luc IS NULL', [id]);
    if (!task) throw notFound('Không tìm thấy task');
    const target = Number.isSafeInteger(newOwnerId)
      ? await queryOne('SELECT id, ten_dang_nhap FROM users WHERE id = $1', [newOwnerId])
      : null;
    if (!target) throw invalid('Tài khoản nhận task không tồn tại');
    if (task.nguoi_tao_id === target.id) throw invalid('Task đã thuộc tài khoản này');
    let oldName = '(chưa có PIC)';
    if (task.nguoi_tao_id !== null) {
      oldName = (await queryOne('SELECT ten_dang_nhap FROM users WHERE id = $1', [task.nguoi_tao_id]))?.ten_dang_nhap ?? '(đã xóa)';
    }
    await query(
      "UPDATE tasks SET nguoi_tao_id = $1, cap_nhat_luc = to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS') WHERE id = $2",
      [target.id, id],
    );
    await addHistory(id, 'task', 'PIC', oldName, target.ten_dang_nhap, `PIC: ${oldName} → ${target.ten_dang_nhap}`);
    return getTaskWithCounts(id);
  });
}

// ===== Checklist =====

export async function setChecklistItem(itemId, done) {
  return withTransaction(async () => {
    const item = await queryOne('SELECT * FROM checklist_items WHERE id = $1', [itemId]);
    if (!item) throw notFound('Không tìm thấy mục checklist');
    const value = done ? 1 : 0;
    if (item.da_xong === value) return item;
    await query(
      "UPDATE checklist_items SET da_xong = $1, xong_luc = CASE WHEN $1 = 1 THEN to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS') ELSE NULL END WHERE id = $2",
      [value, itemId],
    );
    await addHistory(item.task_id, 'checklist', null, null, null, `${value ? 'Tick' : 'Bỏ tick'} checklist: ${item.ten_muc}`);
    return queryOne('SELECT * FROM checklist_items WHERE id = $1', [itemId]);
  });
}

export async function setAllChecklist(taskId, done) {
  return withTransaction(async () => {
    const value = done ? 1 : 0;
    const count = (await queryOne('SELECT COUNT(*)::int AS n FROM checklist_items WHERE task_id = $1 AND da_xong = $2', [taskId, 1 - value])).n;
    await query(
      "UPDATE checklist_items SET da_xong = $1, xong_luc = CASE WHEN $1 = 1 THEN to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS') ELSE NULL END WHERE task_id = $2 AND da_xong = $3",
      [value, taskId, 1 - value],
    );
    if (count > 0) await addHistory(taskId, 'checklist', null, null, null, `${value ? 'Tick' : 'Bỏ tick'} tất cả checklist (${count} mục)`);
    return { items: await queryAll('SELECT * FROM checklist_items WHERE task_id = $1 ORDER BY id', [taskId]) };
  });
}

// ===== Vấn đề QnA / Process =====

const ISSUE_TYPES = ['QnA', 'Process'];
const ISSUE_STATUSES = ['Mở', 'Đã xử lý'];

export async function addIssue(taskId, body) {
  return withTransaction(async () => {
    if (!ISSUE_TYPES.includes(body.loai)) throw invalid('loai phải là QnA hoặc Process');
    const reason = requireText(body.ly_do, 'ly_do', 5000);
    const related = body.nguoi_lien_quan == null ? '' : body.nguoi_lien_quan;
    if (typeof related !== 'string' || related.trim().length > 500) throw invalid('nguoi_lien_quan tối đa 500 ký tự');
    const inserted = await queryOne(
      'INSERT INTO issues (task_id, loai, ly_do, nguoi_lien_quan) VALUES ($1, $2, $3, $4) RETURNING *',
      [taskId, body.loai, reason, related.trim()],
    );
    await addHistory(taskId, 'van_de', null, null, null, `Thêm vấn đề ${body.loai}: ${clip(reason, 80)}`);
    return inserted;
  });
}

export async function updateIssue(issueId, body) {
  return withTransaction(async () => {
    const issue = await queryOne('SELECT * FROM issues WHERE id = $1', [issueId]);
    if (!issue) throw notFound('Không tìm thấy vấn đề');
    const next = {};
    if (body.loai !== undefined) {
      if (!ISSUE_TYPES.includes(body.loai)) throw invalid('loai phải là QnA hoặc Process');
      next.loai = body.loai;
    }
    if (body.ly_do !== undefined) next.ly_do = requireText(body.ly_do, 'ly_do', 5000);
    if (body.nguoi_lien_quan !== undefined) {
      if (typeof body.nguoi_lien_quan !== 'string' || body.nguoi_lien_quan.trim().length > 500) {
        throw invalid('nguoi_lien_quan tối đa 500 ký tự');
      }
      next.nguoi_lien_quan = body.nguoi_lien_quan.trim();
    }
    if (body.trang_thai !== undefined) {
      if (!ISSUE_STATUSES.includes(body.trang_thai)) throw invalid('trang_thai phải là Mở hoặc Đã xử lý');
      next.trang_thai = body.trang_thai;
    }
    if (Object.keys(next).length === 0) throw invalid('Không có trường nào để sửa');

    const labels = { loai: 'Loại', ly_do: 'Lý do', nguoi_lien_quan: 'Người liên quan', trang_thai: 'Trạng thái' };
    const keys = Object.keys(next);
    await query(
      `UPDATE issues SET ${keys.map((f, i) => `${f} = $${i + 1}`).join(', ')} WHERE id = $${keys.length + 1}`,
      [...keys.map((k) => next[k]), issueId],
    );
    for (const field of keys) {
      if (next[field] === issue[field]) continue;
      await addHistory(
        issue.task_id,
        'van_de',
        `Vấn đề: ${labels[field]}`,
        issue[field],
        next[field],
        `Vấn đề ${issue.loai} "${clip(issue.ly_do, 40)}" - ${labels[field]}: ${clip(issue[field], 80) || '(trống)'} → ${clip(next[field], 80) || '(trống)'}`,
      );
    }
    return queryOne('SELECT * FROM issues WHERE id = $1', [issueId]);
  });
}

export async function deleteIssue(issueId) {
  return withTransaction(async () => {
    const issue = await queryOne('SELECT * FROM issues WHERE id = $1', [issueId]);
    if (!issue) throw notFound('Không tìm thấy vấn đề');
    await query('DELETE FROM issues WHERE id = $1', [issueId]);
    await addHistory(issue.task_id, 'van_de', null, null, null, `Xóa vấn đề ${issue.loai}: ${clip(issue.ly_do, 80)}`);
  });
}

// ===== Mẫu checklist =====

export async function getTemplates() {
  return { items: await queryAll('SELECT id, ten_muc, thu_tu FROM checklist_templates ORDER BY thu_tu, id') };
}

export async function saveTemplates(items) {
  return withTransaction(async () => {
    if (!Array.isArray(items) || items.length < 1 || items.length > 50) {
      throw invalid('Mẫu checklist phải có từ 1 đến 50 mục');
    }
    const names = items.map((item) => requireText(item?.ten_muc, 'ten_muc', 500));
    if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) {
      throw invalid('Tên mục checklist không được trùng nhau');
    }
    await query('DELETE FROM checklist_templates');
    for (let i = 0; i < names.length; i += 1) {
      await query('INSERT INTO checklist_templates (ten_muc, thu_tu) VALUES ($1, $2)', [names[i], i + 1]);
    }
    return getTemplates();
  });
}

export async function applyTemplates(body) {
  return withTransaction(async () => {
    const completed = 'SELECT ten FROM task_statuses WHERE la_hoan_thanh = 1';
    let ids;
    let skipped = 0;
    if (body.all === true) {
      ids = (await queryAll(`SELECT id FROM tasks WHERE xoa_luc IS NULL AND trang_thai NOT IN (${completed})`)).map((r) => r.id);
    } else {
      const list = body.task_ids;
      if (!Array.isArray(list) || list.length === 0) throw invalid('Hãy chọn tất cả hoặc ít nhất một task');
      if (list.length > 5000) throw invalid('Tối đa 5000 task mỗi lần');
      const unique = [...new Set(list)];
      unique.forEach((id) => parsePositiveInt(id, 'task_ids phải là số nguyên dương'));
      const found = await queryAll('SELECT id, trang_thai FROM tasks WHERE xoa_luc IS NULL AND id = ANY($1::int[])', [unique]);
      if (found.length !== unique.length) throw notFound('Có task không tồn tại');
      const doneNames = new Set((await queryAll(completed)).map((r) => r.ten.toLowerCase()));
      ids = found.filter((t) => !doneNames.has(t.trang_thai.toLowerCase())).map((t) => t.id);
      skipped = unique.length - ids.length;
    }

    const template = (await queryAll('SELECT ten_muc FROM checklist_templates ORDER BY thu_tu, id')).map((r) => r.ten_muc);
    const result = { tasks: ids.length, tasks_thay_doi: 0, muc_them: 0, muc_xoa: 0, tasks_bo_qua: skipped };
    for (const id of ids) {
      const current = await queryAll('SELECT * FROM checklist_items WHERE task_id = $1 ORDER BY id', [id]);
      if (current.length === template.length && current.every((c, i) => c.ten_muc === template[i])) continue;
      const keep = new Map();
      current.forEach((c) => {
        if (!keep.has(c.ten_muc)) keep.set(c.ten_muc, c);
      });
      const added = template.filter((name) => !keep.has(name)).length;
      const removed = current.length - template.filter((name) => keep.has(name)).length;
      await query('DELETE FROM checklist_items WHERE task_id = $1', [id]);
      for (const name of template) {
        const old = keep.get(name);
        await query('INSERT INTO checklist_items (task_id, ten_muc, da_xong, xong_luc) VALUES ($1, $2, $3, $4)', [
          id,
          name,
          old ? old.da_xong : 0,
          old ? old.xong_luc : null,
        ]);
      }
      await addHistory(id, 'checklist', null, null, null, `Ghi đè checklist theo mẫu (thêm ${added}, xóa ${removed} mục)`);
      result.tasks_thay_doi += 1;
      result.muc_them += added;
      result.muc_xoa += removed;
    }
    return result;
  });
}

// ===== Trạng thái task =====

export async function listStatuses() {
  return {
    items: await queryAll(
      'SELECT s.*, (SELECT COUNT(*)::int FROM tasks t WHERE LOWER(t.trang_thai) = LOWER(s.ten)) AS so_task FROM task_statuses s ORDER BY s.thu_tu, s.id',
    ),
  };
}

function optionalFlag(value, field, fallback) {
  if (value === undefined) return fallback;
  if (typeof value !== 'boolean') throw invalid(`${field} phải là true hoặc false`);
  return value ? 1 : 0;
}

export async function createStatus(body) {
  const name = requireText(body.ten, 'ten', 100);
  const color = body.mau ?? 'gray';
  if (!STATUS_COLORS.includes(color)) throw invalid('mau không hợp lệ');
  const done = optionalFlag(body.la_hoan_thanh, 'la_hoan_thanh', 0);
  const need = optionalFlag(body.yeu_cau_hoan_tat, 'yeu_cau_hoan_tat', 0);
  if (await findStatus(name)) throw invalid('Trạng thái đã tồn tại');
  const next = (await queryOne('SELECT COALESCE(MAX(thu_tu), 0)::int + 1 AS n FROM task_statuses')).n;
  const inserted = await queryOne(
    'INSERT INTO task_statuses (ten, mau, la_hoan_thanh, yeu_cau_hoan_tat, thu_tu) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    [name, color, done, need, next],
  );
  return (await listStatuses()).items.find((s) => s.id === inserted.id);
}

export async function updateStatus(id, body) {
  return withTransaction(async () => {
    const status = await queryOne('SELECT * FROM task_statuses WHERE id = $1', [id]);
    if (!status) throw notFound('Không tìm thấy trạng thái');
    const next = { ...status };
    if (body.ten !== undefined) {
      next.ten = requireText(body.ten, 'ten', 100);
      const clash = await findStatus(next.ten);
      if (clash && clash.id !== id) throw invalid('Trạng thái đã tồn tại');
    }
    if (body.mau !== undefined) {
      if (!STATUS_COLORS.includes(body.mau)) throw invalid('mau không hợp lệ');
      next.mau = body.mau;
    }
    next.la_hoan_thanh = optionalFlag(body.la_hoan_thanh, 'la_hoan_thanh', status.la_hoan_thanh);
    next.yeu_cau_hoan_tat = optionalFlag(body.yeu_cau_hoan_tat, 'yeu_cau_hoan_tat', status.yeu_cau_hoan_tat);
    if (next.ten !== status.ten) {
      await query(
        `INSERT INTO task_history (task_id, loai, truong, gia_tri_cu, gia_tri_moi, mo_ta, nguoi_thay_doi)
         SELECT id, 'tien_do', 'Trạng thái', trang_thai, $1, 'Trạng thái: ' || trang_thai || ' → ' || $1, $2 FROM tasks WHERE LOWER(trang_thai) = LOWER($3)`,
        [next.ten, currentActor(), status.ten],
      );
      await query('UPDATE tasks SET trang_thai = $1 WHERE LOWER(trang_thai) = LOWER($2)', [next.ten, status.ten]);
      await query('UPDATE progress_log SET trang_thai = $1 WHERE LOWER(trang_thai) = LOWER($2)', [next.ten, status.ten]);
    }
    await query(
      'UPDATE task_statuses SET ten = $1, mau = $2, la_hoan_thanh = $3, yeu_cau_hoan_tat = $4 WHERE id = $5',
      [next.ten, next.mau, next.la_hoan_thanh, next.yeu_cau_hoan_tat, id],
    );
    return (await listStatuses()).items.find((s) => s.id === id);
  });
}

async function moveRow(table, id, direction, scopeSql, scopeParams) {
  if (direction !== -1 && direction !== 1) throw invalid('huong phải là -1 hoặc 1');
  const rows = await queryAll(`SELECT id FROM ${table} ${scopeSql} ORDER BY thu_tu, id`, scopeParams);
  const index = rows.findIndex((r) => r.id === id);
  if (index === -1) throw notFound('Không tìm thấy mục cần di chuyển');
  const target = index + direction;
  if (target < 0 || target >= rows.length) return;
  [rows[index], rows[target]] = [rows[target], rows[index]];
  for (let i = 0; i < rows.length; i += 1) {
    await query(`UPDATE ${table} SET thu_tu = $1 WHERE id = $2`, [i + 1, rows[i].id]);
  }
}

export async function moveStatus(id, direction) {
  return withTransaction(async () => {
    await moveRow('task_statuses', id, direction, '', []);
    return listStatuses();
  });
}

export async function deleteStatus(id) {
  const status = (await listStatuses()).items.find((s) => s.id === id);
  if (!status) throw notFound('Không tìm thấy trạng thái');
  if (status.so_task > 0) throw invalid(`Không thể xóa: còn ${status.so_task} task đang dùng trạng thái này`);
  if ((await queryOne('SELECT COUNT(*)::int AS n FROM task_statuses')).n <= 1) {
    throw invalid('Không thể xóa trạng thái cuối cùng');
  }
  await query('DELETE FROM task_statuses WHERE id = $1', [id]);
}

// ===== Danh mục dữ liệu (Dev…) =====

async function countItemUsage(group, name) {
  if (!group.taskColumn) return 0;
  return (await queryOne(`SELECT COUNT(*)::int AS n FROM tasks WHERE LOWER(${group.taskColumn}) = LOWER($1)`, [name])).n;
}

export async function listDataGroups() {
  const groups = [];
  for (const group of DATA_GROUPS) {
    const rawItems = await queryAll(
      'SELECT id, nhom, ten, thu_tu FROM data_items WHERE nhom = $1 ORDER BY thu_tu, id',
      [group.key],
    );
    const items = [];
    for (const item of rawItems) {
      items.push({ ...item, so_task: await countItemUsage(group, item.ten) });
    }
    groups.push({ key: group.key, label: group.label, items });
  }
  return { groups };
}

function requireGroup(key) {
  const group = DATA_GROUPS.find((g) => g.key === key);
  if (!group) throw invalid('nhom không hợp lệ');
  return group;
}

export async function createDataItem(body) {
  const group = requireGroup(body.nhom);
  const name = requireText(body.ten, 'ten', 200);
  if (await queryOne('SELECT 1 FROM data_items WHERE nhom = $1 AND LOWER(ten) = LOWER($2)', [group.key, name])) {
    throw invalid('Tên đã tồn tại trong nhóm');
  }
  const next = (await queryOne('SELECT COALESCE(MAX(thu_tu), 0)::int + 1 AS n FROM data_items WHERE nhom = $1', [group.key])).n;
  return queryOne('INSERT INTO data_items (nhom, ten, thu_tu) VALUES ($1, $2, $3) RETURNING id, nhom, ten, thu_tu', [
    group.key,
    name,
    next,
  ]);
}

export async function createDataItemsBulk(body) {
  return withTransaction(async () => {
    const group = requireGroup(body.nhom);
    if (!Array.isArray(body.ten_list) || body.ten_list.length < 1 || body.ten_list.length > 500) {
      throw invalid('ten_list phải có từ 1 đến 500 tên');
    }
    let added = 0;
    let skipped = 0;
    for (const raw of body.ten_list) {
      const name = requireText(raw, 'ten', 200);
      if (await queryOne('SELECT 1 FROM data_items WHERE nhom = $1 AND LOWER(ten) = LOWER($2)', [group.key, name])) {
        skipped += 1;
        continue;
      }
      const next = (await queryOne('SELECT COALESCE(MAX(thu_tu), 0)::int + 1 AS n FROM data_items WHERE nhom = $1', [group.key])).n;
      await query('INSERT INTO data_items (nhom, ten, thu_tu) VALUES ($1, $2, $3)', [group.key, name, next]);
      added += 1;
    }
    return { added, skipped };
  });
}

export async function updateDataItem(id, body) {
  return withTransaction(async () => {
    const item = await queryOne('SELECT * FROM data_items WHERE id = $1', [id]);
    if (!item) throw notFound('Không tìm thấy mục dữ liệu');
    const group = requireGroup(item.nhom);
    const name = requireText(body.ten, 'ten', 200);
    const clash = await queryOne('SELECT id FROM data_items WHERE nhom = $1 AND LOWER(ten) = LOWER($2)', [item.nhom, name]);
    if (clash && clash.id !== id) throw invalid('Tên đã tồn tại trong nhóm');
    if (group.taskColumn && name !== item.ten) {
      const label = FIELD_LABELS[group.taskColumn][0];
      await query(
        `INSERT INTO task_history (task_id, loai, truong, gia_tri_cu, gia_tri_moi, mo_ta, nguoi_thay_doi)
         SELECT id, 'task', $1, $2, $3, $1 || ': ' || $2 || ' → ' || $3, $4 FROM tasks WHERE LOWER(${group.taskColumn}) = LOWER($5)`,
        [label, item.ten, name, currentActor(), item.ten],
      );
      await query(`UPDATE tasks SET ${group.taskColumn} = $1 WHERE LOWER(${group.taskColumn}) = LOWER($2)`, [name, item.ten]);
    }
    await query('UPDATE data_items SET ten = $1 WHERE id = $2', [name, id]);
    return queryOne('SELECT id, nhom, ten, thu_tu FROM data_items WHERE id = $1', [id]);
  });
}

export async function moveDataItem(id, direction) {
  return withTransaction(async () => {
    const item = await queryOne('SELECT nhom FROM data_items WHERE id = $1', [id]);
    if (!item) throw notFound('Không tìm thấy mục dữ liệu');
    await moveRow('data_items', id, direction, 'WHERE nhom = $1', [item.nhom]);
    return listDataGroups();
  });
}

export async function deleteDataItem(id) {
  const item = await queryOne('SELECT * FROM data_items WHERE id = $1', [id]);
  if (!item) throw notFound('Không tìm thấy mục dữ liệu');
  const used = await countItemUsage(requireGroup(item.nhom), item.ten);
  if (used > 0) throw invalid(`Không thể xóa: còn ${used} task đang dùng mục này`);
  await query('DELETE FROM data_items WHERE id = $1', [id]);
}

// ===== EOD =====

export async function saveEod(items) {
  return withTransaction(async () => {
    if (!Array.isArray(items) || items.length === 0) throw invalid('items phải là mảng không rỗng');
    const seen = new Set();
    for (const item of items) {
      parsePositiveInt(item?.task_id, 'task_id phải là số nguyên dương');
      if (seen.has(item.task_id)) throw invalid('task_id bị lặp');
      seen.add(item.task_id);
    }
    for (const item of items) {
      const task = await queryOne('SELECT * FROM tasks WHERE id = $1 AND xoa_luc IS NULL', [item.task_id]);
      if (!task) throw notFound('Không tìm thấy task');
      const prefix = `Task ${task.ma_task}: `;
      if (!Number.isInteger(item.tien_do) || item.tien_do < 0 || item.tien_do > 100) {
        throw invalid(`${prefix}tien_do phải là số nguyên từ 0 đến 100`);
      }
      const status = await findStatus(item.trang_thai);
      if (!status) throw invalid(`${prefix}trang_thai không hợp lệ`);
      const note = item.ghi_chu === undefined ? task.ghi_chu : normalizeNote(item.ghi_chu);
      if (item.tien_do !== task.tien_do || status.ten.toLowerCase() !== task.trang_thai.toLowerCase()) {
        await assertFullProgressOnlyWhenClosed(status, item.tien_do, prefix);
      }
      await assertCompletionRule(task.id, status, item.tien_do, prefix);

      const next = { tien_do: item.tien_do, trang_thai: status.ten, ghi_chu: note };
      const changed = Object.keys(next).filter((field) => !sameValue(next[field], task[field]));
      await query(
        "UPDATE tasks SET tien_do = $1, trang_thai = $2, ghi_chu = $3, cap_nhat_luc = to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS') WHERE id = $4",
        [next.tien_do, next.trang_thai, next.ghi_chu, task.id],
      );
      await upsertProgressToday(task.id, next.tien_do, next.trang_thai, note);
      for (const field of changed) {
        const [label, type] = FIELD_LABELS[field];
        const oldText = formatHistoryValue(field, task[field]);
        const newText = formatHistoryValue(field, next[field]);
        await addHistory(task.id, type, label, oldText, newText, `${label}: ${oldText} → ${newText}`);
      }
      if (changed.length === 0) {
        await addHistory(
          task.id,
          'tien_do',
          null,
          null,
          null,
          `Xác nhận không đổi (tiến độ ${task.tien_do}%, trạng thái ${task.trang_thai})`,
        );
      }
    }
    return { saved: items.length };
  });
}

export async function listTasksForExport(ownerId) {
  const where = ownerId === undefined ? 'WHERE t.xoa_luc IS NULL' : 'WHERE t.xoa_luc IS NULL AND t.nguoi_tao_id = $1';
  const params = ownerId === undefined ? [] : [ownerId];
  return queryAll(`${TASK_SELECT} ${where} ORDER BY t.id`, params);
}
