// Sao lưu dữ liệu PostgreSQL: xuất toàn bộ bảng thành file JSON trong thư mục backups/.
import fs from 'node:fs';
import path from 'node:path';
import { BACKUP_ROOT, queryAll } from './db.js';

export const BACKUP_DIR = path.join(BACKUP_ROOT, 'backups');
const BACKUP_NAME = /^mtdd_\d{4}-\d{2}-\d{2}(?:_\d{4})?\.json$/;

const BACKUP_TABLES = [
  'users',
  'task_statuses',
  'checklist_templates',
  'data_items',
  'tasks',
  'checklist_items',
  'issues',
  'progress_log',
  'task_history',
  'cham_cong',
  'ngay_nghi',
];

function notFound(message) {
  const error = new Error(message);
  error.notFound = true;
  return error;
}

function describe(name) {
  const stat = fs.statSync(path.join(BACKUP_DIR, name));
  return {
    ten: name,
    kich_thuoc: stat.size,
    tao_luc: `${stat.mtime.toLocaleDateString('sv-SE')} ${stat.mtime.toLocaleTimeString('sv-SE')}`,
    _mtime: stat.mtimeMs,
  };
}

export async function createBackup() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const now = new Date();
  const stamp = `${now.toLocaleDateString('sv-SE')}_${now.toLocaleTimeString('sv-SE').slice(0, 5).replace(':', '')}`;
  const name = `mtdd_${stamp}.json`;

  const snapshot = { exportedAt: now.toISOString(), tables: {} };
  for (const table of BACKUP_TABLES) {
    snapshot.tables[table] = await queryAll(`SELECT * FROM ${table} ORDER BY id`);
  }
  fs.writeFileSync(path.join(BACKUP_DIR, name), JSON.stringify(snapshot, null, 2), 'utf8');

  const { _mtime, ...info } = describe(name);
  return info;
}

export function listBackups() {
  if (!fs.existsSync(BACKUP_DIR)) return [];
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((name) => BACKUP_NAME.test(name))
    .map(describe)
    .sort((a, b) => b._mtime - a._mtime)
    .map(({ _mtime, ...info }) => info);
}

export function backupPath(name) {
  if (typeof name !== 'string' || !BACKUP_NAME.test(name)) throw notFound('Không tìm thấy bản sao lưu');
  const full = path.join(BACKUP_DIR, name);
  if (!fs.existsSync(full)) throw notFound('Không tìm thấy bản sao lưu');
  return full;
}

export function deleteBackup(name) {
  fs.unlinkSync(backupPath(name));
}
