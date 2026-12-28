// Script di trú toàn bộ dữ liệu từ mtdd.db (SQLite) sang PostgreSQL.
import './loadEnv.js';
import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDb, pool, withTransaction } from './db.js';

const BACKEND_DIR = path.dirname(fileURLToPath(import.meta.url));
const SQLITE_PATH = path.join(BACKEND_DIR, 'mtdd.db');

const TABLES = [
  'users',
  'sessions',
  'task_statuses',
  'checklist_templates',
  'data_items',
  'tasks',
  'checklist_items',
  'issues',
  'progress_log',
  'task_history',
  'cham_cong',
  'api_keys',
  'ngay_nghi',
];

async function migrate() {
  await initDb();
  const sqlite = new Database(SQLITE_PATH, { readonly: true });

  await withTransaction(async (client) => {
    for (const table of TABLES) {
      const rows = sqlite.prepare(`SELECT * FROM ${table}`).all();
      if (rows.length === 0) {
        console.log(`${table}: 0 rows (skipped)`);
        continue;
      }

      // Xóa dữ liệu cũ trên PG để migrate sạch 1-1 từ SQLite
      await client.query(`TRUNCATE TABLE ${table} RESTART IDENTITY CASCADE`);

      const cols = Object.keys(rows[0]);
      const colSql = cols.map((c) => `"${c}"`).join(', ');
      const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(', ');
      const insertSql = `INSERT INTO ${table} (${colSql}) VALUES (${placeholders})`;

      for (const row of rows) {
        await client.query(insertSql, cols.map((c) => row[c]));
      }

      // Đồng bộ lại IDENTITY sequence theo max(id)
      await client.query(
        `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1), (SELECT COUNT(*) > 0 FROM ${table}))`,
      );
      console.log(`${table}: migrated ${rows.length} rows`);
    }
  });

  // Đối chiếu lại tổng số dòng từng bảng
  console.log('\n--- Verify row counts ---');
  for (const table of TABLES) {
    const sqCount = sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
    const pgRes = await pool.query(`SELECT COUNT(*)::int AS n FROM ${table}`);
    const pgCount = pgRes.rows[0].n;
    if (sqCount !== pgCount) {
      throw new Error(`Mismatch on ${table}: sqlite=${sqCount}, pg=${pgCount}`);
    }
    console.log(`${table}: OK (${pgCount} rows)`);
  }

  sqlite.close();
  await pool.end();
  console.log('\nMIGRATION_COMPLETED_SUCCESSFULLY');
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
