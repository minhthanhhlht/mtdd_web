// Router API cho phân hệ Quản lý Task, Checklist, Trạng thái, Danh mục, EOD, Sao lưu & Xuất CSV (PostgreSQL).
import express from 'express';
import * as store from './taskStore.js';
import { assertTaskAccess, getOwnerScope, handle } from './auth.js';
import { backupPath, createBackup, deleteBackup, getBackupConfig, listBackups, runBackupJob, saveBackupConfig } from './backups.js';
import { noteToPlainText } from './noteHtml.js';

export const tasksRouter = express.Router();

function bad(message) {
  const error = new Error(message);
  error.invalid = true;
  return error;
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw bad('id không hợp lệ');
  return id;
}

function getBody(req) {
  if (req.body === null || typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw bad('Dữ liệu gửi lên phải là object');
  }
  return req.body;
}

function parsePaging(queryObj, defaultLimit = 50) {
  let page = 1;
  let limit = defaultLimit;
  if (queryObj.page !== undefined) {
    page = Number(queryObj.page);
    if (!Number.isSafeInteger(page) || page < 1) throw bad('page không hợp lệ');
  }
  if (queryObj.limit !== undefined) {
    limit = Number(queryObj.limit);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) throw bad('limit phải từ 1 đến 200');
  }
  return { page, limit };
}

function parseFlag(value, name) {
  if (value === undefined) return false;
  if (value !== '0' && value !== '1') throw bad(`${name} phải là 0 hoặc 1`);
  return value === '1';
}

function parseTaskQuery(req) {
  const { page, limit } = parsePaging(req.query);
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const status = typeof req.query.trang_thai === 'string' ? req.query.trang_thai.trim() : '';
  return {
    ownerId: getOwnerScope(req),
    status,
    q,
    page,
    limit,
    archived: parseFlag(req.query.archived, 'archived'),
    notUpdated: parseFlag(req.query.chua_cap_nhat, 'chua_cap_nhat'),
  };
}

// ===== Task =====

tasksRouter.get('/tasks', handle(async (req, res) => {
  const options = parseTaskQuery(req);
  if (req.query.sort !== undefined) {
    if (!store.isValidSort(req.query.sort)) throw bad('sort không hợp lệ');
    if (req.query.dir !== undefined && !['asc', 'desc'].includes(req.query.dir)) throw bad('dir phải là asc hoặc desc');
    options.sort = req.query.sort;
    options.dir = req.query.dir ?? 'asc';
  }
  res.json(await store.listTasks(options));
}));

tasksRouter.get('/checklists', handle(async (req, res) => {
  res.json(await store.listChecklists(parseTaskQuery(req)));
}));

tasksRouter.post('/tasks', handle(async (req, res) => {
  res.status(201).json(await store.createTask(getBody(req), req.user.id));
}));

tasksRouter.get('/tasks/:id', handle(async (req, res) => {
  const id = parseId(req.params.id);
  await assertTaskAccess(req, id);
  res.json(await store.getTask(id));
}));

tasksRouter.get('/tasks/:id/history', handle(async (req, res) => {
  const id = parseId(req.params.id);
  await assertTaskAccess(req, id);
  const { page, limit } = parsePaging(req.query);
  res.json(await store.getTaskHistory(id, page, limit));
}));

tasksRouter.put('/tasks/:id/owner', handle(async (req, res) => {
  const id = parseId(req.params.id);
  res.json(await store.transferTask(id, getBody(req).user_id));
}));

tasksRouter.put('/tasks/:id/checklist', handle(async (req, res) => {
  const id = parseId(req.params.id);
  await assertTaskAccess(req, id);
  const { da_xong: done } = getBody(req);
  if (![true, false, 0, 1].includes(done)) throw bad('da_xong phải là true hoặc false');
  res.json(await store.setAllChecklist(id, Boolean(done)));
}));

