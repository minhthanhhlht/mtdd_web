import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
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
  updateUserSettings,
  uploadDriveFile,
  type DriveFile,
  type DriveQuota,
  type DriveStatus,
} from '../api';
import { useDialog } from '../components/DialogContext';
import RowMenu from '../components/RowMenu';
import { ErrorBox, Loading } from '../components/StateMessage';
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  EmptyState,
  PageHeader,
  Pagination,
  Progress,
  SearchInput,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  usePagination,
  useToast,
} from '../components/ui';
import { readDroppedItems, type DroppedUploadItem } from '../utils/drop-files';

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
  const [files, setFiles] = useState<DriveFile[]>([]);
  const filesPaging = usePagination(files, 12);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbNode[]>([{ id: 'root', name: 'Kho lưu trữ' }]);
  const [search, setSearch] = useState('');
  const [viewMode, setViewModeState] = useState<ViewMode>(readViewMode);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);
  const [error, setError] = useState('');

  const setViewMode = (next: ViewMode) => {
    setViewModeState(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    updateUserSettings({ storageViewMode: next }).catch(() => {});
  };

  const currentFolder = breadcrumbs[breadcrumbs.length - 1];
  const currentFolderRef = useRef(currentFolder);
  currentFolderRef.current = currentFolder;

  const loadFiles = useCallback(async (folderId: string, query: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await listDriveFiles({ folderId, q: query || undefined });
      setFiles(data.files);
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

  const openFolder = (folder: DriveFile) => {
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

  const handleRename = async (item: DriveFile) => {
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

  const handleDelete = async (item: DriveFile) => {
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

  return (
    <div className="relative flex flex-col gap-4">
      {isDragging && (
        <div
          style={{ zIndex: 'var(--z-modal)' }}
          className="pointer-events-none fixed inset-0 flex items-center justify-center bg-[var(--overlay)] backdrop-blur-[2px]"
        >
          <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-primary bg-surface px-10 py-8 shadow-pop">
            <Upload className="size-8 text-primary" />
            <p className="text-sm font-semibold text-fg">Thả tệp hoặc thư mục vào đây để tải lên</p>
            <p className="text-xs text-fg-muted">
              Sẽ hiện xác nhận trước khi tải lên "{currentFolder.name}"
            </p>
          </div>
        </div>
      )}

      <PageHeader
        title="Lưu trữ"
        description="Kho lưu trữ Google Drive NAS — kéo-thả tệp hoặc thư mục để tải lên nhanh."
        actions={
          status?.configured && (
            <>
              <input ref={fileInputRef} type="file" multiple hidden onChange={handleUploadChange} />
              <input
                ref={folderInputRef}
                type="file"
                multiple
                hidden
                {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
                onChange={handleUploadChange}
              />
              <Button variant="secondary" onClick={handleCreateFolder}>
                <FolderPlus className="size-4" />
                <span>Tạo thư mục</span>
              </Button>
              <Button
                variant="secondary"
                disabled={uploading}
                onClick={() => folderInputRef.current?.click()}
              >
                <FolderUp className="size-4" />
                <span>Tải thư mục</span>
              </Button>
              <Button
                variant="primary"
                loading={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {!uploading && <Upload className="size-4" />}
                <span>{uploading ? 'Đang tải lên...' : 'Tải tệp'}</span>
              </Button>
              <Button
                size="icon"
                variant="secondary"
                aria-label="Làm mới"
                onClick={() => loadFiles(currentFolder.id, search)}
              >
                <RefreshCw className="size-4" />
              </Button>
            </>
          )
        }
      />

      {status && !status.configured ? (
        <Card>
          <CardContent className="flex flex-col gap-3 pt-4">
            <Alert tone="warning" title="Chưa cấu hình kết nối Google Drive NAS">
              Thiếu biến môi trường trong Web/backend/.env: {status.missing.join(', ')}
            </Alert>
            <p className="text-sm font-semibold text-fg">
              Hướng dẫn kích hoạt nhanh (OAuth2 Refresh Token):
            </p>
            <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-fg-muted">
              <li>Tạo OAuth 2.0 Client ID trong Google Cloud Console và bật Google Drive API.</li>
              <li>Lấy <code>refresh_token</code> với quyền <code>https://www.googleapis.com/auth/drive</code>.</li>
              <li>
                Điền <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>,{' '}
                <code>GOOGLE_REFRESH_TOKEN</code> vào <code>Web/backend/.env</code> rồi khởi động lại server.
              </li>
            </ol>
          </CardContent>
        </Card>
      ) : (
        <>
          {quota && (
            <Card>
              <CardContent className="flex flex-col gap-2 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <HardDrive className="size-4 text-primary" />
                    <span className="font-medium text-fg">
                      {quota.isUserFolder ? 'Thư mục lưu trữ cá nhân' : 'Dung lượng Google Drive'}
                    </span>
                    {quota.email && <span className="text-xs text-fg-muted">({quota.email})</span>}
                  </div>
                  <span className="tabular-nums text-fg-muted">
                    Đã dùng {formatBytes(quota.usage)}
                    {quota.limit
                      ? ` / ${formatBytes(quota.limit)}`
                      : quota.isUserFolder
                        ? ''
                        : ' (Không giới hạn)'}
                  </span>
                </div>
                {quota.limit ? (
                  <Progress
                    label="Dung lượng lưu trữ"
                    showValue
                    value={quota.usage}
                    max={quota.limit}
                  />
                ) : null}
              </CardContent>
            </Card>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Breadcrumb
              items={breadcrumbs.map((node, idx) => ({
                label: node.name,
                onClick: idx < breadcrumbs.length - 1 ? () => jumpToBreadcrumb(idx) : undefined,
              }))}
            />

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <SearchInput
                placeholder="Tìm tệp hoặc thư mục..."
                value={search}
                onChange={setSearch}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') loadFiles(currentFolder.id, search);
                }}
                className="flex-1 sm:w-64"
              />
              <div
                role="group"
                aria-label="Kiểu hiển thị"
                className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5"
              >
                {VIEW_MODES.map((m) => {
                  const IconComp = m.icon;
                  return (
                    <Button
                      key={m.id}
                      size="icon"
                      variant={viewMode === m.id ? 'soft' : 'ghost'}
                      aria-label={m.label}
                      title={m.label}
                      onClick={() => setViewMode(m.id)}
                      className="size-8"
                    >
                      <IconComp className="size-4" />
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>

          <ErrorBox message={error} onRetry={() => loadFiles(currentFolder.id, search)} />

          {uploadProgress && (
            <Card>
              <CardContent className="flex flex-col gap-2 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium text-fg">
                    Đang tải ({uploadProgress.currentIndex}/{uploadProgress.totalCount}):{' '}
                    {uploadProgress.currentName}
                  </span>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="tabular-nums text-fg-muted">
                      {formatBytes(uploadProgress.loadedBytes)} / {formatBytes(uploadProgress.totalBytes)}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => uploadAbortRef.current?.abort()}
                    >
                      <X className="size-3.5" />
                      <span>Hủy</span>
                    </Button>
                  </div>
                </div>
                <Progress
                  label="Tiến trình tải lên"
                  showValue
                  value={uploadProgress.loadedBytes}
                  max={uploadProgress.totalBytes || 1}
                />
              </CardContent>
            </Card>
          )}

          {loading && files.length === 0 ? (
            <Loading />
          ) : files.length === 0 ? (
            <EmptyState
              icon={<HardDrive className="size-6" />}
              title="Thư mục đang trống"
              description="Tạo thư mục mới hoặc kéo-thả tệp/thư mục vào đây để bắt đầu lưu trữ."
            />
          ) : viewMode === 'grid' ? (
            <div
              className={`grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 transition-opacity duration-200 ${
                loading ? 'opacity-60' : 'opacity-100'
              }`}
            >
              {files.map((item) => (
                <Card key={item.id} className="hover:border-border-strong transition-colors">
                  <CardContent className="flex flex-col gap-2.5 pt-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.isFolder) openFolder(item);
                          else window.open(driveDownloadUrl(item.id, true), '_blank', 'noreferrer');
                        }}
                        className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary cursor-pointer"
                      >
                        {item.isFolder ? <Folder className="size-5" /> : <FileIcon className="size-5" />}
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
                      className="truncate text-left text-sm font-medium text-fg hover:underline cursor-pointer"
                    >
                      {item.name}
                    </button>
                    <div className="flex items-center justify-between gap-2 text-xs text-fg-muted">
                      <span>{simplifyType(item)}</span>
                      <span className="tabular-nums">{formatBytes(item.size)}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : viewMode === 'compact' ? (
            <div
              className={`divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface shadow-sm transition-opacity duration-200 ${
                loading ? 'opacity-60' : 'opacity-100'
              }`}
            >
              {files.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-surface-2/40 transition-colors"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    {item.isFolder ? (
                      <Folder className="size-4 text-primary shrink-0" />
                    ) : (
                      <FileIcon className="size-4 text-fg-muted shrink-0" />
                    )}
                    {item.isFolder ? (
                      <button
                        type="button"
                        onClick={() => openFolder(item)}
                        className="truncate text-left text-sm font-medium text-fg hover:underline cursor-pointer"
                      >
                        {item.name}
                      </button>
                    ) : (
                      <a
                        href={driveDownloadUrl(item.id, true)}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-sm text-fg hover:underline"
                      >
                        {item.name}
                      </a>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden text-xs text-fg-muted sm:inline tabular-nums">
                      {formatBytes(item.size)}
                    </span>
                    {!item.isFolder && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Tải xuống"
                        title="Tải xuống"
                        onClick={() => window.location.assign(driveDownloadUrl(item.id, false))}
                        className="size-8"
                      >
                        <Download className="size-4" />
                      </Button>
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
            <>
            <Table className={loading ? 'opacity-60 transition-opacity' : undefined}>
              <TableHead>
                <TableRow>
                  <TableTh>Tên</TableTh>
                  <TableTh>Loại</TableTh>
                  <TableTh>Kích thước</TableTh>
                  <TableTh>Cập nhật</TableTh>
                  <TableTh className="w-24" />
                </TableRow>
              </TableHead>
              <TableBody>
                {filesPaging.pagedItems.map((item) => (
                  <TableRow
                    key={item.id}
                    clickable={item.isFolder}
                    onClick={() => {
                      if (item.isFolder) openFolder(item);
                    }}
                  >
                    <TableTd>
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.isFolder ? (
                          <Folder className="size-4 text-primary shrink-0" />
                        ) : (
                          <FileIcon className="size-4 text-fg-muted shrink-0" />
                        )}
                        {item.isFolder ? (
                          <span className="truncate font-medium text-fg">{item.name}</span>
                        ) : (
                          <a
                            href={driveDownloadUrl(item.id, true)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="truncate text-fg hover:underline"
                          >
                            {item.name}
                          </a>
                        )}
                      </div>
                    </TableTd>
                    <TableTd>
                      <Badge tone={item.isFolder ? 'info' : 'slate'}>{simplifyType(item)}</Badge>
                    </TableTd>
                    <TableTd className="tabular-nums text-fg-muted">{formatBytes(item.size)}</TableTd>
                    <TableTd className="tabular-nums text-fg-muted">
                      {formatDate(item.modifiedTime)}
                    </TableTd>
                    <TableTd onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        {!item.isFolder && (
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="Tải xuống"
                            title="Tải xuống"
                            onClick={() => window.location.assign(driveDownloadUrl(item.id, false))}
                            className="size-8"
                          >
                            <Download className="size-4" />
                          </Button>
                        )}
                        <RowMenu
                          items={[
                            { label: 'Đổi tên', icon: 'edit', onClick: () => handleRename(item) },
                            { label: 'Xóa', icon: 'trash', danger: true, onClick: () => handleDelete(item) },
                          ]}
                        />
                      </div>
                    </TableTd>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination
              page={filesPaging.page}
              totalPages={filesPaging.totalPages}
              totalItems={filesPaging.totalItems}
              pageSize={filesPaging.pageSize}
              onChange={filesPaging.setPage}
              onPageSizeChange={filesPaging.setPageSize}
              className="mt-3"
            />
            </>
          )}
        </>
      )}
    </div>
  );
}
