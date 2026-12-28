// API Google Drive NAS: duyệt thư mục, tạo thư mục, upload, download/stream, đổi tên và xóa vào thùng rác.
import { PassThrough } from 'node:stream';
import express from 'express';
import { google } from 'googleapis';
import multer from 'multer';
import { queryOne } from './db.js';

const handle = (fn) => (req, res, next) => {
  try {
    const result = fn(req, res, next);
    if (result && typeof result.catch === 'function') result.catch(next);
  } catch (error) {
    next(error);
  }
};

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const FOLDER_SIZE_TTL_MS = 2 * 60 * 1000;
const folderSizeCache = new Map();
const userHomeCache = new Map();

function invalidateFolderSizeCache() {
  folderSizeCache.clear();
}

async function getEffectiveRootId(drive, user) {
  const globalRoot = getRootFolderId();
  if (user?.vai_tro === 'admin') return globalRoot;

  const cacheKey = `${globalRoot}:${user.ten_dang_nhap.toLowerCase()}`;
  const cached = userHomeCache.get(cacheKey);
  if (cached) return cached;

  const homeId = await ensureDriveFolder(drive, globalRoot, user.ten_dang_nhap);
  userHomeCache.set(cacheKey, homeId);
  return homeId;
}

async function isInsideRoot(drive, itemId, rootId) {
  if (!itemId || !rootId) return false;
  if (itemId === rootId) return true;

  let currentId = itemId;
  const visited = new Set();
  for (let depth = 0; depth < 25; depth += 1) {
    if (visited.has(currentId)) return false;
    visited.add(currentId);

    const { data } = await drive.files.get({
      fileId: currentId,
      fields: 'id, parents',
      supportsAllDrives: true,
    });
    const parents = data.parents ?? [];
    if (parents.includes(rootId)) return true;
    if (parents.length === 0) return false;
    currentId = parents[0];
  }
  return false;
}

async function assertAccess(drive, itemId, user, { allowRoot = true } = {}) {
  const rootId = await getEffectiveRootId(drive, user);
  if (!allowRoot && itemId === rootId) {
    throw fail(403, 'Không thể thao tác trực tiếp trên thư mục gốc');
  }
  if (user?.vai_tro === 'admin') return rootId;
  const ok = await isInsideRoot(drive, itemId, rootId).catch(() => false);
  if (!ok) throw fail(403, 'Bạn không có quyền truy cập mục này');
  return rootId;
}

async function computeFolderSize(drive, folderId, visited = new Set()) {
  const cached = folderSizeCache.get(folderId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.size;
  }
  if (visited.has(folderId)) return 0;
  visited.add(folderId);

  let total = 0;
  let pageToken;
  const subFolders = [];

  do {
    const { data } = await drive.files.list({
      q: `'${escapeQuery(folderId)}' in parents and trashed = false`,
      pageSize: 1000,
      pageToken,
      fields: 'nextPageToken, files(id, mimeType, size)',
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    });

    for (const item of data.files ?? []) {
      if (item.mimeType === FOLDER_MIME) {
        if (item.id) subFolders.push(item.id);
      } else if (item.size) {
        total += Number(item.size);
      }
    }
    pageToken = data.nextPageToken || undefined;
  } while (pageToken);

  if (subFolders.length > 0) {
    const subSizes = await Promise.all(
      subFolders.map((subId) => computeFolderSize(drive, subId, visited).catch(() => 0)),
    );
    for (const s of subSizes) total += s;
  }

  folderSizeCache.set(folderId, { size: total, expiresAt: Date.now() + FOLDER_SIZE_TTL_MS });
  return total;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function getMissingConfig() {
  const required = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN'];
  return required.filter((key) => !process.env[key]);
}

export function getRootFolderId() {
  return process.env.GOOGLE_DRIVE_ROOT_ID || 'root';
}

export function getDriveClient() {
  const missing = getMissingConfig();
  if (missing.length > 0) {
    throw fail(503, `Chưa cấu hình Google Drive API (${missing.join(', ')})`);
  }
  const oauth2 = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );
  oauth2.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });
  return google.drive({ version: 'v3', auth: oauth2 });
}

function formatDriveFile(file) {
  return {
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    isFolder: file.mimeType === FOLDER_MIME,
    size: file.size ? Number(file.size) : null,
    modifiedTime: file.modifiedTime ?? null,
    webViewLink: file.webViewLink ?? null,
  };
}

