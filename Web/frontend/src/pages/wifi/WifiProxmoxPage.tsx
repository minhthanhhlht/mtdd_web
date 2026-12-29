import { useCallback, useEffect, useState } from 'react';
import { Cpu, HardDrive, Play, Power, RefreshCw, RotateCw, Server, Square } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  PageHeader,
  Pagination,
  Progress,
  Select,
  Table,
  TableBody,
  TableEmpty,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  Tabs,
  usePagination,
  useToast,
} from '../../components/ui';
import { useAuth } from '../../components/AuthContext';
import { wifiApi } from '../../wifi/api';
import { formatBitrate, formatBytes, formatDuration } from '../../wifi/format';
import MetricChartCard from '../../wifi/MetricChartCard';
import { useWifiEventSource } from '../../wifi/useEventSource';

const MAX_POINTS = 30;
const emptySeries = () => Array.from({ length: MAX_POINTS }, () => 0);

export default function WifiProxmoxPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.vai_tro === 'admin';

  const { data: liveData } = useWifiEventSource<Record<string, any>>('/proxmox/events?interval=2000');
  const [fallback, setFallback] = useState<Record<string, any> | null>(null);
  const [mode, setMode] = useState('auto');
  const [guestTab, setGuestTab] = useState('all');
  const [tasks, setTasks] = useState<any[]>([]);
  const [nodeAction, setNodeAction] = useState<'reboot' | 'shutdown' | null>(null);
  const [cpuHistory, setCpuHistory] = useState<number[]>(emptySeries);
  const [memHistory, setMemHistory] = useState<number[]>(emptySeries);
  const [rxHistory, setRxHistory] = useState<number[]>(emptySeries);
  const [txHistory, setTxHistory] = useState<number[]>(emptySeries);

  const load = useCallback(async () => {
    try {
      const [sum, cfg, t] = await Promise.all([
        wifiApi.proxmoxSummary(),
        wifiApi.proxmoxConfig().catch(() => null),
        wifiApi.proxmoxTasks(20).catch(() => []),
      ]);
      setFallback(sum);
      if (cfg?.mode) setMode(cfg.mode);
      setTasks(Array.isArray(t) ? t : []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const data = liveData || fallback;
  const node = data?.node || {};
  const mem = node?.memory || {};
  const swap = node?.swap || {};
  const disk = node?.rootFs || node?.rootfs || {};
  const sensors = node?.sensors || data?.sensors || {};

  useEffect(() => {
    if (!data) return;
    setCpuHistory((prev) => [...prev.slice(1), Number(data.node?.cpuPercentage ?? 0)]);
    setMemHistory((prev) => [...prev.slice(1), Number(data.node?.memory?.percentage ?? 0)]);
    setRxHistory((prev) => [...prev.slice(1), Number(data.traffic?.rxMbps ?? 0)]);
    setTxHistory((prev) => [...prev.slice(1), Number(data.traffic?.txMbps ?? 0)]);
  }, [data]);
  const guests: any[] = Array.isArray(data?.guests) ? data.guests : [];
  const filteredGuests = guests.filter((g) => guestTab === 'all' || g.type === guestTab);
  const guestsPaging = usePagination(filteredGuests, 10);
  const tasksPaging = usePagination(tasks, 10);

  const handleGuestAction = async (g: any, action: string) => {
    try {
      await wifiApi.proxmoxGuestAction(g.type, g.vmid, action);
      toast.success(`Đã gửi lệnh ${action} tới ${g.name || g.vmid}`);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Thao tác thất bại');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Proxmox VE Hypervisor"
        description="Giám sát tài nguyên Node vật lý, điều khiển VM/LXC và nhật ký tác vụ."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={data && !data.error ? 'success' : 'danger'} dot>
              {data && !data.error
                ? data.mode === 'mock'
                  ? 'Proxmox Demo (Mock)'
                  : 'Đã kết nối Proxmox'
                : 'Mất kết nối Proxmox'}
            </Badge>
            <div className="w-36">
              <Select
                value={mode}
                onChange={async (v) => {
                  await wifiApi.setProxmoxMode(v);
                  setMode(v);
                  toast.success(`Đã chuyển chế độ Proxmox: ${v}`);
                  load();
                }}
                options={[
                  { value: 'auto', label: 'Auto' },
                  { value: 'real', label: 'Real-time' },
                  { value: 'mock', label: 'Mock Demo' },
                ]}
              />
            </div>
            <Button type="button" variant="secondary" onClick={load}>
              <RefreshCw className="size-4" />
              Làm mới
            </Button>
            {isAdmin && (
              <>
                <Button type="button" variant="secondary" onClick={() => setNodeAction('reboot')}>
                  <RotateCw className="size-4" />
                  Reboot Node
                </Button>
                <Button type="button" variant="danger" onClick={() => setNodeAction('shutdown')}>
                  <Power className="size-4" />
                  Shutdown
                </Button>
              </>
            )}
          </div>
        }
      />

      {data?.error && <Alert tone="warning" title="Thông báo Proxmox">{data.error}</Alert>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricChartCard
          label="CPU Node"
          value={`${node.cpuPercentage ?? 0}%`}
          icon={<Cpu className="size-4" />}
          data={cpuHistory}
          max={100}
          tone="primary"
        />
        <MetricChartCard
          label="RAM Node"
          value={`${mem.percentage ?? 0}%`}
          subValue={mem.total ? `${formatBytes(mem.used)} / ${formatBytes(mem.total)}` : undefined}
          icon={<HardDrive className="size-4" />}
          data={memHistory}
          max={100}
          tone="info"
        />
        <MetricChartCard
          label="Lưu lượng RX"
          value={formatBitrate(data?.traffic?.rxMbps)}
          icon={<Server className="size-4" />}
          data={rxHistory}
          tone="success"
        />
        <MetricChartCard
          label="Lưu lượng TX"
          value={formatBitrate(data?.traffic?.txMbps)}
          subValue={`${guests.filter((g) => g.status === 'running').length}/${guests.length} đang chạy`}
          icon={<Server className="size-4" />}
          data={txHistory}
          tone="warning"
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Tài nguyên Node: {node.node || node.name || 'pve'}</CardTitle>
          {sensors.cpuTemp !== undefined && (
            <span className="text-xs text-fg-muted tabular-nums">
              Nhiệt độ CPU: <strong className="text-fg">{sensors.cpuTemp}°C</strong>
              {sensors.fanSpeed ? ` • Quạt: ${sensors.fanSpeed} RPM` : ''}
            </span>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          <Progress value={Number(node.cpuPercentage ?? 0)} label="CPU" showValue />
          <Progress
            value={Number(mem.percentage ?? 0)}
            label={`RAM (${formatBytes(mem.used)} / ${formatBytes(mem.total)})`}
            showValue
          />
          <Progress
            value={Number(swap.percentage ?? 0)}
            label={`Swap (${formatBytes(swap.used)} / ${formatBytes(swap.total)})`}
            showValue
          />
          <Progress
            value={Number(disk.percentage ?? 0)}
            label={`Rootfs (${formatBytes(disk.used)} / ${formatBytes(disk.total)})`}
            showValue
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-border text-xs text-fg-muted">
            <div className="truncate" title={node.cpuModel}>
              CPU: <strong className="text-fg">{node.cpuModel || '—'}</strong>
            </div>
            <div>
              Cores/Threads: <strong className="text-fg">{node.cores || '—'}C / {node.threads || '—'}T</strong>
            </div>
            <div>
              Load Avg: <strong className="text-fg tabular-nums">{Array.isArray(node.loadAverage) ? node.loadAverage.join(', ') : '—'}</strong>
            </div>
            <div>
              Uptime: <strong className="text-fg">{formatDuration(node.uptimeSeconds ?? node.uptime)}</strong>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle>Danh sách VM & LXC ({filteredGuests.length})</CardTitle>
            <Tabs
              value={guestTab}
              onChange={setGuestTab}
              items={[
                { value: 'all', label: 'Tất cả' },
                { value: 'qemu', label: 'VM (QEMU)' },
                { value: 'lxc', label: 'Container (LXC)' },
              ]}
            />
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => onNavigate('/wifi/proxmox/vms')}>
              Quản lý VM
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => onNavigate('/wifi/proxmox/lxcs')}>
              Quản lý LXC
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>VMID</TableTh>
                <TableTh>Tên</TableTh>
                <TableTh>Loại</TableTh>
                <TableTh>Trạng thái</TableTh>
                <TableTh>CPU</TableTh>
                <TableTh>RAM</TableTh>
                <TableTh className="text-right">Điều khiển</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredGuests.length === 0 ? (
                <TableEmpty colSpan={7} message="Chưa có máy ảo hoặc container nào." />
              ) : (
                guestsPaging.pagedItems.map((g) => (
                  <TableRow key={`${g.type}-${g.vmid}`}>
                    <TableTd className="font-mono text-xs">{g.vmid}</TableTd>
                    <TableTd className="font-medium">{g.name || `Guest-${g.vmid}`}</TableTd>
                    <TableTd>
                      <Badge tone="info">{String(g.type).toUpperCase()}</Badge>
                    </TableTd>
                    <TableTd>
                      <Badge tone={g.status === 'running' ? 'success' : 'slate'}>{g.status}</Badge>
                    </TableTd>
                    <TableTd className="tabular-nums text-xs">
                      {((Number(g.cpuUsage ?? 0) * 100) || Number(g.cpuPercentage ?? 0)).toFixed(1)}%
                    </TableTd>
                    <TableTd className="tabular-nums text-xs">
                      {formatBytes(g.mem)} / {formatBytes(g.maxmem)}
                    </TableTd>
                    <TableTd className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {g.status !== 'running' ? (
                          <Button type="button" size="icon" variant="ghost" title="Khởi động" onClick={() => handleGuestAction(g, 'start')}>
                            <Play className="size-4 text-[var(--success-fg)]" />
                          </Button>
                        ) : (
                          <>
                            <Button type="button" size="icon" variant="ghost" title="Khởi động lại" onClick={() => handleGuestAction(g, 'reboot')}>
                              <RotateCw className="size-4" />
                            </Button>
                            <Button type="button" size="icon" variant="ghost" title="Tắt (Shutdown)" onClick={() => handleGuestAction(g, 'shutdown')}>
                              <Square className="size-4 text-[var(--danger-fg)]" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableTd>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pagination
            page={guestsPaging.page}
            totalPages={guestsPaging.totalPages}
            totalItems={guestsPaging.totalItems}
            pageSize={guestsPaging.pageSize}
            onChange={guestsPaging.setPage}
              onPageSizeChange={guestsPaging.setPageSize}
            className="mt-3"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nhật ký tác vụ gần đây ({tasks.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Loại</TableTh>
                <TableTh>ID</TableTh>
                <TableTh>Người dùng</TableTh>
                <TableTh>Trạng thái</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {tasks.length === 0 ? (
                <TableEmpty colSpan={4} message="Chưa có tác vụ nào." />
              ) : (
                tasksPaging.pagedItems.map((t, idx) => (
                  <TableRow key={t.upid || idx}>
                    <TableTd className="font-medium text-xs">{t.type || '—'}</TableTd>
                    <TableTd className="font-mono text-xs">{t.id || '—'}</TableTd>
                    <TableTd className="text-xs">{t.user || '—'}</TableTd>
                    <TableTd>
                      <Badge tone={t.status === 'OK' ? 'success' : 'slate'}>{t.status || 'running'}</Badge>
                    </TableTd>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pagination
            page={tasksPaging.page}
            totalPages={tasksPaging.totalPages}
            totalItems={tasksPaging.totalItems}
            pageSize={tasksPaging.pageSize}
            onChange={tasksPaging.setPage}
              onPageSizeChange={tasksPaging.setPageSize}
            className="mt-3"
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(nodeAction)}
        onClose={() => setNodeAction(null)}
        onConfirm={async () => {
          if (nodeAction) await wifiApi.proxmoxNodeAction(nodeAction);
          toast.success(`Đã gửi lệnh ${nodeAction} tới Proxmox Node`);
          setNodeAction(null);
        }}
        tone="danger"
        title={nodeAction === 'reboot' ? 'Khởi động lại Proxmox Node?' : 'Tắt nguồn Proxmox Node?'}
        description="Toàn bộ VM và Container đang chạy trên Node này sẽ ngừng hoạt động."
        confirmLabel="Xác nhận"
      />
    </div>
  );
}