tasksRouter.put('/tasks/:id', handle(async (req, res) => {
  const id = parseId(req.params.id);
  await assertTaskAccess(req, id);
  res.json(await store.updateTask(id, getBody(req)));
}));

tasksRouter.post('/tasks/delete', handle(async (req, res) => {
  const { ids } = getBody(req);
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 200) throw bad('ids phải là danh sách 1 đến 200 task');
  if (!ids.every((id) => Number.isSafeInteger(id) && id > 0)) throw bad('id không hợp lệ');
  const unique = [...new Set(ids)];
  for (const id of unique) await assertTaskAccess(req, id);
  res.json({ deleted: await store.deleteTasks(unique) });
}));

tasksRouter.delete('/tasks/:id', handle(async (req, res) => {
  const id = parseId(req.params.id);
  await assertTaskAccess(req, id);
  await store.deleteTask(id);
  res.status(204).end();
}));

// ===== Task đã xóa =====

tasksRouter.get('/deleted-tasks', handle(async (req, res) => {
  const options = { ...parseTaskQuery(req), deleted: true, sort: 'xoa_luc', dir: 'desc' };
  if (req.query.sort !== undefined) {
    if (!store.isValidSort(req.query.sort)) throw bad('sort không hợp lệ');
    options.sort = req.query.sort;
  }
  if (req.query.dir !== undefined) {
    if (!['asc', 'desc'].includes(req.query.dir)) throw bad('dir phải là asc hoặc desc');
    options.dir = req.query.dir;
  }
  res.json(await store.listTasks(options));
}));

tasksRouter.post('/deleted-tasks/:id/restore', handle(async (req, res) => {
  res.json(await store.restoreTask(parseId(req.params.id)));
}));

tasksRouter.delete('/deleted-tasks/:id', handle(async (req, res) => {
  await store.purgeTask(parseId(req.params.id));
  res.status(204).end();
}));

// ===== Sao lưu database =====

tasksRouter.get('/backups', handle((_req, res) => {
  res.json({ items: listBackups() });
}));

tasksRouter.post('/backups', handle(async (_req, res) => {
  res.status(201).json(await createBackup());
}));

tasksRouter.get('/backups/config', handle(async (_req, res) => {
  res.json({ config: await getBackupConfig() });
}));

tasksRouter.put('/backups/config', handle(async (req, res) => {
  res.json({ config: await saveBackupConfig(getBody(req)) });
}));

tasksRouter.post('/backups/run-now', handle(async (req, res) => {
  const body = getBody(req);
  res.status(201).json(await runBackupJob({ forceUploadDrive: body.upload_drive }));
}));

tasksRouter.get('/backups/:name', handle((req, res) => {
  res.download(backupPath(req.params.name), req.params.name);
}));

tasksRouter.delete('/backups/:name', handle((req, res) => {
  deleteBackup(req.params.name);
  res.status(204).end();
}));

// ===== Checklist & Vấn đề =====

tasksRouter.put('/checklist/:id', handle(async (req, res) => {
  const id = parseId(req.params.id);
  const taskId = await store.getChecklistItemTaskId(id);
  if (taskId === undefined) throw Object.assign(new Error('Không tìm thấy mục checklist'), { notFound: true });
  await assertTaskAccess(req, taskId);
  const { da_xong: done } = getBody(req);
  if (![true, false, 0, 1].includes(done)) throw bad('da_xong phải là true hoặc false');
  res.json(await store.setChecklistItem(id, Boolean(done)));
}));

tasksRouter.post('/tasks/:id/issues', handle(async (req, res) => {
  const id = parseId(req.params.id);
  await assertTaskAccess(req, id);
  res.status(201).json(await store.addIssue(id, getBody(req)));
}));

tasksRouter.put('/issues/:id', handle(async (req, res) => {
  const id = parseId(req.params.id);
  const taskId = await store.getIssueTaskId(id);
  if (taskId === undefined) throw Object.assign(new Error('Không tìm thấy vấn đề'), { notFound: true });
  await assertTaskAccess(req, taskId);
  res.json(await store.updateIssue(id, getBody(req)));
}));

