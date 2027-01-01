export interface UserSettings {
  theme?: 'light' | 'dark' | 'system';
  storageViewMode?: 'table' | 'compact' | 'grid';
  pageSize?: number;
  sidebarCollapsed?: boolean;
  otLuongThucTra?: number;
  hasSalaryPin?: boolean;
}

export interface AuthUser {
  ten_dang_nhap: string;
  vai_tro: 'admin' | 'user';
  bat_buoc_doi_mat_khau: boolean;
  ho_ten: string;
  email: string;
  so_dien_thoai: string;
  chuc_vu: string;
  gioi_thieu: string;
  anh_dai_dien: string;
  settings?: UserSettings;
}

export interface ProfilePayload {
  ho_ten: string;
  email: string;
  so_dien_thoai: string;
  chuc_vu: string;
  gioi_thieu: string;
  anh_dai_dien: string;
}

export interface MeResponse {
  user: AuthUser | null;
  needs_setup: boolean;
  can_setup: boolean;
}

export interface UserItem {
  id: number;
  ten_dang_nhap: string;
  vai_tro: 'admin' | 'user';
  bat_buoc_doi_mat_khau: number;
  han_muc_luu_tru: number | null;
  tao_luc: string;
  so_phien?: number;
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Không kết nối được server');
  }
  if (response.status === 204) return null as T;
  const data = (await response.json().catch(() => null)) as { error?: string } | null;
  if (response.status === 401 && !url.startsWith('/api/auth/')) {
    window.dispatchEvent(new Event('auth-expired'));
  }
  if (response.status === 403 && data?.error?.startsWith('Bạn cần đổi mật khẩu')) {
    window.dispatchEvent(new Event('password-required'));
  }
  if (!response.ok) throw new Error(data?.error || 'Có lỗi xảy ra');
  return data as T;
}

// ----- Xác thực -----
export const getMe = () => request<MeResponse>('GET', '/api/auth/me');
export const setupAccount = (body: { ten_dang_nhap: string; mat_khau: string; ghi_nho?: boolean }) =>
  request<{ user: AuthUser }>('POST', '/api/auth/setup', body);
export const login = (body: { ten_dang_nhap: string; mat_khau: string; ghi_nho?: boolean }) =>
  request<{ user: AuthUser }>('POST', '/api/auth/login', body);
export const logout = () => request<{ ok: boolean }>('POST', '/api/auth/logout');
export const changePassword = (body: { mat_khau_cu: string; mat_khau_moi: string }) =>
  request<{ ok: boolean }>('POST', '/api/auth/password', body);
export const updateProfile = (body: ProfilePayload) =>
  request<{ user: AuthUser }>('PUT', '/api/auth/profile', body);

// ----- Quản lý tài khoản -----
export interface StorageSummary {
  totalLimit: number | null;
  allocatedTotal: number;
  remaining: number | null;
}

export const listUsers = () =>
  request<{ items: UserItem[]; storageSummary?: StorageSummary }>('GET', '/api/users');
export const createUser = (body: {
  ten_dang_nhap: string;
  mat_khau: string;
  vai_tro: 'admin' | 'user';
  han_muc_luu_tru?: number | null;
}) => request<UserItem>('POST', '/api/users', body);
export const updateUser = (
  id: number,
  body: { vai_tro?: 'admin' | 'user'; mat_khau?: string; han_muc_luu_tru?: number | null },
) => request<UserItem>('PUT', `/api/users/${id}`, body);
export const deleteUser = (id: number) => request<null>('DELETE', `/api/users/${id}`);
export const resetUserSalaryPin = (id: number) =>
  request<{ ok: boolean }>('POST', `/api/users/${id}/reset-salary-pin`);

// ----- Lưu trữ Google Drive (NAS) -----
export interface DriveStatus {
  configured: boolean;
  missing: string[];
  rootFolderId: string;
}

