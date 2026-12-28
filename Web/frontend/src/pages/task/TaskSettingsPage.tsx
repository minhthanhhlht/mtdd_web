import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, DatabaseBackup, Download, Plus, Save, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  PageHeader,
  Pagination,
  Table,
  TableBody,
  TableEmpty,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  usePagination,
  useToast,
} from '../../components/ui';
import {
  applyTemplates,
  backupDownloadUrl,
  createBackup,
  deleteBackup,
  getTemplates,
  listBackups,
  saveTemplates,
  type BackupItem,
} from '../../api';
import { useAuth } from '../../components/AuthContext';
import ApiKeysPanel from '../../task/components/ApiKeysPanel';

export default function TaskSettingsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.vai_tro === 'admin';

  const [items, setItems] = useState<string[]>([]);
  const [newItem, setNewItem] = useState('');
  const [savingTpl, setSavingTpl] = useState(false);
  const [applyingAll, setApplyingAll] = useState(false);
  const [applyAllOpen, setApplyAllOpen] = useState(false);

  const [backups, setBackups] = useState<BackupItem[]>([]);
  const backupsPaging = usePagination(backups, 10);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [deleteBackupName, setDeleteBackupName] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const tpl = await getTemplates();
      setItems(tpl.items.map((i) => i.ten_muc));
      if (isAdmin) {
        const b = await listBackups();
        setBackups(b.items);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được cài đặt');
    }
  }, [isAdmin, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const moveItem = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setItems(copy);
  };

  const handleSaveTemplates = async () => {
    const cleaned = items.map((s) => s.trim()).filter(Boolean);
    if (cleaned.length === 0) return;
    setSavingTpl(true);
    try {
      const res = await saveTemplates(cleaned.map((ten_muc) => ({ ten_muc })));
      setItems(res.items.map((i) => i.ten_muc));
      toast.success('Đã lưu mẫu checklist');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu mẫu thất bại');
    } finally {
      setSavingTpl(false);
    }
  };

  const handleApplyAll = async () => {
    setApplyingAll(true);
    try {
      const res = await applyTemplates({ all: true });
      setApplyAllOpen(false);
      toast.success(
        `Đã cập nhật ${res.tasks_thay_doi}/${res.tasks} task (thêm ${res.muc_them}, xóa ${res.muc_xoa} mục)`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Áp dụng mẫu thất bại');
    } finally {
      setApplyingAll(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Mẫu Checklist & Sao lưu"
        description="Cấu hình bộ checklist mặc định khi tạo task mới và sao lưu dữ liệu."
      />

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Mẫu checklist ({items.length} mục)</CardTitle>
            <CardDescription>
              {isAdmin
                ? 'Chỉnh sửa danh sách mục mặc định và áp dụng cho các task đang xử lý nếu cần.'
                : 'Danh sách checklist mặc định áp dụng khi tạo task mới.'}
            </CardDescription>
          </div>
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="secondary" onClick={() => setApplyAllOpen(true)}>
                Áp dụng cho mọi task đang xử lý
              </Button>
              <Button type="button" loading={savingTpl} onClick={handleSaveTemplates}>
                <Save className="size-4" />
                Lưu mẫu
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {isAdmin && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newItem.trim()) return;
                setItems((prev) => [...prev, newItem.trim()]);
                setNewItem('');
              }}
              className="flex items-center gap-2"
            >
              <Input
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                placeholder="Thêm mục checklist mới..."
              />
              <Button type="submit" variant="secondary" disabled={!newItem.trim()}>
                <Plus className="size-4" />
                Thêm
              </Button>
            </form>
          )}

          <div className="divide-y divide-border rounded-lg border border-border">
            {items.map((text, idx) => (
              <div key={`${idx}-${text}`} className="flex items-center gap-2 px-3 py-2">
                <span className="text-xs font-mono text-fg-muted w-6">{idx + 1}.</span>
                {isAdmin ? (
                  <Input
                    value={text}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = e.target.value;
                      setItems(next);
                    }}
                  />
                ) : (
                  <span className="text-sm flex-1">{text}</span>
                )}
                {isAdmin && (
                  <div className="flex items-center gap-1 shrink-0">
                    <Button type="button" size="icon" variant="ghost" disabled={idx === 0} onClick={() => moveItem(idx, -1)}>
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, 1)}
                    >
                      <ArrowDown className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={items.length <= 1}
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="size-3.5 text-[var(--danger-fg)]" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <DatabaseBackup className="size-4 text-primary" />
                Sao lưu Database
              </CardTitle>
              <CardDescription>Tạo bản sao lưu SQLite an toàn ngay cả khi hệ thống đang chạy.</CardDescription>
            </div>
            <Button
              type="button"
              loading={creatingBackup}
              onClick={async () => {
                setCreatingBackup(true);
                try {
                  await createBackup();
                  toast.success('Đã tạo bản sao lưu mới');
                  await load();
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Sao lưu thất bại');
                } finally {
                  setCreatingBackup(false);
                }
              }}
            >
              Tạo bản sao lưu
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableRow>
                  <TableTh>Tên file</TableTh>
                  <TableTh>Dung lượng</TableTh>
                  <TableTh>Thời gian tạo</TableTh>
                  <TableTh className="text-right">Thao tác</TableTh>
                </TableRow>
              </TableHead>
              <TableBody>
                {backups.length === 0 ? (
                  <TableEmpty colSpan={4} message="Chưa có bản sao lưu nào." />
                ) : (
                  backupsPaging.pagedItems.map((b) => (
                    <TableRow key={b.ten}>
                      <TableTd className="font-mono text-xs">{b.ten}</TableTd>
                      <TableTd className="tabular-nums text-xs">{(b.kich_thuoc / 1024).toFixed(1)} KB</TableTd>
                      <TableTd className="tabular-nums text-xs text-fg-muted">{b.tao_luc}</TableTd>
                      <TableTd className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => window.location.assign(backupDownloadUrl(b.ten))}
                          >
                            <Download className="size-3.5" />
                            Tải về
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => setDeleteBackupName(b.ten)}
                          >
                            <Trash2 className="size-4 text-[var(--danger-fg)]" />
                          </Button>
                        </div>
                      </TableTd>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <Pagination
              page={backupsPaging.page}
              totalPages={backupsPaging.totalPages}
              totalItems={backupsPaging.totalItems}
              pageSize={backupsPaging.pageSize}
              onChange={backupsPaging.setPage}
              className="mt-3"
            />
          </CardContent>
        </Card>
      )}

      <ApiKeysPanel isAdmin={isAdmin} />

      <ConfirmDialog
        open={applyAllOpen}
        onClose={() => setApplyAllOpen(false)}
        onConfirm={handleApplyAll}
        loading={applyingAll}
        title="Áp dụng mẫu checklist cho mọi task đang xử lý?"
        description="Các mục trùng tên sẽ giữ nguyên trạng thái đã tick; mục mới sẽ được thêm vào."
        confirmLabel="Áp dụng"
      />

      <ConfirmDialog
        open={Boolean(deleteBackupName)}
        onClose={() => setDeleteBackupName(null)}
        onConfirm={async () => {
          if (!deleteBackupName) return;
          await deleteBackup(deleteBackupName);
          setDeleteBackupName(null);
          toast.success('Đã xóa bản sao lưu');
          load();
        }}
        tone="danger"
        title="Xóa bản sao lưu?"
        description={`Xóa file ${deleteBackupName ?? ''}?`}
        confirmLabel="Xóa"
      />
    </div>
  );
}
