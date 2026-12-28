// Lớp database: mở SQLite, bật WAL + foreign keys và khởi tạo schema.
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BACKEND_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DB_FILE = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : path.join(BACKEND_DIR, 'mtdd.db');
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });

export const db = new Database(DB_FILE);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const schemaSql = fs.readFileSync(path.join(BACKEND_DIR, 'schema.sql'), 'utf8');
db.exec(schemaSql);

// Migration nhẹ: bổ sung các cột mới nếu DB cũ chưa có
const userCols = new Set(db.prepare('PRAGMA table_info(users)').all().map((c) => c.name));
const missingUserCols = [
  ['han_muc_luu_tru', 'INTEGER'],
  ['ho_ten', "TEXT NOT NULL DEFAULT ''"],
  ['email', "TEXT NOT NULL DEFAULT ''"],
  ['so_dien_thoai', "TEXT NOT NULL DEFAULT ''"],
  ['chuc_vu', "TEXT NOT NULL DEFAULT ''"],
  ['gioi_thieu', "TEXT NOT NULL DEFAULT ''"],
  ['anh_dai_dien', "TEXT NOT NULL DEFAULT ''"],
];
for (const [col, def] of missingUserCols) {
  if (!userCols.has(col)) {
    db.exec(`ALTER TABLE users ADD COLUMN ${col} ${def}`);
  }
}