export function escapeQuery(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export async function ensureDriveFolder(drive, parentId, name) {
  const { data } = await drive.files.list({
    q: `'${escapeQuery(parentId)}' in parents and name = '${escapeQuery(name)}' and mimeType = '${FOLDER_MIME}' and trashed = false`,
    pageSize: 1,
    fields: 'files(id)',
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });
  if (data.files && data.files.length > 0 && data.files[0].id) {
    return data.files[0].id;
  }
  const created = await drive.files.create({
    requestBody: { name, mimeType: FOLDER_MIME, parents: [parentId] },
    fields: 'id',
    supportsAllDrives: true,
  });
  return created.data.id;
}

export async function getDriveStorageLimit() {
  if (getMissingConfig().length > 0) return null;
  const drive = getDriveClient();
  const { data } = await drive.about.get({ fields: 'storageQuota(limit)' });
  return data.storageQuota?.limit ? Number(data.storageQuota.limit) : null;
}

export const driveRouter = express.Router();

driveRouter.get(
  '/status',
  handle(async (req, res) => {
    const missing = getMissingConfig();
    if (missing.length > 0) {
      return res.json({ configured: false, missing, rootFolderId: getRootFolderId() });
    }
    const drive = getDriveClient();
    const rootFolderId = await getEffectiveRootId(drive, req.user);
    return res.json({
      configured: true,
      missing: [],
      rootFolderId,
    });
  }),
);

driveRouter.get(
  '/quota',
  handle(async (req, res) => {
    const drive = getDriveClient();
    if (req.user?.vai_tro !== 'admin') {
      const rootId = await getEffectiveRootId(drive, req.user);
      const usage = await computeFolderSize(drive, rootId).catch(() => 0);
      const row = await queryOne('SELECT han_muc_luu_tru FROM users WHERE id = $1', [req.user.id]);
      return res.json({
        limit: row?.han_muc_luu_tru != null ? Number(row.han_muc_luu_tru) : null,
        usage,
        usageInDrive: usage,
        usageInDriveTrash: 0,
        email: null,
        isUserFolder: true,
      });
    }

    const { data } = await drive.about.get({
      fields: 'storageQuota, user(displayName, emailAddress)',
    });
    const q = data.storageQuota ?? {};
    return res.json({
      limit: q.limit ? Number(q.limit) : null,
      usage: q.usage ? Number(q.usage) : 0,
      usageInDrive: q.usageInDrive ? Number(q.usageInDrive) : 0,
      usageInDriveTrash: q.usageInDriveTrash ? Number(q.usageInDriveTrash) : 0,
      email: data.user?.emailAddress ?? null,
      isUserFolder: false,
    });
  }),
);

driveRouter.get(
  '/files',
  handle(async (req, res) => {
    const drive = getDriveClient();
    const rootId = await getEffectiveRootId(drive, req.user);
    const folderId = typeof req.query.folderId === 'string' && req.query.folderId.trim()
      ? req.query.folderId.trim()
      : rootId;
    await assertAccess(drive, folderId, req.user, { allowRoot: true });
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions = ['trashed = false'];
    if (search) {
      conditions.push(`name contains '${escapeQuery(search)}'`);
    } else {
      conditions.push(`'${escapeQuery(folderId)}' in parents`);
    }

    const { data } = await drive.files.list({
      q: conditions.join(' and '),
      orderBy: 'folder,name',
      pageSize: 100,
      fields: 'files(id, name, mimeType, size, modifiedTime, webViewLink)',
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    });

    let files = (data.files ?? []).map(formatDriveFile);
    if (search && req.user?.vai_tro !== 'admin') {
      const checks = await Promise.all(
        files.map((item) => isInsideRoot(drive, item.id, rootId).catch(() => false)),
      );
      files = files.filter((_, idx) => checks[idx]);
    }

    await Promise.all(
      files.map(async (item) => {
        if (item.isFolder) {
          item.size = await computeFolderSize(drive, item.id).catch(() => null);
        }
      }),
    );

    res.json({
      folderId,
      rootFolderId: rootId,
      files,
    });
  }),
);

driveRouter.post(
  '/folder',
  handle(async (req, res) => {
    const drive = getDriveClient();
    const rootId = await getEffectiveRootId(drive, req.user);
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const parentId = typeof req.body?.parentId === 'string' && req.body.parentId.trim()
      ? req.body.parentId.trim()
      : rootId;
    if (!name) throw fail(400, 'Vui lòng nhập tên thư mục');
    await assertAccess(drive, parentId, req.user, { allowRoot: true });

    const { data } = await drive.files.create({
      requestBody: {
        name,
        mimeType: FOLDER_MIME,
        parents: [parentId],
      },
      fields: 'id, name, mimeType, size, modifiedTime, webViewLink',
      supportsAllDrives: true,
    });
    invalidateFolderSizeCache();
    res.status(201).json(formatDriveFile(data));
  }),
);

driveRouter.post(
  '/upload',
  upload.single('file'),
  handle(async (req, res) => {
    const drive = getDriveClient();
    if (!req.file) throw fail(400, 'Chưa chọn tệp để tải lên');

    const rootId = await getEffectiveRootId(drive, req.user);
    if (req.user?.vai_tro !== 'admin') {
      const row = await queryOne('SELECT han_muc_luu_tru FROM users WHERE id = $1', [req.user.id]);
      const limit = row?.han_muc_luu_tru != null ? Number(row.han_muc_luu_tru) : null;
      if (limit !== null && limit > 0) {
        const usage = await computeFolderSize(drive, rootId).catch(() => 0);
        if (usage + req.file.size > limit) {
          throw fail(400, 'Đã vượt quá hạn mức lưu trữ được cấp');
        }
      }
    }
    let targetParentId = typeof req.body?.parentId === 'string' && req.body.parentId.trim()
      ? req.body.parentId.trim()
      : rootId;
    await assertAccess(drive, targetParentId, req.user, { allowRoot: true });

    const rawRel = typeof req.body?.relativePath === 'string' ? req.body.relativePath.trim() : '';
    const relParts = rawRel ? rawRel.split('/').filter(Boolean) : [];
    const dirParts = relParts.length > 1 ? relParts.slice(0, -1) : [];
    for (const dirName of dirParts) {
      targetParentId = await ensureDriveFolder(drive, targetParentId, dirName);
    }

    const originalName = relParts.length > 0
      ? relParts[relParts.length - 1]
      : Buffer.from(req.file.originalname, 'latin1').toString('utf8');
    const bodyStream = new PassThrough();
    bodyStream.end(req.file.buffer);

    const { data } = await drive.files.create({
      requestBody: {
        name: originalName,
        parents: [targetParentId],
      },
      media: {
        mimeType: req.file.mimetype || 'application/octet-stream',
        body: bodyStream,
      },
      fields: 'id, name, mimeType, size, modifiedTime, webViewLink',
      supportsAllDrives: true,
    });
    invalidateFolderSizeCache();
    res.status(201).json(formatDriveFile(data));
  }),
);

driveRouter.get(
  '/download/:id',
  handle(async (req, res) => {
    const drive = getDriveClient();
    const fileId = req.params.id;
    await assertAccess(drive, fileId, req.user, { allowRoot: false });
    const inline = req.query.inline === '1';

    const meta = await drive.files.get({
      fileId,
      fields: 'id, name, mimeType, size',
      supportsAllDrives: true,
    });
    if (meta.data.mimeType === FOLDER_MIME) {
      throw fail(400, 'Không thể tải trực tiếp thư mục');
    }

    const fileRes = await drive.files.get(
      { fileId, alt: 'media', supportsAllDrives: true },
      { responseType: 'stream' },
    );

    const fileName = encodeURIComponent(meta.data.name || 'file');
    res.setHeader('Content-Type', meta.data.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${fileName}`,
    );
    fileRes.data.pipe(res);
  }),
);

driveRouter.patch(
  '/files/:id',
  handle(async (req, res) => {
    const drive = getDriveClient();
    await assertAccess(drive, req.params.id, req.user, { allowRoot: false });
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) throw fail(400, 'Tên mới không được để trống');

    const { data } = await drive.files.update({
      fileId: req.params.id,
      requestBody: { name },
      fields: 'id, name, mimeType, size, modifiedTime, webViewLink',
      supportsAllDrives: true,
    });
    res.json(formatDriveFile(data));
  }),
);

driveRouter.delete(
  '/files/:id',
  handle(async (req, res) => {
    const drive = getDriveClient();
    await assertAccess(drive, req.params.id, req.user, { allowRoot: false });
    await drive.files.update({
      fileId: req.params.id,
      requestBody: { trashed: true },
      supportsAllDrives: true,
    });
    invalidateFolderSizeCache();
    res.status(204).end();
  }),
);
