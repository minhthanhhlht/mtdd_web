import { useCallback, useEffect, useState } from 'react';
import { Activity, Layers, Radio, RefreshCw, Users } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Pagination,
  StatCard,
  Table,
  TableBody,
  TableEmpty,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  usePagination,
} from '../../components/ui';
import { wifiApi } from '../../wifi/api';
import { formatBytes, formatDuration } from '../../wifi/format';
import { useWifiEventSource } from '../../wifi/useEventSource';

export default function WifiDashboardPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { data: sseStats, connected: sseConnected } = useWifiEventSource<Record<string, any>>('/events');
  const [fallbackStats, setFallbackStats] = useState<Record<string, any> | null>(null);
  const [activeList, setActiveList] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [st, act] = await Promise.all([
        wifiApi.stats().catch((e) => {
          setError(e instanceof Error ? e.message : 'Không tải được thống kê');
          return null;
        }),
        wifiApi.active().catch(() => []),
      ]);
      if (st) {
        setFallbackStats(st);
        setError('');
      }
      setActiveList(Array.isArray(act) ? act : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      wifiApi.active().then((a) => setActiveList(Array.isArray(a) ? a : [])).catch(() => {});
    }, 15000);
    return () => clearInterval(timer);
  }, [load]);

  const s = sseStats || fallbackStats;
  const activePaging = usePagination(activeList, 10);
  const errors: string[] = [...(error ? [error] : []), ...(Array.isArray(s?.errors) ? s.errors : [])];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tổng quan Hotspot"
        description="Giám sát trạng thái người dùng, phiên đăng nhập và lưu lượng MikroTik Hotspot theo thời gian thực."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={sseConnected ? 'success' : 'slate'} dot>
              {sseConnected ? 'SSE Live' : 'Đang kết nối SSE'}
            </Badge>
            <Button type="button" variant="secondary" onClick={load} loading={loading}>
              <RefreshCw className="size-4" />
              Làm mới
            </Button>
          </div>
        }
      />

      {errors.length > 0 && (
        <Alert tone="warning" title="Lưu ý kết nối MikroTik REST API">
          <ul className="list-disc pl-4 mt-1 space-y-0.5 text-xs">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Tổng tài khoản WiFi"
          value={s?.users ?? '—'}
          icon={<Users className="size-4" />}
        />
        <StatCard
          label="Phiên đang hoạt động"
          value={s?.active ?? activeList.length}
          icon={<Radio className="size-4" />}
        />
        <StatCard
          label="Số gói cước (Profile)"
          value={Array.isArray(s?.profiles) ? s.profiles.length : '—'}
          icon={<Layers className="size-4" />}
        />
        <StatCard
          label="Tổng lưu lượng"
          value={s?.totalBytes !== undefined ? formatBytes(s.totalBytes) : '—'}
          icon={<Activity className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>Phiên đang hoạt động ({activeList.length})</CardTitle>
          <Button type="button" size="sm" variant="secondary" onClick={() => onNavigate('/wifi/sessions')}>
            Xem tất cả phiên
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Tài khoản</TableTh>
                <TableTh>Địa chỉ IP</TableTh>
                <TableTh>MAC</TableTh>
                <TableTh>Uptime</TableTh>
                <TableTh>Tải xuống / Lên</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {activeList.length === 0 ? (
                <TableEmpty colSpan={5} message="Hiện chưa có phiên Hotspot nào đang hoạt động." />
              ) : (
                activePaging.pagedItems.map((item, idx) => (
                  <TableRow key={item['.id'] || idx}>
                    <TableTd className="font-medium">{item.user || '—'}</TableTd>
                    <TableTd className="font-mono text-xs">{item.address || item.ip || '—'}</TableTd>
                    <TableTd className="font-mono text-xs text-fg-muted">
                      {item['mac-address'] || item.mac || '—'}
                    </TableTd>
                    <TableTd className="tabular-nums text-xs">{formatDuration(item.uptime)}</TableTd>
                    <TableTd className="tabular-nums text-xs">
                      {formatBytes(item['bytes-out'] ?? item.bytesOut)} /{' '}
                      {formatBytes(item['bytes-in'] ?? item.bytesIn)}
                    </TableTd>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pagination
            page={activePaging.page}
            totalPages={activePaging.totalPages}
            totalItems={activePaging.totalItems}
            pageSize={activePaging.pageSize}
            onChange={activePaging.setPage}
              onPageSizeChange={activePaging.setPageSize}
            className="mt-3"
          />
        </CardContent>
      </Card>
    </div>
  );
}
