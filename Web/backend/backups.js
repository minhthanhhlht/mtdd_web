// Sao lưu dữ liệu PostgreSQL: xuất toàn bộ bảng thành file JSON, tự động theo lịch & đẩy lên Google Drive.
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { BACKUP_ROOT, query, queryAll, queryOne } from './db.js';
import { ensureDriveFolder, escapeQuery, getDriveClient, getRootFolderId } from './drive.js';

export const BACKUP_DIR = path.join(BACKUP_ROOT, 'backups');
const BACKUP_NAME = /^mtdd_\d{4}-\d{2}-\d{2}(?:_\d{4})?\.json$/;
const CONFIG_KEY = 'db_backup';

const BACKUP_TABLES = [
  { name: 'users', orderBy: 'id' },
  { name: 'task_statuses', orderBy: 'id' },
  { name: 'checklist_templates', orderBy: 'id' },
  { name: 'data_items', orderBy: 'id' },
  { name: 'tasks', orderBy: 'id' },
  { name: 'checklist_items', orderBy: 'id' },
  { name: 'issues', orderBy: 'id' },
  { name: 'progress_log', orderBy: 'id' },
  { name: 'task_history', orderBy: 'id' },
  { name: 'cham_cong', orderBy: 'id' },
  { name: 'ngay_nghi', orderBy: 'id' },
  { name: 'api_keys', orderBy: 'id' },
  { name: 'ip_partitions', orderBy: 'id' },
  { name: 'ip_records', orderBy: 'id' },
  { name: 'wifi_settings', orderBy: 'key' },
  { name: 'wifi_ipam', orderBy: 'sort_order, id' },
  { name: 'app_settings', orderBy: 'key' },
];

const DEFAULT_CONFIG = {
  enabled: false,
  schedule_type: 'daily', // 'daily' | 'interval_hours' | 'weekly'
  time_of_day: '02:00',
  interval_hours: 24,
  day_of_week: 0, // 0 = Chủ nhật .. 6 = Thứ bảy
  upload_drive: true,
  drive_folder_name: '_MTDD_DB_Backups',
  retention_count: 30,
  last_run_at: null,
  last_status: null,
  last_message: '',
  last_file: '',
};

function notFound(message) {
  const error = new Error(message);
  error.notFound = true;
  return error;
}

function bad(message) {
  const error = new Error(message);
  error.invalid = true;
  return error;
}

