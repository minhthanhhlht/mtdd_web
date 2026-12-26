// Máy chủ Express: API tài khoản & phục vụ giao diện đã build (frontend/dist) trên cùng một cổng.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import {
  authRouter,
  enforceAdmin,
  enforcePasswordChange,
  ensureDefaultAdmin,
  requireLogin,
  usersRouter,
} from './auth.js';
import { driveRouter } from './drive.js';

ensureDefaultAdmin();

const PORT = Number(process.env.PORT) || 608;
const HOST = '0.0.0.0';
const BACKEND_DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(BACKEND_DIR, '..', 'frontend', 'dist');

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
}
app.use(express.json({ limit: '3mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', authRouter);
app.use('/api/users', requireLogin, enforcePasswordChange, enforceAdmin, usersRouter);
app.use('/api/drive', requireLogin, enforcePasswordChange, driveRouter);

// API không khớp
app.use('/api', (_req, res) => res.status(404).json({ error: 'Không tìm thấy API' }));

// Phục vụ giao diện đã build (Web/dist)
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
}

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Lỗi hệ thống' : err.message });
});

app.listen(PORT, HOST, () => {
  console.log(`MTDD Server dang chay tai http://127.0.0.1:${PORT}`);
});
