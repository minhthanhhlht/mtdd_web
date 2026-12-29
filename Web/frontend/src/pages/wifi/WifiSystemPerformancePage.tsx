import { useEffect, useState } from 'react';
import { Activity, Cpu, HardDrive, Network, Pause, Play, Power, RotateCw } from 'lucide-react';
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
  SearchInput,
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
import { formatBytes, formatDuration } from '../../wifi/format';
import MetricChartCard from '../../wifi/MetricChartCard';
import { useWifiEventSource } from '../../wifi/useEventSource';

const MAX_POINTS = 30;
const emptySeries = () => Array.from({ length: MAX_POINTS }, () => 0);

function formatBps(bps: unknown) {
  const num = Number(bps || 0);
  if (!Number.isFinite(num) || num <= 0) return '0 bps';
  if (num < 1000) return `${Math.round(num)} bps`;
  if (num < 1000000) return `${(num / 1000).toFixed(1)} Kbps`;
  if (num < 1000000000) return `${(num / 1000000).toFixed(2)} Mbps`;
  return `${(num / 1000000000).toFixed(2)} Gbps`;
}

export default function WifiSystemPerformancePage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.vai_tro === 'admin';
  const [paused, setPaused] = useState(false);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [powerModal, setPowerModal] = useState<'reboot' | 'shutdown' | null>(null);

  const [cpuHistory, setCpuHistory] = useState<number[]>(emptySeries);
  const [ramHistory, setRamHistory] = useState<number[]>(emptySeries);
  const [rxHistory, setRxHistory] = useState<number[]>(emptySeries);
  const [txHistory, setTxHistory] = useState<number[]>(emptySeries);

  const { data, connected } = useWifiEventSource<Record<string, any>>(
    paused ? '/system/performance/events?interval=60000' : '/system/performance/events?interval=1500',
  );

  useEffect(() => {
    if (!data || paused) return;
    const cpuVal = Number(data.resource?.cpuLoad ?? 0);
    const ramVal = Number(data.resource?.memoryUsagePercent ?? 0);
    const rxMbps = Number(data.traffic?.totalRxRateBps ?? 0) / 1_000_000;
    const txMbps = Number(data.traffic?.totalTxRateBps ?? 0) / 1_000_000;
    setCpuHistory((prev) => [...prev.slice(1), cpuVal]);
    setRamHistory((prev) => [...prev.slice(1), ramVal]);
    setRxHistory((prev) => [...prev.slice(1), rxMbps]);
    setTxHistory((prev) => [...prev.slice(1), txMbps]);
  }, [data, paused]);

  const res = data?.resource || {};
  const traffic = data?.traffic || {};
  const interfaces: any[] = Array.isArray(data?.interfaces) ? data.interfaces : [];

  const filteredIfaces = interfaces.filter((i) => {
    if (tab === 'running' && !i.running) return false;
    if (tab === 'down' && i.running) return false;
    if (!search.trim()) return true;
    return `${i.name || ''} ${i.type || ''} ${i.comment || ''}`.toLowerCase().includes(search.toLowerCase());
  });
  const ifacesPaging = usePagination(filteredIfaces, 10);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hiệu năng hệ thống (MikroTik)"
        description="Theo dõi CPU, RAM, ổ đĩa và lưu lượng từng cổng mạng theo thời gian thực."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={connected && !paused && !data?.error ? 'success' : paused ? 'slate' : 'danger'} dot>
              {paused ? 'Tạm dừng' : connected && !data?.error ? 'Đã kết nối MikroTik' : 'Mất kết nối MikroTik'}
            </Badge>
            <Button type="button" variant="secondary" onClick={() => setPaused((p) => !p)}>
              {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
              {paused ? 'Tiếp tục' : 'Tạm dừng'}
            </Button>
            {isAdmin && (
              <>
                <Button type="button" variant="secondary" onClick={() => setPowerModal('reboot')}>
                  <RotateCw className="size-4" />
                  Reboot Router
                </Button>
                <Button type="button" variant="danger" onClick={() => setPowerModal('shutdown')}>
                  <Power className="size-4" />
                  Shutdown
                </Button>
              </>
            )}
          </div>
        }
      />

      {data?.error && <Alert tone="warning" title="Lỗi lấy dữ liệu RouterOS">{data.error}</Alert>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricChartCard
          label="CPU Load"
          value={`${res.cpuLoad ?? 0}%`}
          subValue={`${res.cpuCount || 1} core`}
          icon={<Cpu className="size-4" />}
          data={cpuHistory}
          max={100}
          tone="primary"
        />
        <MetricChartCard
          label="RAM đã dùng"
          value={`${res.memoryUsagePercent ?? 0}%`}
          subValue={res.totalMemory ? `${formatBytes(res.usedMemory)} / ${formatBytes(res.totalMemory)}` : undefined}
          icon={<HardDrive className="size-4" />}
          data={ramHistory}
          max={100}
          tone="info"
        />
        <MetricChartCard
          label="Tải xuống (RX)"
          value={formatBps(traffic.totalRxRateBps)}
          subValue={`Tổng ${formatBytes(traffic.totalRxBytes)}`}
          icon={<Activity className="size-4" />}
          data={rxHistory}
          tone="success"
        />
        <MetricChartCard
          label="Tải lên (TX)"
          value={formatBps(traffic.totalTxRateBps)}
          subValue={`Tổng ${formatBytes(traffic.totalTxBytes)}`}
          icon={<Network className="size-4" />}
          data={txHistory}
          tone="warning"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Thông số phần cứng Router</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <Progress value={Number(res.cpuLoad ?? 0)} label="CPU" showValue />
            <Progress value={Number(res.memoryUsagePercent ?? 0)} label="Bộ nhớ RAM" showValue />
            <Progress value={Number(res.hddUsagePercent ?? 0)} label="Ổ cứng / Flash" showValue />
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border text-xs text-fg-muted">
              <div>Thiết bị: <strong className="text-fg">{res.boardName || res.platform || '—'}</strong></div>
              <div>RouterOS: <strong className="text-fg">{res.version || '—'}</strong></div>
              <div>Uptime: <strong className="text-fg">{formatDuration(res.uptime)}</strong></div>
              <div>CPU: <strong className="text-fg">{res.cpuCount || 1} core • {res.cpuFrequency || '—'} MHz</strong></div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tổng quan lưu lượng</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-border">
              <span className="text-fg-muted">Tổng tải xuống</span>
              <strong className="tabular-nums">{formatBytes(traffic.totalRxBytes)}</strong>
            </div>
            <div className="flex justify-between py-2 border-b border-border">
              <span className="text-fg-muted">Tổng tải lên</span>
              <strong className="tabular-nums">{formatBytes(traffic.totalTxBytes)}</strong>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-fg-muted">Số cổng mạng đang hoạt động</span>
              <strong className="tabular-nums">
                {interfaces.filter((i) => i.running).length} / {interfaces.length}
              </strong>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Danh sách cổng mạng (Interfaces)</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              value={tab}
              onChange={setTab}
              items={[
                { value: 'all', label: `Tất cả (${interfaces.length})` },
                { value: 'running', label: 'Đang chạy' },
                { value: 'down', label: 'Ngừng' },
              ]}
            />
            <div className="w-56">
              <SearchInput value={search} onChange={setSearch} placeholder="Tìm tên cổng..." />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Tên cổng</TableTh>
                <TableTh>Loại</TableTh>
                <TableTh>Trạng thái</TableTh>
                <TableTh>RX Rate</TableTh>
                <TableTh>TX Rate</TableTh>
                <TableTh>MAC</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredIfaces.length === 0 ? (
                <TableEmpty colSpan={6} message="Không có cổng mạng nào." />
              ) : (
                ifacesPaging.pagedItems.map((i) => (
                  <TableRow key={i.id || i.name}>
                    <TableTd className="font-medium">{i.name}</TableTd>
                    <TableTd className="text-xs text-fg-muted">{i.type || '—'}</TableTd>
                    <TableTd>
                      <Badge tone={i.running ? 'success' : 'slate'}>{i.running ? 'Running' : 'Down'}</Badge>
                    </TableTd>
                    <TableTd className="tabular-nums text-xs">{formatBps(i.rxRateBps)}</TableTd>
                    <TableTd className="tabular-nums text-xs">{formatBps(i.txRateBps)}</TableTd>
                    <TableTd className="font-mono text-xs text-fg-muted">{i.macAddress || '—'}</TableTd>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pagination
            page={ifacesPaging.page}
            totalPages={ifacesPaging.totalPages}
            totalItems={ifacesPaging.totalItems}
            pageSize={ifacesPaging.pageSize}
            onChange={ifacesPaging.setPage}
              onPageSizeChange={ifacesPaging.setPageSize}
            className="mt-3"
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(powerModal)}
        onClose={() => setPowerModal(null)}
        onConfirm={async () => {
          if (powerModal === 'reboot') await wifiApi.rebootRouter();
          else if (powerModal === 'shutdown') await wifiApi.shutdownRouter();
          toast.success(powerModal === 'reboot' ? 'Đã gửi lệnh khởi động lại Router' : 'Đã gửi lệnh tắt nguồn Router');
          setPowerModal(null);
        }}
        tone="danger"
        title={powerModal === 'reboot' ? 'Khởi động lại Router MikroTik?' : 'Tắt nguồn Router MikroTik?'}
        description="Kết nối mạng sẽ gián đoạn trong khi Router thực hiện thao tác."
        confirmLabel="Xác nhận"
      />
    </div>
  );
}
