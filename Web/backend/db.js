// Lớp database PostgreSQL: kết nối Pool, thiết lập múi giờ Asia/Ho_Chi_Minh và cung cấp helper async/transaction.
import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const BACKEND_DIR = path.dirname(fileURLToPath(import.meta.url));
export const BACKUP_ROOT = BACKEND_DIR;

const DATABASE_URL =
  process.env.DATABASE_URL || 'postgresql://mtdd:MinhThanh%406021@192.168.20.28:2410/mtdd';

export const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

// Đặt timezone Asia/Ho_Chi_Minh cho mỗi kết nối mới trong pool
pool.on('connect', (client) => {
  client.query("SET TIME ZONE 'Asia/Ho_Chi_Minh'").catch(() => {});
});

const txStorage = new AsyncLocalStorage();

function runner() {
  return txStorage.getStore() ?? pool;
}

export async function query(sql, params = []) {
  return runner().query(sql, params);
}

export async function queryAll(sql, params = []) {
  const res = await runner().query(sql, params);
  return res.rows;
}

export async function queryOne(sql, params = []) {
  const res = await runner().query(sql, params);
  return res.rows[0] ?? null;
}

export async function withTransaction(fn) {
  // Nếu đã nằm trong transaction lồng nhau thì dùng savepoint
  const existing = txStorage.getStore();
  if (existing) {
    return fn(existing);
  }
  const client = await pool.connect();
  try {
    await client.query("SET TIME ZONE 'Asia/Ho_Chi_Minh'");
    await client.query('BEGIN');
    const result = await txStorage.run(client, () => fn(client));
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function initDb() {
  const schemaSql = fs.readFileSync(path.join(BACKEND_DIR, 'schema.pg.sql'), 'utf8');
  await pool.query(schemaSql);
  await pool.query('ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS het_han TEXT');
  await pool.query('ALTER TABLE ot_kr_logs DROP CONSTRAINT IF EXISTS ot_kr_logs_loai_check');
  await pool.query("ALTER TABLE ot_kr_logs ADD CONSTRAINT ot_kr_logs_loai_check CHECK (loai IN ('ot','nghi_kr','nghi_phep'))");
  await pool.query('ALTER TABLE ot_kr_logs ADD COLUMN IF NOT EXISTS he_so NUMERIC(4,2) NOT NULL DEFAULT 1.5');
  await pool.query('ALTER TABLE ot_kr_logs DROP CONSTRAINT IF EXISTS ot_kr_logs_user_id_ngay_key');
}
