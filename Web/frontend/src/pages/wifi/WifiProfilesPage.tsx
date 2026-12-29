import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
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

const EMPTY = {
  name: '',
  'shared-users': '1',
  'rate-limit': '',
  'address-list': '',
  'idle-timeout': '',
  'keepalive-timeout': '',
  'mac-cookie-timeout': '',
  'add-mac-cookie': 'true',
};

export default function WifiProfilesPage() {
  const toast = useToast();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await wifiApi.profiles();
      setProfiles(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách gói cước');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? profiles.filter((p) => String(p.name || '').toLowerCase().includes(q)) : profiles;
  }, [profiles, search]);
  const profilesPaging = usePagination(filtered, 10);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setFormOpen(true);
  };

  const openEdit = (p: any) => {
    setEditing(p);
    setForm({
      name: p.name || '',
      'shared-users': p['shared-users'] || '1',
      'rate-limit': p['rate-limit'] || '',
      'address-list': p['address-list'] || '',
      'idle-timeout': p['idle-timeout'] || '',
      'keepalive-timeout': p['keepalive-timeout'] || '',
      'mac-cookie-timeout': p['mac-cookie-timeout'] || '',
      'add-mac-cookie': p['add-mac-cookie'] ?? 'true',
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const body: Record<string, unknown> = { ...form, name: form.name.trim() };
      Object.keys(body).forEach((k) => {
        if (body[k] === '' || body[k] === undefined) delete body[k];
      });
      if (editing) {
        delete body.name;
        await wifiApi.updateProfile(editing['.id'], body);
        toast.success(`Đã cập nhật gói ${editing.name}`);
      } else {
        await wifiApi.createProfile(body);
        toast.success(`Đã tạo gói ${form.name}`);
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
        title="Gói cước Hotspot (Profiles)"
        description="Quản lý băng thông, số thiết bị dùng chung và thời gian giữ phiên."
        actions={
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={load} loading={loading}>
              <RefreshCw className="size-4" />
              Làm mới
            </Button>
            <Button type="button" onClick={openCreate}>
              <Plus className="size-4" />
              Thêm gói cước
            </Button>
          </div>
        }
      />

      {error && <Alert tone="warning" title="Lỗi kết nối Router">{error}</Alert>}

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="max-w-sm">
            <SearchInput value={search} onChange={setSearch} placeholder="Tìm tên gói cước..." />
          </div>

          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Tên gói</TableTh>
                <TableTh>Băng thông (Rate limit)</TableTh>
                <TableTh>Dùng chung</TableTh>
                <TableTh>Idle / Keepalive</TableTh>
                <TableTh>MAC Cookie</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableEmpty colSpan={6} message="Đang tải..." />
              ) : filtered.length === 0 ? (
                <TableEmpty colSpan={6} message="Chưa có gói cước nào." />
              ) : (
                profilesPaging.pagedItems.map((p) => (
                  <TableRow key={p['.id'] || p.name}>
                    <TableTd className="font-semibold">{p.name}</TableTd>
                    <TableTd className="font-mono text-xs">{p['rate-limit'] || 'Không giới hạn'}</TableTd>
                    <TableTd className="tabular-nums">{p['shared-users'] || '1'}</TableTd>
                    <TableTd className="text-xs text-fg-muted">
                      {p['idle-timeout'] || '—'} / {p['keepalive-timeout'] || '—'}
                    </TableTd>
                    <TableTd>
                      <Badge tone={p['add-mac-cookie'] === 'true' ? 'success' : 'slate'}>
                        {p['add-mac-cookie'] === 'true' ? p['mac-cookie-timeout'] || 'Bật' : 'Tắt'}
                      </Badge>
                    </TableTd>
                    <TableTd className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button type="button" size="icon" variant="ghost" onClick={() => openEdit(p)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button type="button" size="icon" variant="ghost" onClick={() => setDeleteTarget(p)}>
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
            page={profilesPaging.page}
            totalPages={profilesPaging.totalPages}
            totalItems={profilesPaging.totalItems}
            pageSize={profilesPaging.pageSize}
            onChange={profilesPaging.setPage}
              onPageSizeChange={profilesPaging.setPageSize}
          />
        </CardContent>
      </Card>

      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Sửa gói: ${editing.name}` : 'Thêm gói cước mới'}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="wifi-profile-form" loading={saving}>
              Lưu
            </Button>
          </div>
        }
      >
        <form id="wifi-profile-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Tên gói" required>
            <Input
              value={form.name}
              disabled={Boolean(editing)}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Băng thông (VD: 10M/20M)">
            <Input
              value={form['rate-limit']}
              onChange={(e) => setForm({ ...form, 'rate-limit': e.target.value })}
              placeholder="10M/20M"
            />
          </Field>
          <Field label="Số thiết bị dùng chung">
            <Input
              value={form['shared-users']}
              onChange={(e) => setForm({ ...form, 'shared-users': e.target.value })}
            />
          </Field>
          <Field label="Address List">
            <Input
              value={form['address-list']}
              onChange={(e) => setForm({ ...form, 'address-list': e.target.value })}
            />
          </Field>
          <Field label="Idle Timeout">
            <Input
              value={form['idle-timeout']}
              onChange={(e) => setForm({ ...form, 'idle-timeout': e.target.value })}
            />
          </Field>
          <Field label="Keepalive Timeout">
            <Input
              value={form['keepalive-timeout']}
              onChange={(e) => setForm({ ...form, 'keepalive-timeout': e.target.value })}
            />
          </Field>
          <Field label="MAC Cookie">
            <Select
              value={form['add-mac-cookie']}
              onChange={(v) => setForm({ ...form, 'add-mac-cookie': v })}
              options={[
                { value: 'true', label: 'Bật' },
                { value: 'false', label: 'Tắt' },
              ]}
            />
          </Field>
          <Field label="MAC Cookie Timeout">
            <Input
              value={form['mac-cookie-timeout']}
              onChange={(e) => setForm({ ...form, 'mac-cookie-timeout': e.target.value })}
              placeholder="3d"
            />
          </Field>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await wifiApi.deleteProfile(deleteTarget['.id']);
            toast.success(`Đã xóa gói ${deleteTarget.name}`);
            setDeleteTarget(null);
            load();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Xóa thất bại');
          }
        }}
        tone="danger"
        title="Xóa gói cước?"
        description={`Xóa gói "${deleteTarget?.name ?? ''}"?`}
        confirmLabel="Xóa"
      />
    </div>
  );
}