export interface DriveQuota {
  limit: number | null;
  usage: number;
  usageInDrive: number;
  usageInDriveTrash: number;
  email: string | null;
  isUserFolder?: boolean;
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  isFolder: boolean;
  size: number | null;
  modifiedTime: string | null;
  webViewLink: string | null;
}

export interface DriveListResponse {
  folderId: string;
  rootFolderId: string;
  files: DriveFile[];
}

export const getDriveStatus = () => request<DriveStatus>('GET', '/api/drive/status');
export const getDriveQuota = () => request<DriveQuota>('GET', '/api/drive/quota');

export const listDriveFiles = (params: { folderId?: string; q?: string } = {}) => {
  const sp = new URLSearchParams();
  if (params.folderId) sp.set('folderId', params.folderId);
  if (params.q) sp.set('q', params.q);
  const query = sp.toString();
  return request<DriveListResponse>('GET', `/api/drive/files${query ? `?${query}` : ''}`);
};

export const createDriveFolder = (body: { name: string; parentId?: string }) =>
  request<DriveFile>('POST', '/api/drive/folder', body);

export function uploadDriveFile(
  file: File,
  parentId?: string,
  relativePath?: string,
  onProgress?: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<DriveFile> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Đã hủy tải lên', 'AbortError'));
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    if (parentId) formData.append('parentId', parentId);
    if (relativePath) formData.append('relativePath', relativePath);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/drive/upload');

    const cleanup = () => {
      if (signal) signal.removeEventListener('abort', handleAbort);
    };

    const handleAbort = () => {
      xhr.abort();
    };

    if (signal) {
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(event.loaded, event.total);
      }
    };

    xhr.onload = () => {
      cleanup();
      let data: { error?: string } | DriveFile | null = null;
      try {
        data = JSON.parse(xhr.responseText) as { error?: string } | DriveFile;
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && data) {
        resolve(data as DriveFile);
      } else {
        reject(new Error((data as { error?: string } | null)?.error || 'Tải lên thất bại'));
      }
    };

    xhr.onerror = () => {
      cleanup();
      reject(new Error('Không kết nối được server'));
    };

    xhr.onabort = () => {
      cleanup();
      reject(new DOMException('Đã hủy tải lên', 'AbortError'));
    };

    xhr.send(formData);
  });
}

export const renameDriveFile = (id: string, name: string) =>
  request<DriveFile>('PATCH', `/api/drive/files/${encodeURIComponent(id)}`, { name });

export const deleteDriveFile = (id: string) =>
  request<null>('DELETE', `/api/drive/files/${encodeURIComponent(id)}`);

export const driveDownloadUrl = (id: string, inline = false) =>
  `/api/drive/download/${encodeURIComponent(id)}${inline ? '?inline=1' : ''}`;


// ===== Phân hệ Quản lý Task & Chấm công =====

export interface TaskQueryParams {
  status?: string;
  q?: string;
  page?: number;
  limit?: number;
  archived?: boolean;
  notUpdated?: boolean;
  sort?: string;
  dir?: 'asc' | 'desc';
}

export interface TaskItem {
  id: number;
  ma_task: string;
  ten: string;
  ngay_nhan: string;
  deadline: string | null;
  nguoi_giao: string;
  tien_do: number;
  trang_thai: string;
  ghi_chu: string;
  ghi_chu_rich?: boolean;
  link_test_case: string;
  dev_hoan_thanh_thuc_te: string | null;
  dev_cross_check: string;
  tao_luc: string;
  cap_nhat_luc: string;
  nguoi_tao_id: number | null;
  chu_so_huu?: string | null;
  checklist_da_xong: number;
  checklist_tong: number;
  ngay_cap_nhat_cuoi: string | null;
  gio_cap_nhat_cuoi: string | null;
  xoa_luc?: string | null;
  nguoi_xoa?: string | null;
}

export interface ChecklistItem {
  id: number;
  task_id: number;
  ten_muc: string;
  da_xong: number;
  xong_luc: string | null;
}

