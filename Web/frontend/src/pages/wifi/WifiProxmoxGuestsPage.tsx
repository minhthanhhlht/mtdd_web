import { useCallback, useEffect, useState } from 'react';
import { Pencil, Play, Plus, RefreshCw, RotateCw, Square, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  Dialog,
  Field,
  Input,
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
  usePagination,
  useToast,
} from '../../components/ui';
import { wifiApi } from '../../wifi/api';
import { formatBytes } from '../../wifi/format';

export default function WifiProxmoxGuestsPage({ kind }: { kind: 'vm' | 'lxc' }) {
  const toast = useToast();
  const isVm = kind === 'vm';
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [vmid, setVmid] = useState('');
  const [name, setName] = useState('');
  const [cores, setCores] = useState('2');
  const [memory, setMemory] = useState('2048');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = isVm ? await wifiApi.proxmoxVms() : await wifiApi.proxmoxLxcs();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được danh sách');
    } finally {
      setLoading(false);
    }
  }, [isVm, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = async () => {
    setEditing(null);
    setName('');
    setCores('2');
    setMemory('2048');
    try {
      const next = await wifiApi.proxmoxNextId();
      setVmid(String(next.nextid || ''));
    } catch {
      setVmid('');
    }
    setFormOpen(true);
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setVmid(String(item.vmid));
    setName(item.name || '');
    setCores(String(item.cpus || item.cores || 2));
    setMemory(String(Math.round((Number(item.maxmem) || 2147483648) / 1048576)));
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vmid || !name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        vmid: Number(vmid),
        name: name.trim(),
        hostname: name.trim(),
        cores: Number(cores),
        memory: Number(memory),
      };
      if (editing) {
        if (isVm) await wifiApi.updateProxmoxVm(editing.vmid, payload);
        else await wifiApi.updateProxmoxLxc(editing.vmid, payload);
        toast.success(`Đã cập nhật ${isVm ? 'VM' : 'LXC'} ${editing.vmid}`);
      } else {
        if (isVm) await wifiApi.createProxmoxVm(payload);
        else await wifiApi.createProxmoxLxc(payload);
        toast.success(`Đã tạo ${isVm ? 'VM' : 'LXC'} ${vmid}`);
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const filtered = items.filter((i) =>
    !search.trim() ? true : `${i.vmid} ${i.name || ''}`.toLowerCase().includes(search.toLowerCase()),
  );
  const guestsPaging = usePagination(filtered, 10);

  return (
    <div className="space-y-5">
      <PageHeader
        title={isVm ? 'Quản lý Máy ảo (QEMU VM)' : 'Quản lý Container (LXC)'}
        description={`Tạo mới, cấu hình tài nguyên và điều khiển ${isVm ? 'máy ảo' : 'container'} trên Proxmox VE.`}
        actions={
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={load} loading={loading}>
              <RefreshCw className="size-4" />
              Làm mới
            </Button>
            <Button type="button" onClick={openCreate}>
              <Plus className="size-4" />
              Tạo {isVm ? 'VM' : 'LXC'} mới
            </Button>
          </div>
        }
      />

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="max-w-sm">
            <SearchInput value={search} onChange={setSearch} placeholder="Tìm theo VMID hoặc tên..." />
          </div>

          <Table>
            <TableHead>
              <TableRow>
                <TableTh>VMID</TableTh>
                <TableTh>Tên</TableTh>
                <TableTh>Trạng thái</TableTh>
                <TableTh>CPU</TableTh>
                <TableTh>RAM</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableEmpty colSpan={6} message="Đang tải..." />
              ) : filtered.length === 0 ? (
                <TableEmpty colSpan={6} message={`Chưa có ${isVm ? 'VM' : 'LXC'} nào.`} />
              ) : (
                guestsPaging.pagedItems.map((g) => (
                  <TableRow key={g.vmid}>
                    <TableTd className="font-mono text-xs font-semibold">{g.vmid}</TableTd>
                    <TableTd className="font-medium">{g.name || '—'}</TableTd>
                    <TableTd>
                      <Badge tone={g.status === 'running' ? 'success' : 'slate'}>{g.status}</Badge>
                    </TableTd>
                    <TableTd className="tabular-nums text-xs">{g.cpus || '—'} vCPU</TableTd>
                    <TableTd className="tabular-nums text-xs">
                      {formatBytes(g.mem)} / {formatBytes(g.maxmem)}
                    </TableTd>
                    <TableTd className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {g.status !== 'running' ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={async () => {
                              await wifiApi.proxmoxGuestAction(isVm ? 'qemu' : 'lxc', g.vmid, 'start');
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
                                await wifiApi.proxmoxGuestAction(isVm ? 'qemu' : 'lxc', g.vmid, 'reboot');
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
                                await wifiApi.proxmoxGuestAction(isVm ? 'qemu' : 'lxc', g.vmid, 'shutdown');
                                load();
                              }}
                            >
                              <Square className="size-4 text-[var(--danger-fg)]" />
                            </Button>
                          </>
                        )}
                        <Button type="button" size="icon" variant="ghost" onClick={() => openEdit(g)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button type="button" size="icon" variant="ghost" onClick={() => setDeleteTarget(g)}>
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
            page={guestsPaging.page}
            totalPages={guestsPaging.totalPages}
            totalItems={guestsPaging.totalItems}
            pageSize={guestsPaging.pageSize}
            onChange={guestsPaging.setPage}
              onPageSizeChange={guestsPaging.setPageSize}
          />
        </CardContent>
      </Card>

      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Cấu hình ${isVm ? 'VM' : 'LXC'} ${editing.vmid}` : `Tạo ${isVm ? 'VM' : 'LXC'} mới`}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="proxmox-guest-form" loading={saving}>
              Lưu
            </Button>
          </div>
        }
      >
        <form id="proxmox-guest-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="VMID" required>
            <Input value={vmid} disabled={Boolean(editing)} onChange={(e) => setVmid(e.target.value)} />
          </Field>
          <Field label={isVm ? 'Tên VM' : 'Hostname'} required>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Số CPU Cores">
            <Input type="number" min={1} value={cores} onChange={(e) => setCores(e.target.value)} />
          </Field>
          <Field label="RAM (MB)">
            <Input type="number" min={128} value={memory} onChange={(e) => setMemory(e.target.value)} />
          </Field>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          if (isVm) await wifiApi.deleteProxmoxVm(deleteTarget.vmid);
          else await wifiApi.deleteProxmoxLxc(deleteTarget.vmid);
          toast.success(`Đã xóa ${isVm ? 'VM' : 'LXC'} ${deleteTarget.vmid}`);
          setDeleteTarget(null);
          load();
        }}
        tone="danger"
        title={`Xóa ${isVm ? 'VM' : 'LXC'}?`}
        description={`Xóa ${deleteTarget?.name || deleteTarget?.vmid || ''}?`}
        confirmLabel="Xóa"
      />
    </div>
  );
}
