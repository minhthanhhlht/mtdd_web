import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Layers, Network, Pencil, Plus, RefreshCw, Server, Trash2 } from 'lucide-react';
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
} from '../components/ui';

interface IpPartition {
  id: number;
  ten_phan_vung: string;
  dai_octet: string;
  dai_ip_day_du: string;
  tong_so_ip: number;
  phuong_thuc: string;
  mo_ta: string;
  thu_tu: number;
  cap_nhat_luc?: string;
}

interface IpRecord {
  id: number;
  phan_vung: string;
  dia_chi_ip: string;
  ten_thiet_bi: string;
  dia_chi_mac: string;
  he_dieu_hanh: string;
  port_dich_vu: string;
  vi_tri: string;
  trang_thai: string;
  ghi_chu: string;
  cap_nhat_luc?: string;
}

const DEFAULT_ZONES = [
  'Hạ tầng mạng',
  'Máy chủ ảo hóa',
  'IoT Tĩnh',
  'DHCP Động',
  'CAMERA',
];

const STATUS_OPTIONS = [
  { value: 'Online', label: 'Online' },
  { value: 'Available', label: 'Available' },
  { value: 'Active Range', label: 'Active Range' },
  { value: 'Offline', label: 'Offline' },
  { value: '', label: 'Chưa xác định' },
];

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Lỗi ${res.status}`);
  }
  return data as T;
}

function statusTone(status: string): 'success' | 'info' | 'warning' | 'danger' | 'slate' {
  const s = status.trim().toLowerCase();
  if (s === 'online') return 'success';
  if (s === 'active range') return 'info';
  if (s === 'available') return 'warning';
  if (s === 'offline') return 'danger';
  return 'slate';
}

function zoneTone(zone: string): 'info' | 'success' | 'warning' | 'slate' {
  const z = zone.toLowerCase();
  if (z.includes('hạ tầng')) return 'info';
  if (z.includes('máy chủ')) return 'success';
  if (z.includes('iot')) return 'warning';
  return 'slate';
}

function escapeCsv(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export default function IpManagerPage() {
  const toast = useToast();
  const [tab, setTab] = useState('records');
  const [records, setRecords] = useState<IpRecord[]>([]);
  const [partitions, setPartitions] = useState<IpPartition[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Dialog thêm/sửa IP record
  const [recordOpen, setRecordOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<IpRecord | null>(null);
  const [rZone, setRZone] = useState('Máy chủ ảo hóa');
  const [rIp, setRIp] = useState('');
  const [rName, setRName] = useState('');
  const [rMac, setRMac] = useState('');
  const [rOs, setROs] = useState('');
  const [rPorts, setRPorts] = useState('');
  const [rLocation, setRLocation] = useState('');
  const [rStatus, setRStatus] = useState('Online');
  const [rNotes, setRNotes] = useState('');
  const [savingRecord, setSavingRecord] = useState(false);
  const [deleteRecordTarget, setDeleteRecordTarget] = useState<IpRecord | null>(null);

  // Dialog thêm/sửa Phân vùng
  const [partOpen, setPartOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<IpPartition | null>(null);
  const [pName, setPName] = useState('');
  const [pOctet, setPOctet] = useState('');
  const [pRange, setPRange] = useState('');
  const [pTotal, setPTotal] = useState('0');
  const [pMethod, setPMethod] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pOrder, setPOrder] = useState('0');
  const [savingPart, setSavingPart] = useState(false);
  const [deletePartTarget, setDeletePartTarget] = useState<IpPartition | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [recRes, partRes] = await Promise.all([
        apiJson<{ items: IpRecord[] }>('/api/ipam/records'),
        apiJson<{ items: IpPartition[] }>('/api/ipam/partitions'),
      ]);
      setRecords(recRes.items ?? []);
      setPartitions(partRes.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được dữ liệu IP');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const zoneOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_ZONES);
    for (const r of records) {
      if (r.phan_vung.trim()) set.add(r.phan_vung.trim());
    }
    return Array.from(set).map((z) => ({ value: z, label: z }));
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (zoneFilter && r.phan_vung !== zoneFilter) return false;
      if (statusFilter && r.trang_thai !== statusFilter) return false;
      if (!q) return true;
      return (
        r.dia_chi_ip.toLowerCase().includes(q) ||
        r.ten_thiet_bi.toLowerCase().includes(q) ||
        r.dia_chi_mac.toLowerCase().includes(q) ||
        r.he_dieu_hanh.toLowerCase().includes(q) ||
        r.port_dich_vu.toLowerCase().includes(q) ||
        r.vi_tri.toLowerCase().includes(q) ||
        r.ghi_chu.toLowerCase().includes(q)
      );
    });
  }, [records, search, zoneFilter, statusFilter]);

  const recordsPaging = usePagination(filteredRecords, 10);
  const partitionsPaging = usePagination(partitions, 10);

  const stats = useMemo(() => {
    const online = records.filter((r) => r.trang_thai.toLowerCase() === 'online').length;
    const available = records.filter((r) => r.trang_thai.toLowerCase() === 'available').length;
    return {
      total: records.length,
      online,
      available,
      partitions: partitions.length,
    };
  }, [records, partitions]);

  const openCreateRecord = () => {
    setEditingRecord(null);
    setRZone('Máy chủ ảo hóa');
    setRIp('192.168.20.');
    setRName('');
    setRMac('');
    setROs('');
    setRPorts('');
    setRLocation('');
    setRStatus('Online');
    setRNotes('');
    setRecordOpen(true);
  };

  const openEditRecord = (r: IpRecord) => {
    setEditingRecord(r);
    setRZone(r.phan_vung || 'Hạ tầng mạng');
    setRIp(r.dia_chi_ip);
    setRName(r.ten_thiet_bi);
    setRMac(r.dia_chi_mac);
    setROs(r.he_dieu_hanh);
    setRPorts(r.port_dich_vu);
    setRLocation(r.vi_tri);
    setRStatus(r.trang_thai);
    setRNotes(r.ghi_chu);
    setRecordOpen(true);
  };

  const saveRecord = async () => {
    if (!rIp.trim()) {
      toast.error('Vui lòng nhập địa chỉ IP');
      return;
    }
    setSavingRecord(true);
    try {
      const payload = {
        phan_vung: rZone,
        dia_chi_ip: rIp.trim(),
        ten_thiet_bi: rName.trim(),
        dia_chi_mac: rMac.trim(),
        he_dieu_hanh: rOs.trim(),
        port_dich_vu: rPorts.trim(),
        vi_tri: rLocation.trim(),
        trang_thai: rStatus,
        ghi_chu: rNotes.trim(),
      };
      if (editingRecord) {
        await apiJson(`/api/ipam/records/${editingRecord.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast.success('Đã cập nhật bản ghi IP');
      } else {
        await apiJson('/api/ipam/records', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast.success('Đã thêm địa chỉ IP mới');
      }
      setRecordOpen(false);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu thất bại');
    } finally {
      setSavingRecord(false);
    }
  };

  const confirmDeleteRecord = async () => {
    if (!deleteRecordTarget) return;
    try {
      await apiJson(`/api/ipam/records/${deleteRecordTarget.id}`, { method: 'DELETE' });
      toast.success(`Đã xóa ${deleteRecordTarget.dia_chi_ip}`);
      setDeleteRecordTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xóa thất bại');
    }
  };

  const openCreatePartition = () => {
    setEditingPart(null);
    setPName('');
    setPOctet('');
    setPRange('192.168.20.');
    setPTotal('0');
    setPMethod('Tĩnh (Static)');
    setPDesc('');
    setPOrder(String(partitions.length + 1));
    setPartOpen(true);
  };

  const openEditPartition = (p: IpPartition) => {
    setEditingPart(p);
    setPName(p.ten_phan_vung);
    setPOctet(p.dai_octet);
    setPRange(p.dai_ip_day_du);
    setPTotal(String(p.tong_so_ip));
    setPMethod(p.phuong_thuc);
    setPDesc(p.mo_ta);
    setPOrder(String(p.thu_tu));
    setPartOpen(true);
  };

  const savePartition = async () => {
    if (!pName.trim()) {
      toast.error('Vui lòng nhập tên phân vùng');
      return;
    }
    setSavingPart(true);
    try {
      const payload = {
        ten_phan_vung: pName.trim(),
        dai_octet: pOctet.trim(),
        dai_ip_day_du: pRange.trim(),
        tong_so_ip: Number(pTotal) || 0,
        phuong_thuc: pMethod.trim(),
        mo_ta: pDesc.trim(),
        thu_tu: Number(pOrder) || 0,
      };
      if (editingPart) {
        await apiJson(`/api/ipam/partitions/${editingPart.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast.success('Đã cập nhật phân vùng');
      } else {
        await apiJson('/api/ipam/partitions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast.success('Đã thêm phân vùng mới');
      }
      setPartOpen(false);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu phân vùng thất bại');
    } finally {
      setSavingPart(false);
    }
  };

  const confirmDeletePartition = async () => {
    if (!deletePartTarget) return;
    try {
      await apiJson(`/api/ipam/partitions/${deletePartTarget.id}`, { method: 'DELETE' });
      toast.success(`Đã xóa phân vùng ${deletePartTarget.ten_phan_vung}`);
      setDeletePartTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xóa phân vùng thất bại');
    }
  };

  const exportCsv = () => {
    const header = [
      'Dải Phân Vùng',
      'Địa chỉ IP',
      'Tên Thiết Bị / Máy Chủ',
      'Địa chỉ MAC',
      'Hệ Điều Hành / Nền Tảng',
      'Port / Dịch Vụ Chính',
      'Vị Trí Lắp Đặt',
      'Trạng Thái',
      'Ghi Chú Chi Tiết',
    ];
    const rows = filteredRecords.map((r) =>
      [
        r.phan_vung,
        r.dia_chi_ip,
        r.ten_thiet_bi,
        r.dia_chi_mac,
        r.he_dieu_hanh,
        r.port_dich_vu,
        r.vi_tri,
        r.trang_thai,
        r.ghi_chu,
      ]
        .map(escapeCsv)
        .join(','),
    );
    const csv = '\uFEFF' + [header.map(escapeCsv).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `so-quan-ly-ip-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Quản lý IP mạng nội bộ"
        description="Quy hoạch phân vùng Subnet 192.168.20.0/24, Camera 192.168.30.0/24 và sổ theo dõi IP, MAC, Port, Vị trí lắp đặt."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" onClick={loadAll} disabled={loading}>
              <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
              Làm mới
            </Button>
            {tab === 'records' ? (
              <>
                <Button type="button" variant="secondary" onClick={exportCsv}>
                  <Download className="size-4" />
                  Xuất CSV
                </Button>
                <Button type="button" variant="primary" onClick={openCreateRecord}>
                  <Plus className="size-4" />
                  Thêm IP
                </Button>
              </>
            ) : (
              <Button type="button" variant="primary" onClick={openCreatePartition}>
                <Plus className="size-4" />
                Thêm phân vùng
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-fg-muted">Tổng địa chỉ IP</div>
              <div className="text-2xl font-bold text-fg mt-0.5">{stats.total}</div>
            </div>
            <Network className="size-5 text-primary" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-fg-muted">Đang Online</div>
              <div className="text-2xl font-bold text-fg mt-0.5">{stats.online}</div>
            </div>
            <Badge tone="success">Online</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-fg-muted">Còn trống (Available)</div>
              <div className="text-2xl font-bold text-fg mt-0.5">{stats.available}</div>
            </div>
            <Badge tone="warning">Available</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-fg-muted">Phân vùng dải mạng</div>
              <div className="text-2xl font-bold text-fg mt-0.5">{stats.partitions}</div>
            </div>
            <Layers className="size-5 text-fg-muted" />
          </CardContent>
        </Card>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'records', label: `Sổ Quản Lý IP Chi Tiết (${records.length})` },
          { value: 'partitions', label: `Tổng Quan Phân Vùng (${partitions.length})` },
        ]}
      />

      {tab === 'records' ? (
        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-full sm:w-72">
                <SearchInput value={search} onChange={setSearch} placeholder="Tìm IP, tên thiết bị, MAC, Port, vị trí..." />
              </div>
              <div className="w-full sm:w-52">
                <Select
                  value={zoneFilter}
                  onChange={setZoneFilter}
                  options={[{ value: '', label: 'Tất cả phân vùng' }, ...zoneOptions]}
                />
              </div>
              <div className="w-full sm:w-44">
                <Select
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={[{ value: '', label: 'Tất cả trạng thái' }, ...STATUS_OPTIONS.filter((o) => o.value !== '')]}
                />
              </div>
            </div>

            <Table>
              <TableHead>
                <TableRow>
                  <TableTh>Dải Phân Vùng</TableTh>
                  <TableTh>Địa chỉ IP</TableTh>
                  <TableTh>Tên Thiết Bị / Máy Chủ</TableTh>
                  <TableTh>Địa chỉ MAC</TableTh>
                  <TableTh>HĐH / Nền Tảng</TableTh>
                  <TableTh>Port / Dịch Vụ</TableTh>
                  <TableTh>Vị Trí</TableTh>
                  <TableTh>Trạng Thái</TableTh>
                  <TableTh>Ghi Chú</TableTh>
                  <TableTh className="text-right">Thao tác</TableTh>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableEmpty colSpan={10} message="Đang tải danh sách IP..." />
                ) : filteredRecords.length === 0 ? (
                  <TableEmpty colSpan={10} message="Không có địa chỉ IP nào khớp bộ lọc." />
                ) : (
                  recordsPaging.pagedItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableTd className="whitespace-nowrap">
                        <Badge tone={zoneTone(item.phan_vung)}>{item.phan_vung || '—'}</Badge>
                      </TableTd>
                      <TableTd className="font-mono text-xs font-semibold whitespace-nowrap">{item.dia_chi_ip}</TableTd>
                      <TableTd className="font-medium min-w-[160px]">{item.ten_thiet_bi || '—'}</TableTd>
                      <TableTd className="font-mono text-xs text-fg-muted whitespace-nowrap">{item.dia_chi_mac || '—'}</TableTd>
                      <TableTd className="text-xs whitespace-nowrap">{item.he_dieu_hanh || '—'}</TableTd>
                      <TableTd className="font-mono text-xs text-fg-muted">{item.port_dich_vu || '—'}</TableTd>
                      <TableTd className="text-xs whitespace-nowrap">{item.vi_tri || '—'}</TableTd>
                      <TableTd className="whitespace-nowrap">
                        {item.trang_thai ? (
                          <Badge tone={statusTone(item.trang_thai)}>{item.trang_thai}</Badge>
                        ) : (
                          <span className="text-xs text-fg-muted">—</span>
                        )}
                      </TableTd>
                      <TableTd className="text-xs text-fg-muted max-w-[220px] truncate" title={item.ghi_chu}>
                        {item.ghi_chu || '—'}
                      </TableTd>
                      <TableTd className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button type="button" size="icon" variant="ghost" onClick={() => openEditRecord(item)} title="Sửa">
                            <Pencil className="size-4" />
                          </Button>
                          <Button type="button" size="icon" variant="ghost" onClick={() => setDeleteRecordTarget(item)} title="Xóa">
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
              page={recordsPaging.page}
              totalPages={recordsPaging.totalPages}
              totalItems={recordsPaging.totalItems}
              pageSize={recordsPaging.pageSize}
              onChange={recordsPaging.setPage}
              onPageSizeChange={recordsPaging.setPageSize}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Quy hoạch dải IP mạng nội bộ</CardTitle>
              <CardDescription>Quản lý các phân vùng dải IP tĩnh, thiết bị IoT, máy chủ ảo hóa, Camera và dải DHCP.</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableTh>Phân vùng / Nhóm thiết bị</TableTh>
                    <TableTh>Dải IP (Octet cuối)</TableTh>
                    <TableTh>Dải IP Đầy đủ</TableTh>
                    <TableTh>Tổng số IP</TableTh>
                    <TableTh>Phương thức cấp phát</TableTh>
                    <TableTh>Mô tả / Thiết bị tiêu biểu</TableTh>
                    <TableTh className="text-right">Thao tác</TableTh>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableEmpty colSpan={7} message="Đang tải phân vùng..." />
                  ) : partitions.length === 0 ? (
                    <TableEmpty colSpan={7} message="Chưa có phân vùng nào." />
                  ) : (
                    partitionsPaging.pagedItems.map((p) => (
                      <TableRow key={p.id}>
                        <TableTd className="font-medium whitespace-nowrap">{p.ten_phan_vung}</TableTd>
                        <TableTd className="font-mono text-xs whitespace-nowrap">{p.dai_octet || '—'}</TableTd>
                        <TableTd className="font-mono text-xs font-semibold whitespace-nowrap">{p.dai_ip_day_du || '—'}</TableTd>
                        <TableTd>
                          <Badge tone="info">{p.tong_so_ip}</Badge>
                        </TableTd>
                        <TableTd className="text-xs whitespace-nowrap">{p.phuong_thuc || '—'}</TableTd>
                        <TableTd className="text-xs text-fg-muted max-w-[320px]">{p.mo_ta || '—'}</TableTd>
                        <TableTd className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button type="button" size="icon" variant="ghost" onClick={() => openEditPartition(p)} title="Sửa">
                              <Pencil className="size-4" />
                            </Button>
                            <Button type="button" size="icon" variant="ghost" onClick={() => setDeletePartTarget(p)} title="Xóa">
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
                page={partitionsPaging.page}
                totalPages={partitionsPaging.totalPages}
                totalItems={partitionsPaging.totalItems}
                pageSize={partitionsPaging.pageSize}
                onChange={partitionsPaging.setPage}
              onPageSizeChange={partitionsPaging.setPageSize}
                className="mt-3"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Server className="size-4 text-primary" />
                <CardTitle>Lưu ý cấu hình thiết bị & Router</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-[var(--radius-md)] border border-border bg-surface-muted/50">
                <div className="text-xs text-fg-muted">Subnet Mask khuyến nghị</div>
                <div className="font-mono font-semibold mt-0.5">255.255.255.0 (/24)</div>
              </div>
              <div className="p-3 rounded-[var(--radius-md)] border border-border bg-surface-muted/50">
                <div className="text-xs text-fg-muted">Gateway mặc định</div>
                <div className="font-mono font-semibold mt-0.5">192.168.20.1</div>
              </div>
              <div className="p-3 rounded-[var(--radius-md)] border border-border bg-surface-muted/50">
                <div className="text-xs text-fg-muted">Cấu hình DHCP Pool trên Router</div>
                <div className="mt-0.5">Start IP: <span className="font-mono font-semibold">192.168.20.150</span> — End IP: <span className="font-mono font-semibold">192.168.20.254</span></div>
              </div>
              <div className="p-3 rounded-[var(--radius-md)] border border-border bg-surface-muted/50">
                <div className="text-xs text-fg-muted">Thiết bị IoT & Server</div>
                <div className="mt-0.5 text-fg">Nên gán cố định qua IP Binding (DHCP Reservation theo địa chỉ MAC) trên Router để quản trị tập trung.</div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Dialog Thêm/Sửa IP Record */}
      <Dialog
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        title={editingRecord ? `Sửa địa chỉ IP: ${editingRecord.dia_chi_ip}` : 'Thêm địa chỉ IP mới'}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRecordOpen(false)}>Hủy</Button>
            <Button type="button" variant="primary" onClick={saveRecord} disabled={savingRecord}>
              {savingRecord ? 'Đang lưu...' : 'Lưu thông tin'}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Dải phân vùng">
            <Select value={rZone} onChange={setRZone} options={zoneOptions} />
          </Field>
          <Field label="Địa chỉ IP *">
            <Input value={rIp} onChange={(e) => setRIp(e.target.value)} placeholder="192.168.20.30" />
          </Field>
          <Field label="Tên thiết bị / Máy chủ">
            <Input value={rName} onChange={(e) => setRName(e.target.value)} placeholder="VD: NAS Synology" />
          </Field>
          <Field label="Địa chỉ MAC">
            <Input value={rMac} onChange={(e) => setRMac(e.target.value)} placeholder="AA:BB:CC:DD:EE:FF" />
          </Field>
          <Field label="Hệ điều hành / Nền tảng">
            <Input value={rOs} onChange={(e) => setROs(e.target.value)} placeholder="Debian Linux / PVE..." />
          </Field>
          <Field label="Port / Dịch vụ chính">
            <Input value={rPorts} onChange={(e) => setRPorts(e.target.value)} placeholder="80, 443, 22..." />
          </Field>
          <Field label="Vị trí lắp đặt">
            <Input value={rLocation} onChange={(e) => setRLocation(e.target.value)} placeholder="Tủ Rack P.Khách / PVE VM..." />
          </Field>
          <Field label="Trạng thái">
            <Select value={rStatus} onChange={setRStatus} options={STATUS_OPTIONS} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Ghi chú chi tiết">
              <Textarea rows={2} value={rNotes} onChange={(e) => setRNotes(e.target.value)} placeholder="Mô tả chức năng, thông số hoặc lưu ý..." />
            </Field>
          </div>
        </div>
      </Dialog>

      {/* Dialog Thêm/Sửa Phân vùng */}
      <Dialog
        open={partOpen}
        onClose={() => setPartOpen(false)}
        title={editingPart ? `Sửa phân vùng: ${editingPart.ten_phan_vung}` : 'Thêm phân vùng mới'}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setPartOpen(false)}>Hủy</Button>
            <Button type="button" variant="primary" onClick={savePartition} disabled={savingPart}>
              {savingPart ? 'Đang lưu...' : 'Lưu phân vùng'}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Tên phân vùng *">
            <Input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="VD: Máy chủ & Dịch vụ ảo hóa" />
          </Field>
          <Field label="Dải IP (Octet cuối)">
            <Input value={pOctet} onChange={(e) => setPOctet(e.target.value)} placeholder=".20 - .49" />
          </Field>
          <Field label="Dải IP đầy đủ">
            <Input value={pRange} onChange={(e) => setPRange(e.target.value)} placeholder="192.168.20.20 - 192.168.20.49" />
          </Field>
          <Field label="Tổng số IP">
            <Input type="number" value={pTotal} onChange={(e) => setPTotal(e.target.value)} />
          </Field>
          <Field label="Phương thức cấp phát">
            <Input value={pMethod} onChange={(e) => setPMethod(e.target.value)} placeholder="Tĩnh (Static)" />
          </Field>
          <Field label="Thứ tự hiển thị">
            <Input type="number" value={pOrder} onChange={(e) => setPOrder(e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Mô tả / Thiết bị tiêu biểu">
              <Textarea rows={2} value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="Router, Switch, Proxmox VE..." />
            </Field>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteRecordTarget)}
        onClose={() => setDeleteRecordTarget(null)}
        onConfirm={confirmDeleteRecord}
        title="Xóa bản ghi IP"
        description={`Bạn có chắc muốn xóa địa chỉ IP "${deleteRecordTarget?.dia_chi_ip ?? ''}" (${deleteRecordTarget?.ten_thiet_bi || 'không tên'})?`}
        confirmLabel="Xóa"
        tone="danger"
      />

      <ConfirmDialog
        open={Boolean(deletePartTarget)}
        onClose={() => setDeletePartTarget(null)}
        onConfirm={confirmDeletePartition}
        title="Xóa phân vùng"
        description={`Bạn có chắc muốn xóa phân vùng "${deletePartTarget?.ten_phan_vung ?? ''}"?`}
        confirmLabel="Xóa"
        tone="danger"
      />
    </div>
  );
}
