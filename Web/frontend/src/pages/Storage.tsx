import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { pixel, proportional } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import {
  ChevronRight,
  Download,
  File as FileIcon,
  Folder,
  FolderPlus,
  FolderUp,
  HardDrive,
  LayoutGrid,
  List,
  RefreshCw,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import {
  createDriveFolder,
  deleteDriveFile,
  driveDownloadUrl,
  getDriveQuota,
  getDriveStatus,
  listDriveFiles,
  renameDriveFile,
  uploadDriveFile,
  type DriveFile,
  type DriveQuota,
  type DriveStatus,
} from '../api';
import DataTable from '../components/DataTable';
import { useDialog } from '../components/DialogContext';
import RowMenu from '../components/RowMenu';
import { ErrorBox, Loading } from '../components/StateMessage';
import { useToast } from '../components/Toast';
import { readDroppedItems, type DroppedUploadItem } from '../utils/drop-files';

type DriveRow = DriveFile & Record<string, unknown>;
type ViewMode = 'table' | 'compact' | 'grid';

const VIEW_STORAGE_KEY = 'storageViewMode';
const VIEW_MODES: Array<{ id: ViewMode; label: string; icon: typeof Table2 }> = [
  { id: 'table', label: 'Dạng bảng', icon: Table2 },
  { id: 'compact', label: 'Danh sách gọn', icon: List },
  { id: 'grid', label: 'Dạng lưới', icon: LayoutGrid },
];

function readViewMode(): ViewMode {
  try {
    const saved = localStorage.getItem(VIEW_STORAGE_KEY) as ViewMode | null;
    return saved === 'table' || saved === 'compact' || saved === 'grid' ? saved : 'table';
  } catch {
    return 'table';
  }
}

interface BreadcrumbNode {
  id: string;
  name: string;
}

interface UploadProgressState {
  currentIndex: number;
  totalCount: number;
  currentName: string;
  loadedBytes: number;
  totalBytes: number;
}

function formatBytes(bytes: number | null): string {
  if (bytes === null || bytes === undefined) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(1)} ${units[idx]}`;
}

function formatDate(value: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function simplifyType(file: DriveFile): string {
  if (file.isFolder) return 'Thư mục';
  if (file.mimeType.startsWith('image/')) return 'Hình ảnh';
  if (file.mimeType === 'application/pdf') return 'PDF';
  if (file.mimeType.startsWith('video/')) return 'Video';
  if (file.mimeType.startsWith('audio/')) return 'Âm thanh';
  if (file.mimeType.includes('spreadsheet') || file.mimeType.includes('excel')) return 'Bảng tính';
  if (file.mimeType.includes('document') || file.mimeType.includes('word')) return 'Tài liệu';
  return 'Tệp';
}

export default function Storage() {
  const toast = useToast();
  const dialog = useDialog();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const uploadAbortRef = useRef<AbortController | null>(null);

  const [status, setStatus] = useState<DriveStatus | null>(null);
  const [quota, setQuota] = useState<DriveQuota | null>(null);
  const [files, setFiles] = useState<DriveRow[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbNode[]>([{ id: 'root', name: 'Kho lưu trữ' }]);
  const [search, setSearch] = useState('');
  const [viewMode, setViewModeState] = useState<ViewMode>(readViewMode);
  const [loading, setLoading] = useState(true);

  const setViewMode = (next: ViewMode) => {
    setViewModeState(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      /* ignore storage errors */
    }
  };
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);
  const [error, setError] = useState('');

  const currentFolder = breadcrumbs[breadcrumbs.length - 1];

  const loadFiles = useCallback(async (folderId: string, query: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await listDriveFiles({ folderId, q: query || undefined });
      setFiles(data.files as DriveRow[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách tệp');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshQuota = useCallback(() => {
    getDriveQuota()
      .then(setQuota)
      .catch(() => {});
  }, []);

  const init = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const s = await getDriveStatus();
      setStatus(s);
      const rootNode = { id: s.rootFolderId || 'root', name: 'Kho lưu trữ' };
      setBreadcrumbs([rootNode]);
      if (s.configured) {
        await Promise.all([loadFiles(rootNode.id, ''), getDriveQuota().then(setQuota).catch(() => {})]);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không kiểm tra được trạng thái Google Drive');
      setLoading(false);
    }
  }, [loadFiles]);

  useEffect(() => {
    init();
  }, [init]);

  const openFolder = (folder: DriveRow) => {
    if (!folder.isFolder) return;
    setSearch('');
    const next = [...breadcrumbs, { id: folder.id, name: folder.name }];
    setBreadcrumbs(next);
    loadFiles(folder.id, '');
  };

  const jumpToBreadcrumb = (index: number) => {
    setSearch('');
    const next = breadcrumbs.slice(0, index + 1);
    setBreadcrumbs(next);
    loadFiles(next[next.length - 1].id, '');
  };

  const handleCreateFolder = async () => {
    const name = await dialog.prompt({
      title: 'Tạo thư mục mới',
      inputLabel: 'Tên thư mục',
      placeholder: 'Ví dụ: Tài liệu dự án',
      confirmLabel: 'Tạo',
      validate: (v) => (!v.trim() ? 'Vui lòng nhập tên thư mục' : ''),
    });
    if (!name) return;
    try {
      await createDriveFolder({ name: name.trim(), parentId: currentFolder.id });
      toast.success('Đã tạo thư mục');
      loadFiles(currentFolder.id, search);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Tạo thư mục thất bại');
    }
  };

  const uploadItemsRef = useRef<(items: DroppedUploadItem[]) => Promise<void>>(async () => {});
  const currentFolderRef = useRef(currentFolder);
  currentFolderRef.current = currentFolder;

  const uploadItems = async (items: DroppedUploadItem[]) => {
    if (items.length === 0) return;
    const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);
    let completedBytes = 0;

    const controller = new AbortController();
    uploadAbortRef.current = controller;

    setUploading(true);
    setUploadProgress({
      currentIndex: 1,
      totalCount: items.length,
      currentName: items[0].relativePath || items[0].file.name,
      loadedBytes: 0,
      totalBytes,
    });

    let uploadedCount = 0;
    try {
      for (let i = 0; i < items.length; i += 1) {
        if (controller.signal.aborted) break;
        const { file, relativePath } = items[i];
        const displayName = relativePath || file.name;
        setUploadProgress({
          currentIndex: i + 1,
          totalCount: items.length,
          currentName: displayName,
          loadedBytes: completedBytes,
          totalBytes,
        });
        await uploadDriveFile(
          file,
          currentFolder.id,
          relativePath,
          (loaded) => {
            setUploadProgress({
              currentIndex: i + 1,
              totalCount: items.length,
              currentName: displayName,
              loadedBytes: Math.min(completedBytes + loaded, totalBytes),
              totalBytes,
            });
          },
          controller.signal,
        );
        completedBytes += file.size;
        uploadedCount += 1;
      }
      toast.success(`Đã tải lên ${items.length} tệp`);
      await loadFiles(currentFolder.id, search);
      refreshQuota();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        toast.info(uploadedCount > 0 ? `Đã hủy tải lên (${uploadedCount} tệp đã xong)` : 'Đã hủy tải lên');
        if (uploadedCount > 0) {
          await loadFiles(currentFolder.id, search);
          refreshQuota();
        }
      } else {
        toast.error(err instanceof Error ? err.message : 'Tải lên thất bại');
      }
    } finally {
      uploadAbortRef.current = null;
      setUploading(false);
      setUploadProgress(null);
    }
  };

  uploadItemsRef.current = uploadItems;

  const handleUploadChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files;
    if (!selected || selected.length === 0) return;
    const items: DroppedUploadItem[] = Array.from(selected).map((file) => ({
      file,
      relativePath: (file as File & { webkitRelativePath?: string }).webkitRelativePath || undefined,
    }));
    event.target.value = '';
    await uploadItems(items);
  };

  useEffect(() => {
    const hasFiles = (dt: DataTransfer | null) =>
      Boolean(dt && Array.from(dt.types ?? []).includes('Files'));

    const onDragEnter = (event: globalThis.DragEvent) => {
      if (!status?.configured || uploading || !hasFiles(event.dataTransfer)) return;
      event.preventDefault();
      dragDepthRef.current += 1;
      setIsDragging(true);
    };

    const onDragOver = (event: globalThis.DragEvent) => {
      if (!status?.configured || uploading || !hasFiles(event.dataTransfer)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    };

    const onDragLeave = (event: globalThis.DragEvent) => {
      if (!hasFiles(event.dataTransfer)) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setIsDragging(false);
    };

    const onDrop = async (event: globalThis.DragEvent) => {
      event.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);
      if (!status?.configured || uploading || !event.dataTransfer) return;

      const items = await readDroppedItems(event.dataTransfer);
      if (items.length === 0) return;

      const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);
      const ok = await dialog.confirm({
        title: 'Xác nhận tải lên',
        message: `Tải lên ${items.length} tệp (${formatBytes(totalBytes)}) vào "${currentFolderRef.current.name}"?`,
        confirmLabel: 'Tải lên',
      });
      if (ok) {
        await uploadItemsRef.current(items);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [status?.configured, uploading, dialog]);

  const handleRename = async (item: DriveRow) => {
    const name = await dialog.prompt({
      title: 'Đổi tên',
      inputLabel: 'Tên mới',
      initialValue: item.name,
      confirmLabel: 'Lưu',
      validate: (v) => (!v.trim() ? 'Tên không được để trống' : ''),
    });
    if (!name || name.trim() === item.name) return;
    try {
      await renameDriveFile(item.id, name.trim());
      toast.success('Đã đổi tên');
      loadFiles(currentFolder.id, search);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Đổi tên thất bại');
    }
  };

  const handleDelete = async (item: DriveRow) => {
    const ok = await dialog.confirm({
      title: 'Chuyển vào thùng rác',
      message: `Chuyển "${item.name}" vào thùng rác Google Drive?`,
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteDriveFile(item.id);
      toast.success('Đã chuyển vào thùng rác');
      loadFiles(currentFolder.id, search);
      refreshQuota();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xóa thất bại');
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Tên',
      width: proportional(1, { minWidth: 280 }),
      renderCell: (item: DriveRow) => (
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={item.isFolder ? 'text-(--color-accent)' : 'text-(--color-text-secondary)'}>
            <Icon icon={item.isFolder ? Folder : FileIcon} size="sm" />
          </span>
          {item.isFolder ? (
            <button
              type="button"
              onClick={() => openFolder(item)}
              className="truncate border-0 bg-transparent p-0 font-medium text-inherit hover:underline cursor-pointer text-left"
            >
              {item.name}
            </button>
          ) : (
            <a
              href={driveDownloadUrl(item.id, true)}
              target="_blank"
              rel="noreferrer"
              className="truncate text-inherit no-underline hover:underline"
            >
              {item.name}
            </a>
          )}
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Loại',
      width: pixel(130),
      renderCell: (item: DriveRow) => (
        <Badge variant={item.isFolder ? 'info' : 'neutral'} label={simplifyType(item)} />
      ),
    },
    {
      key: 'size',
      header: 'Kích thước',
      width: pixel(120),
      renderCell: (item: DriveRow) => (
        <span className="tabular-nums text-(--color-text-secondary)">{formatBytes(item.size)}</span>
      ),
    },
    {
      key: 'modifiedTime',
      header: 'Cập nhật',
      width: pixel(180),
      renderCell: (item: DriveRow) => (
        <span className="tabular-nums text-(--color-text-secondary)">{formatDate(item.modifiedTime)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      width: pixel(80),
      renderCell: (item: DriveRow) => (
        <div className="flex items-center justify-end gap-1">
          {!item.isFolder && (
            <Button
              label="Tải xuống"
              tooltip="Tải xuống"
              size="sm"
              variant="ghost"
              isIconOnly
              icon={<Icon icon={Download} />}
              onClick={() => window.location.assign(driveDownloadUrl(item.id, false))}
            />
          )}
          <RowMenu
            items={[
              { label: 'Đổi tên', icon: 'edit', onClick: () => handleRename(item) },
              { label: 'Xóa', icon: 'trash', danger: true, onClick: () => handleDelete(item) },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="relative flex flex-col gap-4">
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[color-mix(in_srgb,var(--color-background-body)_70%,transparent)] backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-(--color-accent) bg-(--color-background-surface) px-10 py-8 shadow-lg">
            <Icon icon={Upload} size="lg" />
            <Text weight="semibold">Thả tệp hoặc thư mục vào đây để tải lên</Text>
            <Text color="secondary">Sẽ hiện xác nhận trước khi tải lên "{currentFolder.name}"</Text>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading level={1}>Lưu trữ</Heading>
        {status?.configured && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              onChange={handleUploadChange}
            />
            <input
              ref={folderInputRef}
              type="file"
              multiple
              hidden
              {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
              onChange={handleUploadChange}
            />
            <Button
              label="Tạo thư mục"
              icon={<Icon icon={FolderPlus} />}
              onClick={handleCreateFolder}
            />
            <Button
              label="Tải thư mục"
              icon={<Icon icon={FolderUp} />}
              isDisabled={uploading}
              onClick={() => folderInputRef.current?.click()}
            />
            <Button
              label={uploading ? 'Đang tải lên...' : 'Tải tệp'}
              variant="primary"
              icon={<Icon icon={Upload} />}
              isDisabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            />
            <Button
              label="Làm mới"
              tooltip="Làm mới"
              isIconOnly
              icon={<Icon icon={RefreshCw} />}
              onClick={() => loadFiles(currentFolder.id, search)}
            />
          </div>
        )}
      </div>

      {status && !status.configured ? (
        <Card padding={5}>
          <div className="flex flex-col gap-3">
            <Banner
              status="warning"
              title="Chưa cấu hình kết nối Google Drive NAS"
              description={`Thiếu biến môi trường trong Web/backend/.env: ${status.missing.join(', ')}`}
            />
            <Text weight="semibold">Hướng dẫn kích hoạt nhanh (Cách 1 — OAuth2 Refresh Token):</Text>
            <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-(--color-text-secondary)">
              <li>Tạo OAuth 2.0 Client ID (Web application) trong Google Cloud Console và bật Google Drive API.</li>
              <li>Lấy <code>refresh_token</code> với quyền <code>https://www.googleapis.com/auth/drive</code> (qua OAuth Playground).</li>
              <li>
                Điền <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>,{' '}
                <code>GOOGLE_REFRESH_TOKEN</code> và tùy chọn <code>GOOGLE_DRIVE_ROOT_ID</code> vào{' '}
                <code>Web/backend/.env</code> rồi khởi động lại server.
              </li>
            </ol>
          </div>
        </Card>
      ) : (
        <>
          {quota && (
            <Card padding={4}>
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Icon icon={HardDrive} size="sm" />
                    <span className="font-medium">
                      {quota.isUserFolder ? 'Thư mục lưu trữ cá nhân' : 'Dung lượng Google Drive'}
                    </span>
                    {quota.email && (
                      <span className="text-xs text-(--color-text-secondary)">({quota.email})</span>
                    )}
                  </div>
                  <span className="tabular-nums text-(--color-text-secondary)">
                    Đã dùng {formatBytes(quota.usage)}
                    {quota.limit ? ` / ${formatBytes(quota.limit)}` : quota.isUserFolder ? '' : ' (Không giới hạn)'}
                  </span>
                </div>
                {quota.limit ? (
                  <ProgressBar
                    label="Dung lượng lưu trữ"
                    isLabelHidden
                    hasValueLabel
                    value={Math.min(100, Math.round((quota.usage / quota.limit) * 100))}
                  />
                ) : null}
              </div>
            </Card>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Đường dẫn thư mục" className="flex flex-wrap items-center gap-1">
              {breadcrumbs.map((node, idx) => (
                <div key={`${node.id}-${idx}`} className="flex items-center gap-1">
                  {idx > 0 && (
                    <span className="text-(--color-text-secondary)">
                      <Icon icon={ChevronRight} size="sm" />
                    </span>
                  )}
                  <Button
                    size="sm"
                    variant={idx === breadcrumbs.length - 1 ? 'secondary' : 'ghost'}
                    label={node.name}
                    onClick={() => jumpToBreadcrumb(idx)}
                  />
                </div>
              ))}
            </nav>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="flex-1 sm:w-64">
                <TextInput
                  type="search"
                  label="Tìm kiếm"
                  isLabelHidden
                  placeholder="Tìm tệp hoặc thư mục..."
                  value={search}
                  onChange={setSearch}
                  onEnter={() => loadFiles(currentFolder.id, search)}
                />
              </div>
              <div
                role="group"
                aria-label="Kiểu hiển thị"
                className="inline-flex items-center rounded-lg border border-(--color-border) bg-(--color-background-surface) p-0.5"
              >
                {VIEW_MODES.map((m) => (
                  <Button
                    key={m.id}
                    label={m.label}
                    tooltip={m.label}
                    size="sm"
                    variant={viewMode === m.id ? 'secondary' : 'ghost'}
                    isIconOnly
                    icon={<Icon icon={m.icon} />}
                    onClick={() => setViewMode(m.id)}
                  />
                ))}
              </div>
            </div>
          </div>

          <ErrorBox message={error} onRetry={() => loadFiles(currentFolder.id, search)} />

          {uploadProgress && (
            <Card padding={4}>
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium">
                    Đang tải ({uploadProgress.currentIndex}/{uploadProgress.totalCount}):{' '}
                    {uploadProgress.currentName}
                  </span>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="tabular-nums text-(--color-text-secondary)">
                      {formatBytes(uploadProgress.loadedBytes)} / {formatBytes(uploadProgress.totalBytes)}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      label="Hủy"
                      icon={<Icon icon={X} />}
                      onClick={() => uploadAbortRef.current?.abort()}
                    />
                  </div>
                </div>
                <ProgressBar
                  label="Tiến trình tải lên"
                  isLabelHidden
                  hasValueLabel
                  value={
                    uploadProgress.totalBytes > 0
                      ? Math.round((uploadProgress.loadedBytes / uploadProgress.totalBytes) * 100)
                      : 0
                  }
                />
              </div>
            </Card>
          )}

          {loading && files.length === 0 ? (
            <Loading />
          ) : files.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Icon icon={HardDrive} size="lg" />}
                title="Thư mục đang trống"
                description="Tạo thư mục mới hoặc tải tệp lên để bắt đầu lưu trữ trên Google Drive NAS."
              />
            </Card>
          ) : viewMode === 'grid' ? (
            <div
              className={`grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 transition-opacity duration-200 ${
                loading ? 'opacity-60' : 'opacity-100'
              }`}
            >
              {files.map((item) => (
                <Card key={item.id} padding={3}>
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.isFolder) openFolder(item);
                          else window.open(driveDownloadUrl(item.id, true), '_blank', 'noreferrer');
                        }}
                        className="flex size-10 items-center justify-center rounded-lg border-0 bg-[color-mix(in_srgb,var(--color-accent)_10%,transparent)] cursor-pointer"
                      >
                        <span className={item.isFolder ? 'text-(--color-accent)' : 'text-(--color-text-secondary)'}>
                          <Icon icon={item.isFolder ? Folder : FileIcon} size="md" />
                        </span>
                      </button>
                      <RowMenu
                        items={[
                          ...(!item.isFolder
                            ? [
                                {
                                  label: 'Tải xuống',
                                  icon: 'edit' as const,
                                  onClick: () => window.location.assign(driveDownloadUrl(item.id, false)),
                                },
                              ]
                            : []),
                          { label: 'Đổi tên', icon: 'edit', onClick: () => handleRename(item) },
                          { label: 'Xóa', icon: 'trash', danger: true, onClick: () => handleDelete(item) },
                        ]}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.isFolder) openFolder(item);
                        else window.open(driveDownloadUrl(item.id, true), '_blank', 'noreferrer');
                      }}
                      title={item.name}
                      className="truncate border-0 bg-transparent p-0 text-left font-medium text-inherit hover:underline cursor-pointer"
                    >
                      {item.name}
                    </button>
                    <div className="flex items-center justify-between gap-2 text-xs text-(--color-text-secondary)">
                      <span>{simplifyType(item)}</span>
                      <span className="tabular-nums">{formatBytes(item.size)}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : viewMode === 'compact' ? (
            <div
              className={`divide-y divide-(--color-border) overflow-hidden rounded-[8px] border border-(--color-border) bg-(--color-background-surface) transition-opacity duration-200 ${
                loading ? 'opacity-60' : 'opacity-100'
              }`}
            >
              {files.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-(--color-background-muted) transition-colors"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className={item.isFolder ? 'text-(--color-accent)' : 'text-(--color-text-secondary)'}>
                      <Icon icon={item.isFolder ? Folder : FileIcon} size="sm" />
                    </span>
                    {item.isFolder ? (
                      <button
                        type="button"
                        onClick={() => openFolder(item)}
                        className="truncate border-0 bg-transparent p-0 font-medium text-inherit hover:underline cursor-pointer text-left"
                      >
                        {item.name}
                      </button>
                    ) : (
                      <a
                        href={driveDownloadUrl(item.id, true)}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-inherit no-underline hover:underline"
                      >
                        {item.name}
                      </a>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden text-xs text-(--color-text-secondary) sm:inline tabular-nums">
                      {formatBytes(item.size)}
                    </span>
                    {!item.isFolder && (
                      <Button
                        label="Tải xuống"
                        tooltip="Tải xuống"
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        icon={<Icon icon={Download} />}
                        onClick={() => window.location.assign(driveDownloadUrl(item.id, false))}
                      />
                    )}
                    <RowMenu
                      items={[
                        { label: 'Đổi tên', icon: 'edit', onClick: () => handleRename(item) },
                        { label: 'Xóa', icon: 'trash', danger: true, onClick: () => handleDelete(item) },
                      ]}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <DataTable<DriveRow>
              minWidth={760}
              data={files}
              columns={columns}
              idKey="id"
              density="compact"
              isLoading={loading}
              onRowClick={(item) => {
                if (item.isFolder) openFolder(item);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