function vnNowParts() {
  const vn = new Date(Date.now() + 7 * 3600000);
  const pad2 = (n) => String(n).padStart(2, '0');
  const dateStr = `${vn.getUTCFullYear()}-${pad2(vn.getUTCMonth() + 1)}-${pad2(vn.getUTCDate())}`;
  const timeStr = `${pad2(vn.getUTCHours())}:${pad2(vn.getUTCMinutes())}`;
  const stamp = `${dateStr}_${pad2(vn.getUTCHours())}${pad2(vn.getUTCMinutes())}`;
  return {
    dateStr,
    timeStr,
    stamp,
    dayOfWeek: vn.getUTCDay(),
    fullText: `${dateStr} ${timeStr}:${pad2(vn.getUTCSeconds())}`,
  };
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

export async function getBackupConfig() {
  const row = await queryOne('SELECT value FROM app_settings WHERE key = $1', [CONFIG_KEY]);
  return { ...DEFAULT_CONFIG, ...(row?.value || {}) };
}

export async function saveBackupConfig(patch) {
  const current = await getBackupConfig();
  const next = { ...current };

  if (patch.enabled !== undefined) next.enabled = Boolean(patch.enabled);
  if (patch.schedule_type !== undefined) {
    if (!['daily', 'interval_hours', 'weekly'].includes(patch.schedule_type)) {
      throw bad('schedule_type phải là daily, interval_hours hoặc weekly');
    }
    next.schedule_type = patch.schedule_type;
  }
  if (patch.time_of_day !== undefined) {
    if (!/^\d{2}:\d{2}$/.test(String(patch.time_of_day))) {
      throw bad('time_of_day phải có dạng HH:mm (VD: 02:00)');
    }
    const [hh, mm] = String(patch.time_of_day).split(':').map(Number);
    if (hh > 23 || mm > 59) throw bad('Giờ chạy không hợp lệ');
    next.time_of_day = String(patch.time_of_day);
  }
  if (patch.interval_hours !== undefined) {
    const hrs = Number(patch.interval_hours);
    if (!Number.isFinite(hrs) || hrs < 1 || hrs > 720) {
      throw bad('interval_hours phải từ 1 đến 720 giờ');
    }
    next.interval_hours = Math.round(hrs);
  }
  if (patch.day_of_week !== undefined) {
    const dow = Number(patch.day_of_week);
    if (!Number.isInteger(dow) || dow < 0 || dow > 6) {
      throw bad('day_of_week phải từ 0 (Chủ nhật) đến 6 (Thứ bảy)');
    }
    next.day_of_week = dow;
  }
  if (patch.upload_drive !== undefined) next.upload_drive = Boolean(patch.upload_drive);
  if (patch.drive_folder_name !== undefined) {
    const folder = String(patch.drive_folder_name).trim();
    if (!folder) throw bad('Tên thư mục Google Drive không được để trống');
    next.drive_folder_name = folder;
  }
  if (patch.retention_count !== undefined) {
    const ret = Number(patch.retention_count);
    if (!Number.isInteger(ret) || ret < 1 || ret > 365) {
      throw bad('Số bản giữ lại phải từ 1 đến 365');
    }
    next.retention_count = ret;
  }
  if (patch.last_run_at !== undefined) next.last_run_at = patch.last_run_at;
  if (patch.last_status !== undefined) next.last_status = patch.last_status;
  if (patch.last_message !== undefined) next.last_message = patch.last_message;
  if (patch.last_file !== undefined) next.last_file = patch.last_file;

  await query(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ($1, $2::jsonb, to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS'))
     ON CONFLICT (key) DO UPDATE SET
       value = EXCLUDED.value,
       updated_at = EXCLUDED.updated_at`,
    [CONFIG_KEY, JSON.stringify(next)],
  );
  return next;
}

export async function createBackup() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const { stamp } = vnNowParts();
  const name = `mtdd_${stamp}.json`;

  const snapshot = { exportedAt: new Date().toISOString(), tables: {} };
  for (const { name: table, orderBy } of BACKUP_TABLES) {
    snapshot.tables[table] = await queryAll(`SELECT * FROM ${table} ORDER BY ${orderBy}`);
  }
  fs.writeFileSync(path.join(BACKUP_DIR, name), JSON.stringify(snapshot, null, 2), 'utf8');

  const { _mtime, ...info } = describe(name);
  return info;
}

function pruneLocalBackups(retentionCount) {
  const all = listBackups();
  if (all.length <= retentionCount) return 0;
  let removed = 0;
  for (const item of all.slice(retentionCount)) {
    try {
      fs.unlinkSync(path.join(BACKUP_DIR, item.ten));
      removed += 1;
    } catch { /* ignore */ }
  }
  return removed;
}

async function uploadBackupToDrive(fileName, folderName, retentionCount) {
  const drive = getDriveClient();
  const rootId = getRootFolderId();
  const folderId = await ensureDriveFolder(drive, rootId, folderName || '_MTDD_DB_Backups');
  const fullPath = path.join(BACKUP_DIR, fileName);

  const created = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [folderId],
    },
    media: {
      mimeType: 'application/json',
      body: Readable.from(fs.createReadStream(fullPath)),
    },
    fields: 'id, name',
    supportsAllDrives: true,
  });

  // Dọn các bản backup cũ trên Google Drive vượt quá retentionCount
  const listRes = await drive.files.list({
    q: `'${escapeQuery(folderId)}' in parents and trashed = false`,
    orderBy: 'createdTime desc',
    pageSize: 200,
    fields: 'files(id, name)',
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });
  const driveFiles = (listRes.data.files ?? []).filter((f) => BACKUP_NAME.test(f.name || ''));
  for (const oldFile of driveFiles.slice(retentionCount)) {
    if (oldFile.id) {
      await drive.files.delete({ fileId: oldFile.id, supportsAllDrives: true }).catch(() => {});
    }
  }
  return created.data;
}

let runningJob = false;

export async function runBackupJob({ forceUploadDrive } = {}) {
  if (runningJob) {
    throw bad('Đang có tiến trình backup chạy, vui lòng đợi vài giây');
  }
  runningJob = true;
  const cfg = await getBackupConfig();
  const useDrive = forceUploadDrive !== undefined ? forceUploadDrive : cfg.upload_drive;
  const { fullText } = vnNowParts();

  try {
    const info = await createBackup();
    pruneLocalBackups(cfg.retention_count || 30);

    let msg = `Đã sao lưu local (${(info.kich_thuoc / 1024).toFixed(1)} KB)`;
    if (useDrive) {
      try {
        await uploadBackupToDrive(info.ten, cfg.drive_folder_name, cfg.retention_count || 30);
        msg += ` + Google Drive (${cfg.drive_folder_name})`;
      } catch (driveErr) {
        const updated = await saveBackupConfig({
          last_run_at: fullText,
          last_status: 'error',
          last_message: `Local OK nhưng lỗi tải lên Drive: ${driveErr.message}`,
          last_file: info.ten,
        });
        return { backup: info, config: updated, warning: driveErr.message };
      }
    }

    const updated = await saveBackupConfig({
      last_run_at: fullText,
      last_status: 'success',
      last_message: msg,
      last_file: info.ten,
    });
    return { backup: info, config: updated };
  } catch (err) {
    await saveBackupConfig({
      last_run_at: fullText,
      last_status: 'error',
      last_message: err.message,
    }).catch(() => {});
    throw err;
  } finally {
    runningJob = false;
  }
}

let schedulerTimer = null;

export function startBackupScheduler() {
  if (schedulerTimer) return;
  schedulerTimer = setInterval(async () => {
    try {
      const cfg = await getBackupConfig();
      if (!cfg.enabled || runningJob) return;
      const now = vnNowParts();
      const lastDate = typeof cfg.last_run_at === 'string' ? cfg.last_run_at.slice(0, 10) : '';

      let shouldRun = false;
      if (cfg.schedule_type === 'daily') {
        shouldRun = now.timeStr === cfg.time_of_day && lastDate !== now.dateStr;
      } else if (cfg.schedule_type === 'weekly') {
        shouldRun =
          now.dayOfWeek === Number(cfg.day_of_week) &&
          now.timeStr === cfg.time_of_day &&
          lastDate !== now.dateStr;
      } else if (cfg.schedule_type === 'interval_hours') {
        if (!cfg.last_run_at) {
          shouldRun = true;
        } else {
          const lastMs = Date.parse(cfg.last_run_at.replace(' ', 'T') + '+07:00');
          const diffHrs = Number.isFinite(lastMs) ? (Date.now() - lastMs) / 3600000 : Infinity;
          shouldRun = diffHrs >= (cfg.interval_hours || 24);
        }
      }

      if (shouldRun) {
        console.log(`[backup-scheduler] Bắt đầu backup tự động (${cfg.schedule_type})...`);
        await runBackupJob();
      }
    } catch (err) {
      console.error('[backup-scheduler] Lỗi kiểm tra lịch backup:', err.message);
    }
  }, 60 * 1000);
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
