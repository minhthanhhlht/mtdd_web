// Máy chủ Express: API tài khoản, Drive, Task, Chấm công & phục vụ giao diện đã build (frontend/dist) trên cùng một cổng.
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
import { driveRouter } from './drive.js';
import { seedDevIfEmpty } from './seed.js';
import { actorStorage } from './taskStore.js';
import { tasksRouter } from './tasksRouter.js';
import { wifiRouter } from './wifi/wifiRouter.js';

ensureDefaultAdmin();
seedDevIfEmpty();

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

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', authRouter);
app.use('/api/external', externalRouter);

app.use('/api', requireLogin, enforcePasswordChange, enforceTaskRoles);
app.use('/api', (req, _res, next) => actorStorage.run(req.user.ten_dang_nhap, next));

app.use('/api/users', enforceAdmin, usersRouter);
app.use('/api/drive', driveRouter);
app.use('/api/attendance', attendanceRouter);
app.use('/api/api-keys', apiKeysRouter);
app.use('/api/wifi', wifiRouter);
app.use('/api', tasksRouter);

// API không khớp
app.use('/api', (_req, res) => res.status(404).json({ error: 'Không tìm thấy API' }));

// Phục vụ giao diện đã build (Web/frontend/dist)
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
  console.log(`MTDD Server dang chay tai http://127.0.0.1:${PORT}`);
});
