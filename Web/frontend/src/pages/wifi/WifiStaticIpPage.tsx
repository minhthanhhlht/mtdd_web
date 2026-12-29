import { useCallback, useEffect, useMemo, useState } from 'react';
import { Lock, Pencil, Plus, RefreshCw, Trash2, Unlock } from 'lucide-react';
import {
  Alert,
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

function parseTagsAndComment(rawComment = '') {
  const text = String(rawComment || '').trim();
  const match = text.match(/^\[(.*?)\]\s*(.*)$/s);
  if (match) {
    const tags = Array.from(
      new Set(
        match[1]
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    );
    return { tags, cleanComment: match[2].trim() };
  }
  return { tags: [], cleanComment: text };
}

function formatCommentWithTags(tags: string[], cleanComment: string) {
  const valid = Array.from(new Set(tags.map((t) => t.trim()).filter(Boolean)));
  const c = cleanComment.trim();
  return valid.length > 0 ? `[${valid.join(', ')}] ${c}`.trim() : c;
}

export default function WifiStaticIpPage() {
  const toast = useToast();
  const [leases, setLeases] = useState<any[]>([]);
  const [servers, setServers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [address, setAddress] = useState('');
  const [macAddress, setMacAddress] = useState('');
  const [server, setServer] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [l, s] = await Promise.all([wifiApi.dhcpLeases(), wifiApi.dhcpServers().catch(() => [])]);
      setLeases(Array.isArray(l) ? l : []);
      setServers(Array.isArray(s) ? s : []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được DHCP Leases');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leases.filter((l) => {
      if (filterType === 'static' && l.dynamic) return false;
      if (filterType === 'dynamic' && !l.dynamic) return false;
      if (!q) return true;
      return JSON.stringify(l).toLowerCase().includes(q);
    });
  }, [leases, search, filterType]);

  const leasesPaging = usePagination(filtered, 10);

  const openCreate = () => {
    setEditing(null);
    setAddress('');
    setMacAddress('');
    setServer(servers[0]?.name || 'all');
    setTagsText('');
    setComment('');
    setFormOpen(true);
  };

  const openEdit = (l: any) => {
    const parsed = parseTagsAndComment(l.comment || '');
    setEditing(l);
    setAddress(l.ipAddress || l.address || '');
    setMacAddress(l.macAddress || l['mac-address'] || '');
    setServer(l.server || 'all');
    setTagsText(parsed.tags.join(', '));
    setComment(parsed.cleanComment);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim() || !macAddress.trim()) {
      toast.error('Vui lòng nhập đầy đủ Địa chỉ IP và MAC');
      return;
    }
    setSaving(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const payload = {
        address: address.trim(),
        macAddress: macAddress.trim(),
        server: server || 'all',
        comment: formatCommentWithTags(tags, comment),
      };
      if (editing) {
        await wifiApi.updateDhcpLease(editing.id || editing['.id'], payload);
        toast.success(`Đã cập nhật IP ${address}`);
      } else {
        await wifiApi.createDhcpLease(payload);
        toast.success(`Đã gán IP tĩnh ${address}`);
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
        title="Quản lý IP Tĩnh (DHCP Leases)"
        description="Cố định địa chỉ IP theo MAC Address trên MikroTik DHCP Server."
        actions={
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={load} loading={loading}>
              <RefreshCw className="size-4" />
              Làm mới
            </Button>
            <Button type="button" onClick={openCreate}>
              <Plus className="size-4" />
              Gán IP Tĩnh
            </Button>
          </div>
        }
      />

      {error && <Alert tone="warning" title="Lỗi kết nối Router">{error}</Alert>}

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-full sm:w-72">
              <SearchInput value={search} onChange={setSearch} placeholder="Tìm IP, MAC, tên thiết bị, tag..." />
            </div>
            <div className="w-44">
              <Select
                value={filterType}
                onChange={setFilterType}
                options={[
                  { value: 'all', label: 'Tất cả Lease' },
                  { value: 'static', label: 'Chỉ IP Tĩnh (Static)' },
                  { value: 'dynamic', label: 'Chỉ IP Động (Dynamic)' },
                ]}
              />
            </div>
          </div>

          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Thiết bị & Tags</TableTh>
                <TableTh>Địa chỉ IP</TableTh>
                <TableTh>MAC Address</TableTh>
                <TableTh>Loại</TableTh>
                <TableTh>Trạng thái</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableEmpty colSpan={6} message="Đang tải DHCP Leases..." />
              ) : filtered.length === 0 ? (
                <TableEmpty colSpan={6} message="Không có DHCP Lease nào." />
              ) : (
                leasesPaging.pagedItems.map((l) => {
                  const id = l.id || l['.id'];
                  const { tags, cleanComment } = parseTagsAndComment(l.comment || '');
                  return (
                    <TableRow key={id}>
                      <TableTd>
                        <div className="font-medium text-fg">{l.hostName || cleanComment || '—'}</div>
                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {tags.map((tag) => (
                              <Badge key={tag} tone="info">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </TableTd>
                      <TableTd className="font-mono text-xs font-semibold">{l.ipAddress || l.address || '—'}</TableTd>
                      <TableTd className="font-mono text-xs text-fg-muted">
                        {l.macAddress || l['mac-address'] || '—'}
                      </TableTd>
                      <TableTd>
                        <Badge tone={l.dynamic ? 'slate' : 'info'}>{l.dynamic ? 'Dynamic' : 'Static'}</Badge>
                      </TableTd>
                      <TableTd>
                        <Badge tone={l.status === 'bound' ? 'success' : 'slate'}>{l.status || 'bound'}</Badge>
                      </TableTd>
                      <TableTd className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {l.dynamic ? (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              title="Chuyển thành IP Tĩnh"
                              onClick={async () => {
                                try {
                                  await wifiApi.makeDhcpLeaseStatic(id);
                                  toast.success(`Đã cố định IP ${l.ipAddress || l.address}`);
                                  load();
                                } catch (err) {
                                  toast.error(err instanceof Error ? err.message : 'Thao tác thất bại');
                                }
                              }}
                            >
                              <Lock className="size-4 text-primary" />
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              title="Chuyển về IP Động"
                              onClick={async () => {
                                try {
                                  await wifiApi.makeDhcpLeaseDynamic(id);
                                  toast.success(`Đã chuyển về Dynamic`);
                                  load();
                                } catch (err) {
                                  toast.error(err instanceof Error ? err.message : 'Thao tác thất bại');
                                }
                              }}
                            >
                              <Unlock className="size-4" />
                            </Button>
                          )}
                          <Button type="button" size="icon" variant="ghost" title="Sửa" onClick={() => openEdit(l)}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            title="Xóa"
                            onClick={() => setDeleteTarget(l)}
                          >
                            <Trash2 className="size-4 text-[var(--danger-fg)]" />
                          </Button>
                        </div>
                      </TableTd>
                    </TableRow>
                  );
                })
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
        </CardContent>
      </Card>

      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Sửa Lease: ${editing.ipAddress || editing.address}` : 'Gán IP Tĩnh mới'}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="static-ip-form" loading={saving}>
              Lưu
            </Button>
          </div>
        }
      >
        <form id="static-ip-form" onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Địa chỉ IP" required>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="192.168.20.50" />
            </Field>
            <Field label="MAC Address" required>
              <Input value={macAddress} onChange={(e) => setMacAddress(e.target.value)} placeholder="AA:BB:CC:DD:EE:FF" />
            </Field>
          </div>
          <Field label="DHCP Server">
            <Select
              value={server}
              onChange={setServer}
              options={[
                { value: 'all', label: 'all' },
                ...servers.map((s) => ({ value: s.name, label: s.name })),
              ]}
            />
          </Field>
          <Field label="Thẻ phân loại (cách nhau bởi dấu phẩy)">
            <Input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="Camera, Tầng 1" />
          </Field>
          <Field label="Ghi chú">
            <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Camera cổng chính..." />
          </Field>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await wifiApi.deleteDhcpLease(deleteTarget.id || deleteTarget['.id']);
            toast.success('Đã xóa DHCP Lease');
            setDeleteTarget(null);
            load();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Xóa thất bại');
          }
        }}
        tone="danger"
        title="Xóa DHCP Lease?"
        description={`Xóa IP ${deleteTarget?.ipAddress || deleteTarget?.address || ''}?`}
        confirmLabel="Xóa"
      />
    </div>
  );
}
