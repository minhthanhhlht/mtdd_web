import { useCallback, useEffect, useState } from 'react';
import { Cpu, HardDrive, Home, Play, RefreshCw, RotateCw, Square } from 'lucide-react';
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
  Progress,
  SearchInput,
  Select,
  StatCard,
  Table,
  TableBody,
  TableEmpty,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  useToast,
} from '../../components/ui';
import { wifiApi } from '../../wifi/api';
import { formatBytes } from '../../wifi/format';
import MetricChartCard from '../../wifi/MetricChartCard';
import { useWifiEventSource } from '../../wifi/useEventSource';

const MAX_POINTS = 30;
const emptySeries = () => Array.from({ length: MAX_POINTS }, () => 0);

export default function WifiHassPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const toast = useToast();
  const { data: liveData } = useWifiEventSource<Record<string, any>>('/hass/events?interval=2000');
  const [fallback, setFallback] = useState<Record<string, any> | null>(null);
  const [mode, setMode] = useState('auto');
  const [search, setSearch] = useState('');
  const [coreAction, setCoreAction] = useState<string | null>(null);
  const [cpuHistory, setCpuHistory] = useState<number[]>(emptySeries);
  const [memHistory, setMemHistory] = useState<number[]>(emptySeries);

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
  const core = data?.core || {};

  useEffect(() => {
    if (!data) return;
    setCpuHistory((prev) => [...prev.slice(1), Number(data.host?.cpuPercent ?? data.core?.cpuPercent ?? 0)]);
    setMemHistory((prev) => [...prev.slice(1), Number(data.host?.memoryPercent ?? data.core?.memoryPercent ?? 0)]);
  }, [data]);
  const addons: any[] = Array.isArray(data?.addons) ? data.addons : [];
  const filteredAddons = addons.filter((a) =>
    !search.trim() ? true : `${a.name || ''} ${a.slug || ''}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Home Assistant OS"
        description="Giám sát hiệu năng HassOS, Core và các Add-on đang chạy."
        actions={
          <div className="flex flex-wrap items-center gap-2">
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
          label="CPU"
          value={`${host.cpuPercent ?? core.cpuPercent ?? 0}%`}
          icon={<Cpu className="size-4" />}
          data={cpuHistory}
          max={100}
          tone="primary"
        />
        <MetricChartCard
          label="RAM"
          value={`${host.memoryPercent ?? core.memoryPercent ?? 0}%`}
          icon={<HardDrive className="size-4" />}
          data={memHistory}
          max={100}
          tone="info"
        />
        <StatCard label="Core Version" value={core.version || '—'} icon={<Home className="size-4" />} />
        <StatCard
          label="Add-ons hoạt động"
          value={`${addons.filter((a) => a.state === 'started').length} / ${addons.length}`}
          icon={<Home className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tài nguyên hệ thống HassOS</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Progress value={Number(host.cpuPercent ?? core.cpuPercent ?? 0)} label="CPU" showValue />
          <Progress value={Number(host.memoryPercent ?? core.memoryPercent ?? 0)} label="RAM" showValue />
          <Progress
            value={Number(host.diskPercent ?? 0)}
            label={`Ổ đĩa (${formatBytes(host.diskUsedBytes)} / ${formatBytes(host.diskTotalBytes)})`}
            showValue
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Add-ons ({filteredAddons.length})</CardTitle>
          <div className="w-60">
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
                <TableEmpty colSpan={4} message="Chưa có Add-on nào." />
              ) : (
                filteredAddons.map((a) => (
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
