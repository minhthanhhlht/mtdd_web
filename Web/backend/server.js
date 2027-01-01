// Máy chủ Express: API tài khoản, Drive, Task, Chấm công, WiFi & phục vụ frontend/dist trên cổng 608 (PostgreSQL).
import './loadEnv.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import {
  authRouter,
  enforceAdmin,
  enforcePasswordChange,
  enforceTaskRoles,
  ensureDefaultAdmin,
  requireLogin,
  usersRouter,
} from './auth.js';
import { apiKeysRouter, attendanceRouter, externalRouter } from './attendance.js';
import { startBackupScheduler } from './backups.js';
import { initDb, queryOne } from './db.js';
import { driveRouter } from './drive.js';
import { ensureIpamDefaults, ipamRouter } from './ipam.js';
import { seedDevIfEmpty } from './seed.js';
import { actorStorage, ensureTaskDefaults } from './taskStore.js';
import { tasksRouter } from './tasksRouter.js';
import { startTelegramBot, startTelegramScheduler, telegramRouter } from './telegram.js';
import { wifiRouter } from './wifi/wifiRouter.js';

await initDb();
await ensureDefaultAdmin();
await ensureTaskDefaults();
await ensureIpamDefaults();
await seedDevIfEmpty();
startBackupScheduler();
startTelegramBot();
startTelegramScheduler();

const PORT = Number(process.env.PORT) || 608;
const HOST = '0.0.0.0';
const BACKEND_DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(BACKEND_DIR, '..', 'frontend', 'dist');

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
}
app.use(express.json({ limit: '12mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await queryOne('SELECT 1 AS ok');
    res.json({ ok: true, db: 'postgresql' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.use('/api/auth', authRouter);
app.use('/api/external', externalRouter);

app.use('/api', requireLogin, enforcePasswordChange, enforceTaskRoles);
app.use('/api', (req, _res, next) => actorStorage.run(req.user.ten_dang_nhap, next));

app.use('/api/users', enforceAdmin, usersRouter);
app.use('/api/drive', driveRouter);
app.use('/api/attendance', attendanceRouter);
app.use('/api/api-keys', apiKeysRouter);
app.use('/api/telegram', telegramRouter);
app.use('/api/wifi', wifiRouter);
app.use('/api/ipam', ipamRouter);
app.use('/api', tasksRouter);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Không tìm thấy API' }));

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
}

app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON không hợp lệ' });
  if (err.type === 'entity.too.large') return res.status(400).json({ error: 'Dữ liệu quá lớn' });
  let status = 500;
  if (err.status) status = err.status;
  else if (err.invalid) status = 400;
  else if (err.notFound) status = 404;
  if (status >= 500) {
    console.error(err);
    return res.status(500).json({ error: 'Lỗi hệ thống' });
  }
  return res.status(status).json({ error: err.message });
});

app.listen(PORT, HOST, () => {
  console.log(`MTDD Server (PostgreSQL) dang chay tai http://127.0.0.1:${PORT}`);
});