tasksRouter.delete('/issues/:id', handle(async (req, res) => {
  const id = parseId(req.params.id);
  const taskId = await store.getIssueTaskId(id);
  if (taskId === undefined) throw Object.assign(new Error('Không tìm thấy vấn đề'), { notFound: true });
  await assertTaskAccess(req, taskId);
  await store.deleteIssue(id);
  res.status(204).end();
}));

tasksRouter.get('/checklist-templates', handle(async (_req, res) => res.json(await store.getTemplates())));
tasksRouter.put('/checklist-templates', handle(async (req, res) => res.json(await store.saveTemplates(getBody(req).items))));
tasksRouter.post('/checklist-templates/apply', handle(async (req, res) => res.json(await store.applyTemplates(getBody(req)))));

// ===== Trạng thái & Danh mục =====

tasksRouter.get('/statuses', handle(async (_req, res) => res.json(await store.listStatuses())));
tasksRouter.post('/statuses', handle(async (req, res) => res.status(201).json(await store.createStatus(getBody(req)))));
tasksRouter.put('/statuses/:id/move', handle(async (req, res) => res.json(await store.moveStatus(parseId(req.params.id), getBody(req).huong))));
tasksRouter.put('/statuses/:id', handle(async (req, res) => res.json(await store.updateStatus(parseId(req.params.id), getBody(req)))));
tasksRouter.delete('/statuses/:id', handle(async (req, res) => {
  await store.deleteStatus(parseId(req.params.id));
  res.status(204).end();
}));

tasksRouter.get('/data-groups', handle(async (_req, res) => res.json(await store.listDataGroups())));
tasksRouter.post('/data-items/bulk', handle(async (req, res) => res.status(201).json(await store.createDataItemsBulk(getBody(req)))));
tasksRouter.post('/data-items', handle(async (req, res) => res.status(201).json(await store.createDataItem(getBody(req)))));
tasksRouter.put('/data-items/:id/move', handle(async (req, res) => res.json(await store.moveDataItem(parseId(req.params.id), getBody(req).huong))));
tasksRouter.put('/data-items/:id', handle(async (req, res) => res.json(await store.updateDataItem(parseId(req.params.id), getBody(req)))));
tasksRouter.delete('/data-items/:id', handle(async (req, res) => {
  await store.deleteDataItem(parseId(req.params.id));
  res.status(204).end();
}));

// ===== EOD =====

tasksRouter.post('/eod', handle(async (req, res) => {
  const { items } = getBody(req);
  if (Array.isArray(items)) {
    for (const item of items) {
      if (Number.isSafeInteger(item?.task_id) && item.task_id > 0) await assertTaskAccess(req, item.task_id);
    }
  }
  res.json(await store.saveEod(items));
}));

// ===== Xuất CSV =====

function csvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

tasksRouter.get('/export', handle(async (req, res) => {
  const columns = [
    'ma_task', 'ten', 'ngay_nhan', 'deadline', 'dev_hoan_thanh_thuc_te', 'nguoi_giao', 'dev_cross_check',
    'tien_do', 'trang_thai', 'ghi_chu', 'link_test_case', 'checklist_da_xong', 'checklist_tong', 'tao_luc', 'cap_nhat_luc',
  ];
  const rows = await store.listTasksForExport(getOwnerScope(req));
  const lines = [columns.map(csvCell).join(',')];
  for (const row of rows) {
    lines.push(columns.map((c) => csvCell(c === 'ghi_chu' ? noteToPlainText(row.ghi_chu) : row[c])).join(','));
  }
  const today = new Date().toLocaleDateString('sv-SE');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="tasks_${today}.csv"`);
  res.send(`\uFEFF${lines.join('\r\n')}\r\n`);
}));
