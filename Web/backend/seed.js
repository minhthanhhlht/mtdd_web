// Dữ liệu khởi tạo riêng (danh sách Dev, mẫu checklist) đọc từ seed-data.json trên PostgreSQL.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { query, queryOne, withTransaction } from './db.js';

const BACKEND_DIR = path.dirname(fileURLToPath(import.meta.url));
const SEED_FILE = process.env.SEED_FILE ? path.resolve(process.env.SEED_FILE) : path.join(BACKEND_DIR, 'seed-data.json');

function loadSeedData() {
  if (!fs.existsSync(SEED_FILE)) return null;
  let data;
  try {
    data = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
  } catch {
    throw new Error('seed-data.json khong phai JSON hop le');
  }
  const clean = (list, field, max) => {
    if (list === undefined) return [];
    if (!Array.isArray(list)) throw new Error(`seed-data.json: "${field}" phai la mang chuoi`);
    return list
      .map((item) => {
        if (typeof item !== 'string') throw new Error(`seed-data.json: "${field}" co gia tri khong phai chuoi`);
        const text = item.trim();
        if (text.length > max) throw new Error(`seed-data.json: "${field}" co muc dai qua ${max} ky tu`);
        return text;
      })
      .filter(Boolean);
  };
  return { dev: clean(data.dev, 'dev', 200), checklist: clean(data.checklist, 'checklist', 500) };
}

async function addDevNames(names) {
  return withTransaction(async () => {
    let next = (await queryOne("SELECT COALESCE(MAX(thu_tu), 0)::int AS n FROM data_items WHERE nhom = 'dev'")).n;
    let added = 0;
    for (const name of names) {
      if (await queryOne("SELECT 1 FROM data_items WHERE nhom = 'dev' AND LOWER(ten) = LOWER($1)", [name])) continue;
      next += 1;
      await query("INSERT INTO data_items (nhom, ten, thu_tu) VALUES ('dev', $1, $2)", [name, next]);
      added += 1;
    }
    return added;
  });
}

export async function seedDevIfEmpty() {
  const data = loadSeedData();
  if (!data || data.dev.length === 0) return 0;
  const count = (await queryOne("SELECT COUNT(*)::int AS n FROM data_items WHERE nhom = 'dev'")).n;
  if (count > 0) return 0;
  const added = await addDevNames(data.dev);
  if (added > 0) console.log(`Da nap ${added} ten Dev tu seed-data.json.`);
  return added;
}
