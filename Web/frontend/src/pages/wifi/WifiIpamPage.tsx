import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Dialog,
  Field,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Table,
  TableBody,
  TableEmpty,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  Tabs,
  Textarea,
  usePagination,
  useToast,
} from '../../components/ui';
import { wifiApi } from '../../wifi/api';

const ZONE_OPTIONS = [
  { value: 'infra', label: 'Hạ tầng mạng (.1 – .19)' },
  { value: 'server', label: 'Máy chủ ảo hóa (.20 – .49)' },
  { value: 'iot', label: 'IoT & Thiết bị tĩnh (.50 – .149)' },
  { value: 'dhcp', label: 'DHCP cấp động (.150 – .254)' },
];

const PARTITIONS = [
  { id: 'infra', name: 'Hạ Tầng Mạng', range: '192.168.20.1 – 192.168.20.19', total: 19, type: 'Static', devices: 'Router, Switch, Access Point, Zigbee Gateway' },
  { id: 'server', name: 'Máy Chủ & Ảo Hóa', range: '192.168.20.20 – 192.168.20.49', total: 30, type: 'Static', devices: 'Proxmox VE, Home Assistant, OLLAMA, NAS' },
  { id: 'iot', name: 'IoT & Thiết Bị Tĩnh', range: '192.168.20.50 – 192.168.20.149', total: 100, type: 'DHCP Static Lease', devices: 'Camera RTSP, Cảm biến, Công tắc, ESPHome' },
  { id: 'dhcp', name: 'Thiết Bị Khách & Động', range: '192.168.20.150 – 192.168.20.254', total: 105, type: 'Dynamic Pool', devices: 'Điện thoại, Laptop, TV, Khách vãng lai' },
];