export interface IssueItem {
  id: number;
  task_id: number;
  loai: 'QnA' | 'Process';
  ngay_gio: string;
  ly_do: string;
  nguoi_lien_quan: string;
  trang_thai: 'Mở' | 'Đã xử lý';
}

export interface ProgressLogItem {
  id: number;
  task_id: number;
  ngay: string;
  tien_do: number;
  trang_thai: string;
  ghi_chu: string;
  cap_nhat_luc: string | null;
}

export interface TaskDetailData extends TaskItem {
  checklist_items: ChecklistItem[];
  issues: IssueItem[];
  progress_log: ProgressLogItem[];
}

export interface TaskHistoryItem {
  id: number;
  thoi_gian: string;
  loai: 'task' | 'tien_do' | 'checklist' | 'van_de';
  truong: string | null;
  gia_tri_cu: string | null;
  gia_tri_moi: string | null;
  mo_ta: string;
  nguoi_thay_doi: string | null;
}

export interface TaskStatusItem {
  id: number;
  ten: string;
  mau: string;
  la_hoan_thanh: number;
  yeu_cau_hoan_tat: number;
  thu_tu: number;
  so_task: number;
}

export interface ChecklistTemplateItem {
  id: number;
  ten_muc: string;
  thu_tu: number;
}

export interface DataGroupItem {
  id: number;
  nhom: string;
  ten: string;
  thu_tu: number;
  so_task?: number;
}

export interface DataGroup {
  key: string;
  label: string;
  items: DataGroupItem[];
}

export interface BackupItem {
  ten: string;
  kich_thuoc: number;
  tao_luc: string;
}

export interface AttendanceRecord {
  id: number;
  loai: 'vao' | 'ra';
  thoi_gian: string;
  nguon: 'web' | 'api';
  ghi_chu: string;
  tao_luc: string;
}

export interface AttendanceSummaryDay {
  ngay: string;
  tong_phut: number;
  thieu_phut: number;
  du_phut: number;
  du_gio: boolean;
  dang_o_cong_ty: boolean;
  nghi: 'ca_ngay' | 'sang' | 'chieu' | null;
  nghi_da_log?: boolean;
  yeu_cau_phut: number;
  so_lan_vao: number;
  vao_dau: string | null;
  ra_cuoi: string | null;
  ra_tu_dong: string | null;
  ra_som_nhat?: string;
  co_the_ra_ngay?: boolean;
  sai_khung: boolean;
  chua_den_han: boolean;
  canh_bao: string[];
  luot: Array<{ id?: number; loai: 'vao' | 'ra'; thoi_gian: string; lap?: boolean }>;
}

export interface LeaveDayItem {
  id: number;
  ngay: string;
  loai: 'ca_ngay' | 'sang' | 'chieu';
}

export interface OtKrLogItem {
  id: number;
  ngay: string;
  loai: 'ot' | 'nghi_kr' | 'nghi_phep';
  da_log: boolean;
  gio_ot: number;
  he_so: number;
  ghi_chu: string;
  tao_luc?: string;
}

export interface ApiKeyItem {
  id: number;
  ten: string;
  tien_to: string;
  tao_luc: string;
  dung_lan_cuoi: string | null;
  het_han?: string | null;
  chu_so_huu?: string;
  ten_dang_nhap?: string;
  khoa?: string | null;
}

