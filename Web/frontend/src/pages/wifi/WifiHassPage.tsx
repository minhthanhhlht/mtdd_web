import { useCallback, useEffect, useState } from 'react';
import { Activity, Cpu, HardDrive, Home, Network, RefreshCw, RotateCw, Play, Square } from 'lucide-react';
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
import { wifiApi } from '../../wifi/api';
import { formatBitrate, formatBytes, formatDuration } from '../../wifi/format';
import MetricChartCard from '../../wifi/MetricChartCard';
import { useWifiEventSource } from '../../wifi/useEventSource';

const MAX_POINTS = 30;
const emptySeries = () => Array.from({ length: MAX_POINTS }, () => 0);

export default function WifiHassPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const toast = useToast();
  const { data: liveData, connected: sseConnected } = useWifiEventSource<Record<string, any>>('/hass/events?interval=2000');
  const [fallback, setFallback] = useState<Record<string, any> | null>(null);
  const [mode, setMode] = useState('auto');
  const [search, setSearch] = useState('');
  const [coreAction, setCoreAction] = useState<string | null>(null);
  const [cpuHistory, setCpuHistory] = useState<number[]>(emptySeries);
  const [memHistory, setMemHistory] = useState<number[]>(emptySeries);
  const [rxHistory, setRxHistory] = useState<number[]>(emptySeries);
  const [txHistory, setTxHistory] = useState<number[]>(emptySeries);

  const load = useCallback(async () => {
    try {
      const [sum, cfg] = await Promise.all([
        wifiApi.hassSummary(),
        wifiApi.hassConfig().catch(() => null),
      ]);
      setFallback(sum);
      if (cfg?.mode) setMode(cfg.mode);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const data = liveData || fallback;
  const host = data?.host || {};
  const telemetry = data?.telemetry || {};
  const cpuPct = Number(telemetry?.cpu?.usagePercent ?? host.cpuPercent ?? 0);
  const memPct = Number(telemetry?.memory?.percentage ?? host.memoryPercent ?? 0);
  const diskPct = Number(telemetry?.disk?.percentage ?? host.diskPercent ?? 0);
  const rxMbps = Number(telemetry?.network?.rxMbps ?? 0);
  const txMbps = Number(telemetry?.network?.txMbps ?? 0);
  const isConnected = data?.status === 'connected' || (sseConnected && !data?.error);

  useEffect(() => {
    if (!data) return;
    setCpuHistory((prev) => [...prev.slice(1), cpuPct]);
    setMemHistory((prev) => [...prev.slice(1), memPct]);
    setRxHistory((prev) => [...prev.slice(1), rxMbps]);
    setTxHistory((prev) => [...prev.slice(1), txMbps]);
  }, [data, cpuPct, memPct, rxMbps, txMbps]);

  const addons: any[] = Array.isArray(data?.addons) ? data.addons : [];
  const filteredAddons = addons.filter((a) =>
    !search.trim() ? true : `${a.name || ''} ${a.slug || ''}`.toLowerCase().includes(search.toLowerCase()),
  );
  const addonsPaging = usePagination(filteredAddons, 10);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Home Assistant OS"
        description="Giám sát hiệu năng HassOS, Core và các Add-on đang chạy."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={isConnected ? 'success' : 'danger'} dot>
              {isConnected
                ? data?.mode === 'mock'
                  ? 'HASS Demo (Mock)'
                  : 'Đã kết nối HASS'
                : 'Mất kết nối HASS'}
            </Badge>
            <div className="w-36">
              <Select
                value={mode}
                onChange={async (v) => {
                  await wifiApi.setHassMode(v);
                  setMode(v);
                  toast.success(`Đã chuyển chế độ HASS: ${v}`);
                  load();
                }}
                options={[
                  { value: 'auto', label: 'Auto' },
                  { value: 'real', label: 'Real-time' },
                  { value: 'mock', label: 'Mock Demo' },
                ]}
              />
            </div>
            <Button type="button" variant="secondary" onClick={() => onNavigate('/wifi/hass/smart-home')}>
              <Home className="size-4" />
              Smart Home
            </Button>
            <Button type="button" variant="secondary" onClick={load}>
              <RefreshCw className="size-4" />
              Làm mới
            </Button>
            <Button type="button" variant="secondary" onClick={() => setCoreAction('restart')}>
              <RotateCw className="size-4" />
              Restart Core
            </Button>
          </div>
        }
      />

      {data?.error && <Alert tone="warning" title="Thông báo Home Assistant">{data.error}</Alert>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricChartCard
          label="CPU HassOS"
          value={`${cpuPct}%`}
          subValue={
            telemetry?.cpu?.temperatureC !== undefined
              ? `${telemetry.cpu.cores || host.cpuCores || 1} core • ${telemetry.cpu.temperatureC}°C`
              : `${telemetry?.cpu?.cores || host.cpuCores || 1} core`
          }
          icon={<Cpu className="size-4" />}
          data={cpuHistory}
          max={100}
          tone="primary"
        />
        <MetricChartCard
          label="RAM HassOS"
          value={`${memPct}%`}
          subValue={
            telemetry?.memory?.totalBytes
              ? `${formatBytes(telemetry.memory.usedBytes)} / ${formatBytes(telemetry.memory.totalBytes)}`
              : undefined
          }
          icon={<HardDrive className="size-4" />}
          data={memHistory}
          max={100}
          tone="info"
        />
        <MetricChartCard
          label="Mạng RX"
          value={formatBitrate(rxMbps)}
          subValue={host.coreVersion || undefined}
          icon={<Activity className="size-4" />}
          data={rxHistory}
          tone="success"
        />
        <MetricChartCard
          label="Mạng TX"
          value={formatBitrate(txMbps)}
          subValue={host.componentsCount ? `${host.componentsCount} integrations` : undefined}
          icon={<Network className="size-4" />}
          data={txHistory}
          tone="warning"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Thông tin máy chủ: {host.hostname || 'Home Assistant'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Progress value={cpuPct} label="CPU" showValue />
          <Progress
            value={memPct}
            label={
              telemetry?.memory?.totalBytes
                ? `RAM (${formatBytes(telemetry.memory.usedBytes)} / ${formatBytes(telemetry.memory.totalBytes)})`
                : 'RAM'
            }
            showValue
          />
          <Progress
            value={diskPct}
            label={
              telemetry?.disk?.totalBytes
                ? `Ổ đĩa (${formatBytes(telemetry.disk.usedBytes)} / ${formatBytes(telemetry.disk.totalBytes)})`
                : 'Ổ đĩa'
            }
            showValue
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border text-xs text-fg-muted">
            <div>Hệ điều hành: <strong className="text-fg">{host.operatingSystem || '—'}</strong></div>
            <div>Core: <strong className="text-fg">{host.coreVersion || '—'}</strong></div>
            <div>IP: <strong className="text-fg font-mono">{host.ipAddress || '—'}</strong></div>
            <div>Uptime: <strong className="text-fg">{formatDuration(host.uptimeSeconds)}</strong></div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Add-ons ({filteredAddons.length})</CardTitle>
          <div className="w-full sm:w-60">
            <SearchInput value={search} onChange={setSearch} placeholder="Tìm Add-on..." />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Tên Add-on</TableTh>
                <TableTh>Phiên bản</TableTh>
                <TableTh>Trạng thái</TableTh>
                <TableTh className="text-right">Điều khiển</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredAddons.length === 0 ? (
                <TableEmpty colSpan={4} message="Không có Add-on hoặc token HASS không dùng Supervisor Add-ons API." />
              ) : (
                addonsPaging.pagedItems.map((a) => (
                  <TableRow key={a.slug || a.name}>
                    <TableTd className="font-medium">{a.name}</TableTd>
                    <TableTd className="font-mono text-xs">{a.version || '—'}</TableTd>
                    <TableTd>
                      <Badge tone={a.state === 'started' ? 'success' : 'slate'}>{a.state || 'stopped'}</Badge>
                    </TableTd>
                    <TableTd className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {a.state !== 'started' ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={async () => {
                              await wifiApi.hassAddonAction(a.slug, 'start');
                              toast.success(`Đã bật ${a.name}`);
                              load();
                            }}
                          >
                            <Play className="size-4 text-[var(--success-fg)]" />
                          </Button>
                        ) : (
                          <>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={async () => {
                                await wifiApi.hassAddonAction(a.slug, 'restart');
                                toast.success(`Đã khởi động lại ${a.name}`);
                                load();
                              }}
                            >
                              <RotateCw className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={async () => {
                                await wifiApi.hassAddonAction(a.slug, 'stop');
                                toast.success(`Đã tắt ${a.name}`);
                                load();
                              }}
                            >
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
            page={addonsPaging.page}
            totalPages={addonsPaging.totalPages}
            totalItems={addonsPaging.totalItems}
            pageSize={addonsPaging.pageSize}
            onChange={addonsPaging.setPage}
              onPageSizeChange={addonsPaging.setPageSize}
            className="mt-3"
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(coreAction)}
        onClose={() => setCoreAction(null)}
        onConfirm={async () => {
          if (coreAction) await wifiApi.hassCoreAction(coreAction);
          toast.success('Đã gửi lệnh Restart Home Assistant Core');
          setCoreAction(null);
        }}
        tone="danger"
        title="Khởi động lại Home Assistant Core?"
        description="Giao diện và automation sẽ tạm gián đoạn vài chục giây."
        confirmLabel="Khởi động lại"
      />
    </div>
  );
}
