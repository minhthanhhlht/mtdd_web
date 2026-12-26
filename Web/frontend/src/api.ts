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
