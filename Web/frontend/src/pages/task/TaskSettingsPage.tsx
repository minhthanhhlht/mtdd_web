import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, DatabaseBackup, Download, Plus, Save, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  ConfirmDialog,
  Field,
  Input,
  PageHeader,
  Pagination,
  Select,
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
  deleteBackup,
  getBackupConfig,
  getTemplates,
  listBackups,
  runBackupNow,
  saveTemplates,
  updateBackupConfig,
  type BackupConfig,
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
  const [backupCfg, setBackupCfg] = useState<BackupConfig>({
    enabled: false,
    schedule_type: 'daily',
    time_of_day: '02:00',
    interval_hours: 24,
    day_of_week: 0,
    upload_drive: true,
    drive_folder_name: '_MTDD_DB_Backups',
    retention_count: 30,
    last_run_at: null,
    last_status: null,
    last_message: '',
    last_file: '',
  });
  const [savingCfg, setSavingCfg] = useState(false);

  const load = useCallback(async () => {
    try {
      const tpl = await getTemplates();
      setItems(tpl.items.map((i) => i.ten_muc));
      if (isAdmin) {
        const [b, cfgRes] = await Promise.all([listBackups(), getBackupConfig()]);
        setBackups(b.items);
        if (cfgRes?.config) setBackupCfg(cfgRes.config);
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
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <DatabaseBackup className="size-4 text-primary" />
                Sao lưu Database (PostgreSQL & Google Drive)
              </CardTitle>
              <CardDescription>
                Tạo bản sao lưu toàn bộ 17 bảng PostgreSQL và tự động đẩy lên Google Drive theo lịch bạn chọn.
              </CardDescription>
            </div>
            <Button
              type="button"
              loading={creatingBackup}
              onClick={async () => {
                setCreatingBackup(true);
                try {
                  const res = await runBackupNow();
                  if (res.warning) {
                    toast.error(`Đã tạo bản local nhưng lỗi tải lên Drive: ${res.warning}`);
                  } else {
                    toast.success(res.config?.last_message || 'Đã tạo bản sao lưu mới');
                  }
                  await load();
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Sao lưu thất bại');
                } finally {
                  setCreatingBackup(false);
                }
              }}
            >
              Backup ngay
            </Button>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-[var(--radius-md)] border border-border bg-surface-muted/50 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-fg">Cấu hình Backup tự động</div>
                  <div className="text-xs text-fg-muted">
                    Hệ thống kiểm tra lịch chạy mỗi phút theo giờ Việt Nam (UTC+7).
                  </div>
                </div>
                {backupCfg.last_run_at && (
                  <div className="flex items-center gap-2 text-xs">
                    <Badge tone={backupCfg.last_status === 'success' ? 'success' : 'danger'}>
                      {backupCfg.last_status === 'success' ? 'Thành công' : 'Lỗi'}
                    </Badge>
                    <span className="text-fg-muted tabular-nums">{backupCfg.last_run_at}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <Checkbox
                  checked={backupCfg.enabled}
                  onChange={(checked) => setBackupCfg((c) => ({ ...c, enabled: checked }))}
                  label="Bật lịch backup tự động"
                />
                <Checkbox
                  checked={backupCfg.upload_drive}
                  onChange={(checked) => setBackupCfg((c) => ({ ...c, upload_drive: checked }))}
                  label="Tự động tải lên Google Drive"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <Field label="Chu kỳ backup">
                  <Select
                    value={backupCfg.schedule_type}
                    onChange={(v) =>
                      setBackupCfg((c) => ({ ...c, schedule_type: v as BackupConfig['schedule_type'] }))
                    }
                    options={[
                      { value: 'daily', label: 'Hằng ngày' },
                      { value: 'interval_hours', label: 'Mỗi N giờ' },
                      { value: 'weekly', label: 'Hằng tuần' },
                    ]}
                  />
                </Field>

                {backupCfg.schedule_type === 'interval_hours' ? (
                  <Field label="Lặp lại mỗi (giờ)">
                    <Input
                      type="number"
                      min={1}
                      max={720}
                      value={String(backupCfg.interval_hours)}
                      onChange={(e) =>
                        setBackupCfg((c) => ({ ...c, interval_hours: Number(e.target.value) || 24 }))
                      }
                    />
                  </Field>
                ) : (
                  <Field label="Giờ chạy (HH:mm)">
                    <Input
                      type="time"
                      value={backupCfg.time_of_day}
                      onChange={(e) => setBackupCfg((c) => ({ ...c, time_of_day: e.target.value }))}
                    />
                  </Field>
                )}

                {backupCfg.schedule_type === 'weekly' && (
                  <Field label="Ngày trong tuần">
                    <Select
                      value={String(backupCfg.day_of_week)}
                      onChange={(v) => setBackupCfg((c) => ({ ...c, day_of_week: Number(v) }))}
                      options={[
                        { value: '0', label: 'Chủ nhật' },
                        { value: '1', label: 'Thứ hai' },
                        { value: '2', label: 'Thứ ba' },
                        { value: '3', label: 'Thứ tư' },
                        { value: '4', label: 'Thứ năm' },
                        { value: '5', label: 'Thứ sáu' },
                        { value: '6', label: 'Thứ bảy' },
                      ]}
                    />
                  </Field>
                )}

                <Field label="Thư mục Google Drive">
                  <Input
                    value={backupCfg.drive_folder_name}
                    onChange={(e) => setBackupCfg((c) => ({ ...c, drive_folder_name: e.target.value }))}
                    placeholder="_MTDD_DB_Backups"
                    disabled={!backupCfg.upload_drive}
                  />
                </Field>

                <Field label="Giữ lại tối đa (bản)">
                  <Input
                    type="number"
                    min={1}
                    max={365}
                    value={String(backupCfg.retention_count)}
                    onChange={(e) =>
                      setBackupCfg((c) => ({ ...c, retention_count: Number(e.target.value) || 30 }))
                    }
                  />
                </Field>
              </div>

              {backupCfg.last_message && (
                <div className="text-xs text-fg-muted">
                  Lần gần nhất: <span className="text-fg">{backupCfg.last_message}</span>
                  {backupCfg.last_file && (
                    <>
                      {' '}
                      (<code className="font-mono">{backupCfg.last_file}</code>)
                    </>
                  )}
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  loading={savingCfg}
                  onClick={async () => {
                    setSavingCfg(true);
                    try {
                      const res = await updateBackupConfig({
                        enabled: backupCfg.enabled,
                        schedule_type: backupCfg.schedule_type,
                        time_of_day: backupCfg.time_of_day,
                        interval_hours: backupCfg.interval_hours,
                        day_of_week: backupCfg.day_of_week,
                        upload_drive: backupCfg.upload_drive,
                        drive_folder_name: backupCfg.drive_folder_name,
                        retention_count: backupCfg.retention_count,
                      });
                      setBackupCfg(res.config);
                      toast.success('Đã lưu cấu hình backup tự động');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Lưu cấu hình thất bại');
                    } finally {
                      setSavingCfg(false);
                    }
                  }}
                >
                  <Save className="size-4" />
                  Lưu cấu hình backup
                </Button>
              </div>
            </div>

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