export default function WifiIpamPage() {
  const toast = useToast();
  const [tab, setTab] = useState('list');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [ip, setIp] = useState('');
  const [name, setName] = useState('');
  const [mac, setMac] = useState('');
  const [zone, setZone] = useState('iot');
  const [status, setStatus] = useState('active');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await wifiApi.getIpam();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được sổ IPAM');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (zoneFilter && item.zone !== zoneFilter) return false;
      if (!q) return true;
      return JSON.stringify(item).toLowerCase().includes(q);
    });
  }, [items, search, zoneFilter]);

  const ipamPaging = usePagination(filtered, 10);

  const openCreate = () => {
    setEditing(null);
    setIp('');
    setName('');
    setMac('');
    setZone('iot');
    setStatus('active');
    setNotes('');
    setFormOpen(true);
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setIp(item.ip || '');
    setName(item.name || '');
    setMac(item.mac || '');
    setZone(item.zone || 'iot');
    setStatus(item.status || 'active');
    setNotes(item.notes || '');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ip.trim() || !name.trim()) return;
    setSaving(true);
    try {
      const payload = { ip: ip.trim(), name: name.trim(), mac: mac.trim(), zone, status, notes: notes.trim() };
      if (editing) {
        await wifiApi.updateIpam(editing.id, payload);
        toast.success(`Đã cập nhật ${ip}`);
      } else {
        await wifiApi.createIpam(payload);
        toast.success(`Đã thêm ${ip} vào sổ IPAM`);
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quy hoạch IP (IPAM)"
        description="Quản lý sổ địa chỉ IP nội bộ và phân vùng dải mạng."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" onClick={() => setResetOpen(true)}>
              <RotateCcw className="size-4" />
              Khôi phục mặc định
            </Button>
            <Button type="button" onClick={openCreate}>
              <Plus className="size-4" />
              Thêm bản ghi IP
            </Button>
          </div>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'list', label: `Sổ địa chỉ IP (${items.length})` },
          { value: 'zones', label: 'Quy hoạch phân vùng' },
        ]}
      />

      {tab === 'list' ? (
        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-full sm:w-72">
                <SearchInput value={search} onChange={setSearch} placeholder="Tìm IP, tên thiết bị, MAC..." />
              </div>
              <div className="w-56">
                <Select
                  value={zoneFilter}
                  onChange={setZoneFilter}
                  options={[{ value: '', label: 'Tất cả phân vùng' }, ...ZONE_OPTIONS]}
                />
              </div>
            </div>

            <Table>
              <TableHead>
                <TableRow>
                  <TableTh>Địa chỉ IP</TableTh>
                  <TableTh>Thiết bị / Dịch vụ</TableTh>
                  <TableTh>MAC</TableTh>
                  <TableTh>Phân vùng</TableTh>
                  <TableTh>Trạng thái</TableTh>
                  <TableTh>Ghi chú</TableTh>
                  <TableTh className="text-right">Thao tác</TableTh>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableEmpty colSpan={7} message="Đang tải sổ IPAM..." />
                ) : filtered.length === 0 ? (
                  <TableEmpty colSpan={7} message="Chưa có bản ghi IP nào." />
                ) : (
                  ipamPaging.pagedItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableTd className="font-mono text-xs font-semibold">{item.ip}</TableTd>
                      <TableTd className="font-medium">{item.name}</TableTd>
                      <TableTd className="font-mono text-xs text-fg-muted">{item.mac || '—'}</TableTd>
                      <TableTd>
                        <Badge tone="info">{item.zone || '—'}</Badge>
                      </TableTd>
                      <TableTd>
                        <Badge tone={item.status === 'active' ? 'success' : 'slate'}>
                          {item.status || 'active'}
                        </Badge>
                      </TableTd>
                      <TableTd className="text-xs text-fg-muted max-w-[200px] truncate">{item.notes || '—'}</TableTd>
                      <TableTd className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button type="button" size="icon" variant="ghost" onClick={() => openEdit(item)}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button type="button" size="icon" variant="ghost" onClick={() => setDeleteTarget(item)}>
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
              page={ipamPaging.page}
              totalPages={ipamPaging.totalPages}
              totalItems={ipamPaging.totalItems}
              pageSize={ipamPaging.pageSize}
              onChange={ipamPaging.setPage}
              onPageSizeChange={ipamPaging.setPageSize}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PARTITIONS.map((p) => (
            <Card key={p.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{p.name}</CardTitle>
                  <Badge tone="info">{p.total} IP</Badge>
                </div>
                <CardDescription className="font-mono">{p.range}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div>
                  <span className="text-fg-muted">Cấp phát:</span> <strong>{p.type}</strong>
                </div>
                <div className="text-fg-muted">{p.devices}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Sửa IP: ${editing.ip}` : 'Thêm bản ghi IP'}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="ipam-form" loading={saving}>
              Lưu
            </Button>
          </div>
        }
      >
        <form id="ipam-form" onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Địa chỉ IP" required>
              <Input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="192.168.20.21" />
            </Field>
            <Field label="Tên thiết bị / dịch vụ" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Proxmox Host" />
            </Field>
            <Field label="MAC Address">
              <Input value={mac} onChange={(e) => setMac(e.target.value)} />
            </Field>
            <Field label="Phân vùng">
              <Select value={zone} onChange={setZone} options={ZONE_OPTIONS} />
            </Field>
          </div>
          <Field label="Trạng thái">
            <Select
              value={status}
              onChange={setStatus}
              options={[
                { value: 'active', label: 'Đang dùng (active)' },
                { value: 'reserved', label: 'Dự phòng (reserved)' },
                { value: 'offline', label: 'Offline' },
              ]}
            />
          </Field>
          <Field label="Ghi chú">
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await wifiApi.deleteIpam(deleteTarget.id);
          toast.success(`Đã xóa ${deleteTarget.ip}`);
          setDeleteTarget(null);
          load();
        }}
        tone="danger"
        title="Xóa bản ghi IPAM?"
        description={`Xóa ${deleteTarget?.ip ?? ''} (${deleteTarget?.name ?? ''})?`}
        confirmLabel="Xóa"
      />

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={async () => {
          await wifiApi.resetIpamDefault();
          toast.success('Đã khôi phục dữ liệu IPAM mặc định');
          setResetOpen(false);
          load();
        }}
        tone="danger"
        title="Khôi phục dữ liệu IPAM mặc định?"
        description="Toàn bộ danh sách IP hiện tại sẽ được thay bằng dữ liệu mẫu mặc định."
        confirmLabel="Khôi phục"
      />
    </div>
  );
}