export function buildTaskQuery({ status, q, page, limit, archived, notUpdated, sort, dir }: TaskQueryParams = {}) {
  const params = new URLSearchParams();
  if (status) params.set('trang_thai', status);
  if (q) params.set('q', q);
  if (page) params.set('page', String(page));
  if (limit) params.set('limit', String(limit));
  if (archived) params.set('archived', '1');
  if (notUpdated) params.set('chua_cap_nhat', '1');
  if (sort) {
    params.set('sort', sort);
    params.set('dir', dir === 'desc' ? 'desc' : 'asc');
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

export const EXPORT_URL = '/api/export';

export const listTasks = (params?: TaskQueryParams) =>
  request<{ items: TaskItem[]; total: number }>('GET', `/api/tasks${buildTaskQuery(params)}`);

export const listChecklists = (params?: TaskQueryParams) =>
  request<{ items: Array<TaskItem & { checklist_items: ChecklistItem[] }>; total: number }>(
    'GET',
    `/api/checklists${buildTaskQuery(params)}`,
  );

export const createTask = (body: Record<string, unknown>) => request<TaskItem>('POST', '/api/tasks', body);
export const getTask = (id: number | string) => request<TaskDetailData>('GET', `/api/tasks/${id}`);
export const updateTask = (id: number | string, body: Record<string, unknown>) =>
  request<TaskItem>('PUT', `/api/tasks/${id}`, body);
export const deleteTask = (id: number | string) => request<null>('DELETE', `/api/tasks/${id}`);
export const deleteTasks = (ids: number[]) => request<{ deleted: number }>('POST', '/api/tasks/delete', { ids });
export const getTaskHistory = (id: number | string, { page = 1, limit = 50 } = {}) =>
  request<{ items: TaskHistoryItem[]; total: number }>('GET', `/api/tasks/${id}/history?page=${page}&limit=${limit}`);
export const listDeletedTasks = (params?: TaskQueryParams) =>
  request<{ items: TaskItem[]; total: number }>('GET', `/api/deleted-tasks${buildTaskQuery(params)}`);
export const restoreDeletedTask = (id: number) => request<TaskItem>('POST', `/api/deleted-tasks/${id}/restore`);
export const purgeDeletedTask = (id: number) => request<null>('DELETE', `/api/deleted-tasks/${id}`);
export const transferTask = (id: number | string, userId: number) =>
  request<TaskItem>('PUT', `/api/tasks/${id}/owner`, { user_id: userId });
export const saveEod = (items: Array<{ task_id: number; tien_do: number; trang_thai: string; ghi_chu?: string }>) =>
  request<{ saved: number }>('POST', '/api/eod', { items });

export const setChecklistItem = (id: number, done: boolean) =>
  request<ChecklistItem>('PUT', `/api/checklist/${id}`, { da_xong: done });
export const setAllChecklist = (taskId: number, done: boolean) =>
  request<{ items: ChecklistItem[] }>('PUT', `/api/tasks/${taskId}/checklist`, { da_xong: done });
export const addIssue = (taskId: number, body: { loai: 'QnA' | 'Process'; ly_do: string; nguoi_lien_quan?: string }) =>
  request<IssueItem>('POST', `/api/tasks/${taskId}/issues`, body);
export const updateIssue = (id: number, body: Partial<{ loai: 'QnA' | 'Process'; ly_do: string; nguoi_lien_quan: string; trang_thai: 'Mở' | 'Đã xử lý' }>) =>
  request<IssueItem>('PUT', `/api/issues/${id}`, body);
export const deleteIssue = (id: number) => request<null>('DELETE', `/api/issues/${id}`);

export const getTemplates = () => request<{ items: ChecklistTemplateItem[] }>('GET', '/api/checklist-templates');
export const saveTemplates = (items: Array<{ ten_muc: string }>) =>
  request<{ items: ChecklistTemplateItem[] }>('PUT', '/api/checklist-templates', { items });
export const applyTemplates = (body: { all?: boolean; task_ids?: number[] }) =>
  request<{ tasks: number; tasks_thay_doi: number; muc_them: number; muc_xoa: number; tasks_bo_qua: number }>(
    'POST',
    '/api/checklist-templates/apply',
    body,
  );

export const listStatuses = () => request<{ items: TaskStatusItem[] }>('GET', '/api/statuses');
export const createStatus = (body: { ten: string; mau: string; la_hoan_thanh: boolean; yeu_cau_hoan_tat: boolean }) =>
  request<TaskStatusItem>('POST', '/api/statuses', body);
export const updateStatus = (
  id: number,
  body: Partial<{ ten: string; mau: string; la_hoan_thanh: boolean; yeu_cau_hoan_tat: boolean }>,
) => request<TaskStatusItem>('PUT', `/api/statuses/${id}`, body);
export const moveStatus = (id: number, direction: -1 | 1) =>
  request<{ items: TaskStatusItem[] }>('PUT', `/api/statuses/${id}/move`, { huong: direction });
export const deleteStatus = (id: number) => request<null>('DELETE', `/api/statuses/${id}`);

export const listDataGroups = () => request<{ groups: DataGroup[] }>('GET', '/api/data-groups');
export const createDataItem = (body: { nhom: string; ten: string }) =>
  request<DataGroupItem>('POST', '/api/data-items', body);
export const createDataItemsBulk = (body: { nhom: string; ten_list: string[] }) =>
  request<{ added: number; skipped: number }>('POST', '/api/data-items/bulk', body);
export const updateDataItem = (id: number, body: { ten: string }) =>
  request<DataGroupItem>('PUT', `/api/data-items/${id}`, body);
export const moveDataItem = (id: number, direction: -1 | 1) =>
  request<{ groups: DataGroup[] }>('PUT', `/api/data-items/${id}/move`, { huong: direction });
export const deleteDataItem = (id: number) => request<null>('DELETE', `/api/data-items/${id}`);

export interface BackupConfig {
  enabled: boolean;
  schedule_type: 'daily' | 'interval_hours' | 'weekly';
  time_of_day: string;
  interval_hours: number;
  day_of_week: number;
  upload_drive: boolean;
  drive_folder_name: string;
  retention_count: number;
  last_run_at: string | null;
  last_status: 'success' | 'error' | null;
  last_message: string;
  last_file: string;
}

export const updateUserSettings = (patch: Partial<UserSettings>) =>
  request<{ settings: UserSettings }>('PUT', '/api/auth/settings', patch);
export const setSalaryPin = (body: { pin: string; currentPin?: string }) =>
  request<{ settings: UserSettings; otLuongThucTra: number }>('POST', '/api/auth/salary-pin', body);
export const verifySalaryPin = (pin: string) =>
  request<{ ok: boolean; otLuongThucTra: number }>('POST', '/api/auth/salary-pin/verify', { pin });
export const lockSalaryPin = () => request<{ ok: boolean }>('POST', '/api/auth/salary-pin/lock');

export interface TelegramLinkInfo {
  chatId: string;
  username: string;
  firstName: string;
  linkedAt: string;
  enabled: boolean;
  notifyTime: string;
  skipWeekends: boolean;
  skipLeave: boolean;
  lastSentDate: string | null;
}

export interface TelegramStatus {
  botConfigured: boolean;
  botUsername: string;
  linked: boolean;
  telegram: TelegramLinkInfo | null;
}

export interface TelegramAdminConfig {
  configured: boolean;
  botUsername: string;
  maskedToken: string;
  enabled: boolean;
}

export const getTelegramStatus = () => request<TelegramStatus>('GET', '/api/telegram/status');
export const startTelegramLink = () =>
  request<{ url: string; botUsername: string; expiresInSeconds: number }>('POST', '/api/telegram/link/start');
export const updateTelegramSettings = (body: {
  enabled?: boolean;
  notifyTime?: string;
  skipWeekends?: boolean;
  skipLeave?: boolean;
}) => request<{ telegram: TelegramLinkInfo }>('PUT', '/api/telegram/settings', body);
export const unlinkTelegram = () => request<{ ok: boolean }>('POST', '/api/telegram/unlink');
export const testTelegramNotification = () => request<{ ok: boolean }>('POST', '/api/telegram/test');
export const getTelegramAdminConfig = () => request<TelegramAdminConfig>('GET', '/api/telegram/admin/config');
export const saveTelegramAdminConfig = (body: { botToken?: string; enabled?: boolean }) =>
  request<TelegramAdminConfig>('PUT', '/api/telegram/admin/config', body);

export const listBackups = () => request<{ items: BackupItem[] }>('GET', '/api/backups');
export const createBackup = () => request<BackupItem>('POST', '/api/backups');
export const getBackupConfig = () => request<{ config: BackupConfig }>('GET', '/api/backups/config');
export const updateBackupConfig = (patch: Partial<BackupConfig>) =>
  request<{ config: BackupConfig }>('PUT', '/api/backups/config', patch);
export const runBackupNow = (upload_drive?: boolean) =>
  request<{ backup: BackupItem; config: BackupConfig; warning?: string }>('POST', '/api/backups/run-now', {
    upload_drive,
  });
export const deleteBackup = (name: string) => request<null>('DELETE', `/api/backups/${encodeURIComponent(name)}`);
export const backupDownloadUrl = (name: string) => `/api/backups/${encodeURIComponent(name)}`;

export const getAttendanceStatus = () =>
  request<{ dang_o_cong_ty: boolean; lan_cuoi: AttendanceRecord | null }>('GET', '/api/attendance/status');
export const listAttendance = ({ from, to, page = 1, limit = 10 }: { from?: string; to?: string; page?: number; limit?: number } = {}) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return request<{ items: AttendanceRecord[]; total: number }>('GET', `/api/attendance?${params}`);
};
export const getAttendanceSummary = ({ from, to }: { from?: string; to?: string } = {}) =>
  request<{ items: AttendanceSummaryDay[] }>('GET', `/api/attendance/summary${from && to ? `?from=${from}&to=${to}` : ''}`);
export const addAttendance = (body: { loai?: string; thoi_gian?: string; ghi_chu?: string }) =>
  request<AttendanceRecord>('POST', '/api/attendance', body);
export const deleteAttendance = (id: number) => request<null>('DELETE', `/api/attendance/${id}`);
export const deleteAttendanceMany = (ids: number[]) => request<{ deleted: number }>('POST', '/api/attendance/delete', { ids });
export const listLeaveDays = () => request<{ items: LeaveDayItem[] }>('GET', '/api/attendance/leave');
export const saveLeaveDay = (body: { ngay: string; loai: 'ca_ngay' | 'sang' | 'chieu' }) =>
  request<LeaveDayItem>('POST', '/api/attendance/leave', body);
export const deleteLeaveDay = (id: number) => request<null>('DELETE', `/api/attendance/leave/${id}`);
export const listOtKrLogs = ({ from, to }: { from?: string; to?: string } = {}) =>
  request<{ items: OtKrLogItem[] }>('GET', `/api/attendance/ot-kr${from && to ? `?from=${from}&to=${to}` : ''}`);
export const saveOtKrLog = (body: {
  id?: number;
  ngay: string;
  loai: 'ot' | 'nghi_kr' | 'nghi_phep';
  da_log: boolean;
  gio_ot?: number;
  he_so?: number;
  ghi_chu?: string;
}) => request<OtKrLogItem>('POST', '/api/attendance/ot-kr', body);
export const deleteOtKrLog = (id: number) => request<null>('DELETE', `/api/attendance/ot-kr/${id}`);

export const listApiKeys = () => request<{ items: ApiKeyItem[] }>('GET', '/api/api-keys');
export const listAllApiKeys = () => request<{ items: ApiKeyItem[] }>('GET', '/api/api-keys/all');
export const createApiKey = (ten: string, options: { han_su_dung?: number; het_han?: string } = {}) =>
  request<ApiKeyItem & { khoa: string }>('POST', '/api/api-keys', { ten, ...options });
export const deleteApiKey = (id: number) => request<null>('DELETE', `/api/api-keys/${id}`);
