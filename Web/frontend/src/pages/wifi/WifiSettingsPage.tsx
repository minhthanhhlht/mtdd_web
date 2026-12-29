import { useCallback, useEffect, useState } from 'react';
import { Download, HardDriveDownload, Power, RefreshCw, RotateCw, Save, Trash2 } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Field,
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
import { useAuth } from '../../components/AuthContext';
import { wifiApi } from '../../wifi/api';
import { formatBytes } from '../../wifi/format';

export default function WifiSettingsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.vai_tro === 'admin';

  const [health, setHealth] = useState<any>(null);
  const [proxmoxStatus, setProxmoxStatus] = useState<any>(null);
  const [hassStatus, setHassStatus] = useState<any>(null);
  const [backups, setBackups] = useState<any[]>([]);
  const backupsPaging = usePagination(backups, 10);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [voucher, setVoucher] = useState({
    locationName: '',
    ssid: '',
    loginUrl: '',
    sampleUser: '',
    samplePassword: '',
    hotline: '',
    footerText: '',
  });
  const [backupName, setBackupName] = useState('');
  const [deleteBackupTarget, setDeleteBackupTarget] = useState<any | null>(null);
  const [routerAction, setRouterAction] = useState<'reboot' | 'shutdown' | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [h, px, ha, s, b] = await Promise.all([
        wifiApi.health().catch(() => null),
        wifiApi.proxmoxSummary().catch(() => null),
        wifiApi.hassSummary().catch(() => null),
        wifiApi.getSettings().catch(() => null),
        wifiApi.getRouterBackups().catch(() => []),
      ]);
      setHealth(h);
      setProxmoxStatus(px);
      setHassStatus(ha);
      if (s?.voucher) setVoucher((prev) => ({ ...prev, ...s.voucher }));
      setBackups(Array.isArray(b) ? b : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await wifiApi.updateSettings({ voucher });
      toast.success('Đã lưu cấu hình Voucher WiFi');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cấu hình Router & Sao lưu"
        description="Kiểm tra kết nối MikroTik RouterOS, cấu hình phiếu WiFi và sao lưu cấu hình."
        actions={
          <Button type="button" variant="secondary" onClick={load} loading={loading}>
            <RefreshCw className="size-4" />
            Kiểm tra lại
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Trạng thái kết nối các Server hạ tầng</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-lg border border-border p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">MikroTik RouterOS</span>
                <Badge tone={health?.connected ? 'success' : 'danger'} dot>
                  {health?.connected ? 'Đã kết nối' : 'Mất kết nối'}
                </Badge>
              </div>
              <div className="text-xs text-fg-muted font-mono">
                {health?.mikrotik?.host || '—'}
                {health?.latencyMs !== null && health?.latencyMs !== undefined ? ` • ${health.latencyMs} ms` : ''}
              </div>
            </div>

            <div className="rounded-lg border border-border p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">Proxmox VE</span>
                <Badge tone={proxmoxStatus && !proxmoxStatus.error ? 'success' : 'danger'} dot>
                  {proxmoxStatus && !proxmoxStatus.error
                    ? proxmoxStatus.mode === 'mock'
                      ? 'Demo (Mock)'
                      : 'Đã kết nối'
                    : 'Mất kết nối'}
                </Badge>
              </div>
              <div className="text-xs text-fg-muted">
                {Array.isArray(proxmoxStatus?.guests)
                  ? `${proxmoxStatus.guests.length} VM/LXC • CPU ${proxmoxStatus?.node?.cpuPercentage ?? 0}%`
                  : 'Chưa có dữ liệu'}
              </div>
            </div>

            <div className="rounded-lg border border-border p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">Home Assistant OS</span>
                <Badge tone={hassStatus?.status === 'connected' ? 'success' : 'danger'} dot>
                  {hassStatus?.status === 'connected'
                    ? hassStatus.mode === 'mock'
                      ? 'Demo (Mock)'
                      : 'Đã kết nối'
                    : 'Mất kết nối'}
                </Badge>
              </div>
              <div className="text-xs text-fg-muted">
                {hassStatus?.host?.coreVersion
                  ? `${hassStatus.host.coreVersion} • ${hassStatus.host.ipAddress || ''}`
                  : 'Chưa có dữ liệu'}
              </div>
            </div>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
              <Button type="button" size="sm" variant="secondary" onClick={() => setRouterAction('reboot')}>
                <RotateCw className="size-4" />
                Khởi động lại Router
              </Button>
              <Button type="button" size="sm" variant="danger" onClick={() => setRouterAction('shutdown')}>
                <Power className="size-4" />
                Tắt nguồn Router
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {health?.error && <Alert tone="warning" title="Chi tiết lỗi kết nối">{health.error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Thông tin phiếu WiFi (Voucher)</CardTitle>
          <CardDescription>Lưu tập trung trên server (`data/settings.json`).</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Tên địa điểm">
                <Input
                  value={voucher.locationName}
                  onChange={(e) => setVoucher({ ...voucher, locationName: e.target.value })}
                />
              </Field>
              <Field label="Tên WiFi (SSID)">
                <Input value={voucher.ssid} onChange={(e) => setVoucher({ ...voucher, ssid: e.target.value })} />
              </Field>
              <Field label="Trang đăng nhập">
                <Input
                  value={voucher.loginUrl}
                  onChange={(e) => setVoucher({ ...voucher, loginUrl: e.target.value })}
                />
              </Field>
              <Field label="Hotline hỗ trợ">
                <Input
                  value={voucher.hotline}
                  onChange={(e) => setVoucher({ ...voucher, hotline: e.target.value })}
                />
              </Field>
              <Field label="Tài khoản mẫu">
                <Input
                  value={voucher.sampleUser}
                  onChange={(e) => setVoucher({ ...voucher, sampleUser: e.target.value })}
                />
              </Field>
              <Field label="Mật khẩu mẫu">
                <Input
                  value={voucher.samplePassword}
                  onChange={(e) => setVoucher({ ...voucher, samplePassword: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Lời chào chân trang">
              <Input
                value={voucher.footerText}
                onChange={(e) => setVoucher({ ...voucher, footerText: e.target.value })}
              />
            </Field>
            <Button type="submit" loading={saving}>
              <Save className="size-4" />
              Lưu cấu hình
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <HardDriveDownload className="size-4 text-primary" />
              Sao lưu cấu hình RouterOS
            </CardTitle>
            <CardDescription>Tạo bản sao lưu (.backup / .rsc) trực tiếp trên MikroTik và tải về máy.</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Input
              value={backupName}
              onChange={(e) => setBackupName(e.target.value)}
              placeholder="Tên file backup..."
              className="w-44"
            />
            <Button
              type="button"
              onClick={async () => {
                try {
                  await wifiApi.createRouterBackup({ name: backupName.trim() || undefined, type: 'both' });
                  toast.success('Đã tạo bản sao lưu trên Router');
                  setBackupName('');
                  load();
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Sao lưu thất bại');
                }
              }}
            >
              Tạo backup
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Tên file</TableTh>
                <TableTh>Loại</TableTh>
                <TableTh>Dung lượng</TableTh>
                <TableTh>Thời gian</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {backups.length === 0 ? (
                <TableEmpty colSpan={5} message="Chưa có file backup nào trên Router." />
              ) : (
                backupsPaging.pagedItems.map((b) => (
                  <TableRow key={b.id || b.name}>
                    <TableTd className="font-mono text-xs">{b.name}</TableTd>
                    <TableTd>
                      <Badge tone="slate">{b.type || 'backup'}</Badge>
                    </TableTd>
                    <TableTd className="tabular-nums text-xs">{formatBytes(b.size)}</TableTd>
                    <TableTd className="tabular-nums text-xs text-fg-muted">{b.creationTime || '—'}</TableTd>
                    <TableTd className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            wifiApi.downloadRouterBackup(b.name).catch((e) => toast.error(e.message))
                          }
                        >
                          <Download className="size-3.5" />
                          Tải về
                        </Button>
                        {isAdmin && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => setDeleteBackupTarget(b)}
                          >
                            <Trash2 className="size-4 text-[var(--danger-fg)]" />
                          </Button>
                        )}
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
              onPageSizeChange={backupsPaging.setPageSize}
            className="mt-3"
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteBackupTarget)}
        onClose={() => setDeleteBackupTarget(null)}
        onConfirm={async () => {
          if (!deleteBackupTarget) return;
          await wifiApi.deleteRouterBackup(deleteBackupTarget.id || deleteBackupTarget['.id']);
          toast.success('Đã xóa file backup trên Router');
          setDeleteBackupTarget(null);
          load();
        }}
        tone="danger"
        title="Xóa file backup?"
        description={`Xóa file "${deleteBackupTarget?.name ?? ''}" khỏi Router?`}
        confirmLabel="Xóa"
      />

      <ConfirmDialog
        open={Boolean(routerAction)}
        onClose={() => setRouterAction(null)}
        onConfirm={async () => {
          if (routerAction === 'reboot') await wifiApi.rebootRouter();
          else if (routerAction === 'shutdown') await wifiApi.shutdownRouter();
          toast.success(routerAction === 'reboot' ? 'Đã gửi lệnh khởi động lại Router' : 'Đã gửi lệnh tắt nguồn Router');
          setRouterAction(null);
        }}
        tone="danger"
        title={routerAction === 'reboot' ? 'Khởi động lại Router?' : 'Tắt nguồn Router?'}
        description="Mạng WiFi và kết nối Internet sẽ bị gián đoạn tạm thời."
        confirmLabel="Xác nhận"
      />
    </div>
  );
}
