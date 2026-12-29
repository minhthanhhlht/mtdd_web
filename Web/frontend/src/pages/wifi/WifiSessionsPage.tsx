import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Trash2, Unlink } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  PageHeader,
  Pagination,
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
import { wifiApi } from '../../wifi/api';
import { formatBytes, formatDuration } from '../../wifi/format';

export default function WifiSessionsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('active');
  const [sessions, setSessions] = useState<any[]>([]);
  const [hosts, setHosts] = useState<any[]>([]);
  const [leases, setLeases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    run: () => Promise<void>;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [a, h, l] = await Promise.all([
        wifiApi.active().catch(() => []),
        wifiApi.hosts().catch(() => []),
        wifiApi.dhcpLeases().catch(() => []),
      ]);
      setSessions(Array.isArray(a) ? a : []);
      setHosts(Array.isArray(h) ? h : []);
      setLeases(Array.isArray(l) ? l : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [load]);

  const needle = q.trim().toLowerCase();
  const filteredSessions = useMemo(
    () =>
      needle
        ? sessions.filter((s) => JSON.stringify(s).toLowerCase().includes(needle))
        : sessions,
    [sessions, needle],
  );
  const filteredHosts = useMemo(
    () => (needle ? hosts.filter((h) => JSON.stringify(h).toLowerCase().includes(needle)) : hosts),
    [hosts, needle],
  );
  const filteredLeases = useMemo(
    () => (needle ? leases.filter((l) => JSON.stringify(l).toLowerCase().includes(needle)) : leases),
    [leases, needle],
  );
  const sessionsPaging = usePagination(filteredSessions, 10);
  const hostsPaging = usePagination(filteredHosts, 10);
  const leasesPaging = usePagination(filteredLeases, 10);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Phiên hoạt động & Thiết bị kết nối"
        description="Theo dõi phiên đăng nhập Hotspot, danh sách thiết bị (Hosts) và cấp phát DHCP."
        actions={
          <Button type="button" variant="secondary" onClick={load} loading={loading}>
            <RefreshCw className="size-4" />
            Làm mới
          </Button>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'active', label: `Phiên đăng nhập (${sessions.length})` },
          { value: 'hosts', label: `Thiết bị (Hosts) (${hosts.length})` },
          { value: 'leases', label: `DHCP Leases (${leases.length})` },
        ]}
      />

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="max-w-sm">
            <SearchInput value={q} onChange={setQ} placeholder="Tìm IP, MAC, tên thiết bị..." />
          </div>

          {tab === 'active' && (
            <>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableTh>Tài khoản</TableTh>
                    <TableTh>IP</TableTh>
                    <TableTh>MAC</TableTh>
                    <TableTh>Uptime</TableTh>
                    <TableTh>Lưu lượng</TableTh>
                    <TableTh className="text-right">Thao tác</TableTh>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredSessions.length === 0 ? (
                    <TableEmpty colSpan={6} message="Không có phiên đăng nhập nào." />
                  ) : (
                    sessionsPaging.pagedItems.map((s) => (
                      <TableRow key={s['.id']}>
                        <TableTd className="font-medium">{s.user || '—'}</TableTd>
                        <TableTd className="font-mono text-xs">{s.address || s.ip || '—'}</TableTd>
                        <TableTd className="font-mono text-xs text-fg-muted">{s['mac-address'] || s.mac || '—'}</TableTd>
                        <TableTd className="tabular-nums text-xs">{formatDuration(s.uptime)}</TableTd>
                        <TableTd className="tabular-nums text-xs">
                          {formatBytes(s['bytes-out'] ?? s.bytesOut)} / {formatBytes(s['bytes-in'] ?? s.bytesIn)}
                        </TableTd>
                        <TableTd className="text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant="danger"
                            onClick={() =>
                              setConfirmAction({
                                title: 'Ngắt phiên đăng nhập?',
                                description: `Ngắt kết nối của ${s.user} (${s.address || s.ip})?`,
                                run: async () => {
                                  await wifiApi.disconnect(s['.id']);
                                  toast.success(`Đã ngắt phiên ${s.user}`);
                                  load();
                                },
                              })
                            }
                          >
                            <Unlink className="size-3.5" />
                            Ngắt phiên
                          </Button>
                        </TableTd>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              <Pagination
                page={sessionsPaging.page}
                totalPages={sessionsPaging.totalPages}
                totalItems={sessionsPaging.totalItems}
                pageSize={sessionsPaging.pageSize}
                onChange={sessionsPaging.setPage}
              onPageSizeChange={sessionsPaging.setPageSize}
              />
            </>
          )}

          {tab === 'hosts' && (
            <>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableTh>Tên thiết bị</TableTh>
                    <TableTh>IP</TableTh>
                    <TableTh>MAC</TableTh>
                    <TableTh>Trạng thái</TableTh>
                    <TableTh className="text-right">Thao tác</TableTh>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredHosts.length === 0 ? (
                    <TableEmpty colSpan={5} message="Không có thiết bị nào." />
                  ) : (
                    hostsPaging.pagedItems.map((h) => (
                      <TableRow key={h.id || h['.id']}>
                        <TableTd className="font-medium">{h.hostName || h.comment || '—'}</TableTd>
                        <TableTd className="font-mono text-xs">{h.ipAddress || h.address || '—'}</TableTd>
                        <TableTd className="font-mono text-xs text-fg-muted">{h.macAddress || h['mac-address'] || '—'}</TableTd>
                        <TableTd>
                          <Badge tone={h.authorized ? 'success' : 'slate'}>
                            {h.authorized ? 'Đã xác thực' : h.bypassed ? 'Bypassed' : 'Chờ xác thực'}
                          </Badge>
                        </TableTd>
                        <TableTd className="text-right">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() =>
                              setConfirmAction({
                                title: 'Xóa Host?',
                                description: `Xóa thiết bị ${h.hostName || h.macAddress}?`,
                                run: async () => {
                                  await wifiApi.deleteHost(h.id || h['.id']);
                                  toast.success('Đã xóa thiết bị');
                                  load();
                                },
                              })
                            }
                          >
                            <Trash2 className="size-4 text-[var(--danger-fg)]" />
                          </Button>
                        </TableTd>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              <Pagination
                page={hostsPaging.page}
                totalPages={hostsPaging.totalPages}
                totalItems={hostsPaging.totalItems}
                pageSize={hostsPaging.pageSize}
                onChange={hostsPaging.setPage}
              onPageSizeChange={hostsPaging.setPageSize}
              />
            </>
          )}

          {tab === 'leases' && (
            <>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableTh>Tên thiết bị</TableTh>
                    <TableTh>IP</TableTh>
                    <TableTh>MAC</TableTh>
                    <TableTh>Loại</TableTh>
                    <TableTh>Trạng thái</TableTh>
                    <TableTh className="text-right">Thao tác</TableTh>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredLeases.length === 0 ? (
                    <TableEmpty colSpan={6} message="Không có DHCP Lease nào." />
                  ) : (
                    leasesPaging.pagedItems.map((l) => (
                      <TableRow key={l.id || l['.id']}>
                        <TableTd className="font-medium">{l.hostName || l.comment || '—'}</TableTd>
                        <TableTd className="font-mono text-xs">{l.ipAddress || l.address || '—'}</TableTd>
                        <TableTd className="font-mono text-xs text-fg-muted">{l.macAddress || l['mac-address'] || '—'}</TableTd>
                        <TableTd>
                          <Badge tone={l.dynamic ? 'slate' : 'info'}>{l.dynamic ? 'Dynamic' : 'Static'}</Badge>
                        </TableTd>
                        <TableTd className="text-xs">{l.status || 'bound'}</TableTd>
                        <TableTd className="text-right">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() =>
                              setConfirmAction({
                                title: 'Thu hồi DHCP Lease?',
                                description: `Thu hồi IP ${l.ipAddress || l.address}?`,
                                run: async () => {
                                  await wifiApi.deleteDhcpLease(l.id || l['.id']);
                                  toast.success('Đã thu hồi IP');
                                  load();
                                },
                              })
                            }
                          >
                            <Trash2 className="size-4 text-[var(--danger-fg)]" />
                          </Button>
                        </TableTd>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              <Pagination
                page={leasesPaging.page}
                totalPages={leasesPaging.totalPages}
                totalItems={leasesPaging.totalItems}
                pageSize={leasesPaging.pageSize}
                onChange={leasesPaging.setPage}
              onPageSizeChange={leasesPaging.setPageSize}
              />
            </>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return;
          try {
            await confirmAction.run();
            setConfirmAction(null);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Thao tác thất bại');
          }
        }}
        tone="danger"
        title={confirmAction?.title ?? ''}
        description={confirmAction?.description ?? ''}
        confirmLabel="Xác nhận"
      />
    </div>
  );
}
