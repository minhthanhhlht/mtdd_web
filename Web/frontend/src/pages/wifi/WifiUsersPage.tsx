import { useCallback, useMemo, useState } from 'react';
import { Clock, Eye, EyeOff, Pencil, Plus, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  CopyButton,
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
import { useAuth } from '../../components/AuthContext';
import { wifiApi } from '../../wifi/api';
import { formatBytes, formatDuration } from '../../wifi/format';
import { useEffect } from 'react';

const EMPTY_FORM = {
  name: '',
  password: '',
  profile: '',
  'limit-uptime': '',
  'limit-bytes-total': '',
  comment: '',
  disabled: 'false',
};

export default function WifiUsersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.vai_tro === 'admin';

  const [users, setUsers] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [profileFilter, setProfileFilter] = useState('');
  const [showAllPass, setShowAllPass] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [extendTarget, setExtendTarget] = useState<any | null>(null);
  const [extendTime, setExtendTime] = useState('1h');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [u, p] = await Promise.all([wifiApi.users(), wifiApi.profiles().catch(() => [])]);
      setUsers(Array.isArray(u) ? u : []);
      setProfiles(Array.isArray(p) ? p : []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách người dùng WiFi');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const profileOptions = useMemo(() => {
    const names = profiles.map((p) => p.name).filter(Boolean);
    return names.length > 0 ? names : ['default'];
  }, [profiles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const prof = u.profile || 'default';
      if (profileFilter && prof !== profileFilter) return false;
      if (!q) return true;
      return `${u.name || ''} ${u.password || ''} ${u.comment || ''}`.toLowerCase().includes(q);
    });
  }, [users, search, profileFilter]);

  const usersPaging = usePagination(filtered, 10);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, profile: profileOptions[0] || 'default' });
    setFormOpen(true);
  };

  const openEdit = (u: any) => {
    setEditing(u);
    setForm({
      name: u.name || '',
      password: u.password || '',
      profile: u.profile || 'default',
      'limit-uptime': u['limit-uptime'] || '',
      'limit-bytes-total': u['limit-bytes-total'] || '',
      comment: u.comment || '',
      disabled: u.disabled === 'true' ? 'true' : 'false',
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Tên tài khoản không được để trống');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...form, name: form.name.trim() };
      Object.keys(payload).forEach((k) => {
        if (payload[k] === '' || payload[k] === undefined) delete payload[k];
      });
      if (editing) {
        await wifiApi.updateUser(editing['.id'], payload);
        toast.success(`Đã cập nhật ${form.name}`);
      } else {
        await wifiApi.createUser(payload);
        toast.success(`Đã tạo tài khoản ${form.name}`);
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
        title="Người dùng WiFi Hotspot"
        description="Quản lý tài khoản truy cập WiFi, giới hạn thời gian, dung lượng và gia hạn."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" onClick={load} loading={loading}>
              <RefreshCw className="size-4" />
              Làm mới
            </Button>
            {isAdmin && (
              <Button type="button" onClick={openCreate}>
                <Plus className="size-4" />
                Thêm tài khoản WiFi
              </Button>
            )}
          </div>
        }
      />

      {error && <Alert tone="warning" title="Lỗi kết nối Router">{error}</Alert>}

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="w-full sm:w-72">
                <SearchInput value={search} onChange={setSearch} placeholder="Tìm tên, mật khẩu, ghi chú..." />
              </div>
              <div className="w-48">
                <Select
                  value={profileFilter}
                  onChange={setProfileFilter}
                  options={[
                    { value: '', label: 'Tất cả gói cước' },
                    ...profileOptions.map((p) => ({ value: p, label: p })),
                  ]}
                />
              </div>
            </div>
            <Button type="button" size="sm" variant="secondary" onClick={() => setShowAllPass((v) => !v)}>
              {showAllPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              {showAllPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            </Button>
          </div>

          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Tài khoản</TableTh>
                <TableTh>Mật khẩu</TableTh>
                <TableTh>Gói cước</TableTh>
                <TableTh>Đã dùng / Giới hạn</TableTh>
                <TableTh>Lưu lượng</TableTh>
                <TableTh>Trạng thái</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableEmpty colSpan={7} message="Đang tải danh sách từ MikroTik..." />
              ) : filtered.length === 0 ? (
                <TableEmpty colSpan={7} message="Không có tài khoản WiFi nào." />
              ) : (
                usersPaging.pagedItems.map((u) => (
                  <TableRow key={u['.id'] || u.name}>
                    <TableTd>
                      <div className="font-medium text-fg">{u.name}</div>
                      {u.comment && <div className="text-xs text-fg-muted">{u.comment}</div>}
                    </TableTd>
                    <TableTd>
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <span>{showAllPass ? u.password || '—' : '••••••'}</span>
                        {u.password && <CopyButton value={u.password} />}
                      </div>
                    </TableTd>
                    <TableTd>
                      <Badge tone="info">{u.profile || 'default'}</Badge>
                    </TableTd>
                    <TableTd className="tabular-nums text-xs">
                      {formatDuration(u.uptime)} / {u['limit-uptime'] ? formatDuration(u['limit-uptime']) : '∞'}
                    </TableTd>
                    <TableTd className="tabular-nums text-xs">
                      {formatBytes((Number(u['bytes-in'] || 0) + Number(u['bytes-out'] || 0)) || 0)}
                    </TableTd>
                    <TableTd>
                      <Badge tone={u.disabled === 'true' ? 'danger' : 'success'}>
                        {u.disabled === 'true' ? 'Vô hiệu' : 'Hoạt động'}
                      </Badge>
                    </TableTd>
                    <TableTd className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          title="Gia hạn thêm giờ"
                          onClick={() => {
                            setExtendTarget(u);
                            setExtendTime('1h');
                          }}
                        >
                          <Clock className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          title="Reset bộ đếm"
                          onClick={async () => {
                            try {
                              await wifiApi.resetUser(u['.id']);
                              toast.success(`Đã reset bộ đếm của ${u.name}`);
                              load();
                            } catch (err) {
                              toast.error(err instanceof Error ? err.message : 'Reset thất bại');
                            }
                          }}
                        >
                          <RotateCcw className="size-4" />
                        </Button>
                        <Button type="button" size="icon" variant="ghost" title="Sửa" onClick={() => openEdit(u)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          title="Xóa"
                          onClick={() => setDeleteTarget(u)}
                        >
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
            page={usersPaging.page}
            totalPages={usersPaging.totalPages}
            totalItems={usersPaging.totalItems}
            pageSize={usersPaging.pageSize}
            onChange={usersPaging.setPage}
              onPageSizeChange={usersPaging.setPageSize}
          />
        </CardContent>
      </Card>

      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Sửa tài khoản: ${editing.name}` : 'Thêm tài khoản WiFi mới'}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="wifi-user-form" loading={saving}>
              {editing ? 'Lưu thay đổi' : 'Tạo tài khoản'}
            </Button>
          </div>
        }
      >
        <form id="wifi-user-form" onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Tên đăng nhập" required>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Mật khẩu">
              <Input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>
            <Field label="Gói cước (Profile)">
              <Select
                value={form.profile}
                onChange={(v) => setForm({ ...form, profile: v })}
                options={profileOptions.map((p) => ({ value: p, label: p }))}
              />
            </Field>
            <Field label="Trạng thái">
              <Select
                value={form.disabled}
                onChange={(v) => setForm({ ...form, disabled: v })}
                options={[
                  { value: 'false', label: 'Hoạt động' },
                  { value: 'true', label: 'Vô hiệu hóa' },
                ]}
              />
            </Field>
            <Field label="Giới hạn thời gian (VD: 2h, 1d)">
              <Input
                value={form['limit-uptime']}
                onChange={(e) => setForm({ ...form, 'limit-uptime': e.target.value })}
                placeholder="VD: 1d, 3h30m"
              />
            </Field>
            <Field label="Giới hạn dung lượng (bytes)">
              <Input
                value={form['limit-bytes-total']}
                onChange={(e) => setForm({ ...form, 'limit-bytes-total': e.target.value })}
                placeholder="VD: 1073741824 (1GB)"
              />
            </Field>
          </div>
          <Field label="Ghi chú">
            <Input value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
          </Field>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(extendTarget)}
        onClose={() => setExtendTarget(null)}
        title={`Gia hạn thời gian: ${extendTarget?.name ?? ''}`}
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setExtendTarget(null)}>
              Hủy
            </Button>
            <Button
              type="button"
              onClick={async () => {
                if (!extendTarget || !extendTime.trim()) return;
                try {
                  await wifiApi.extendUser(extendTarget['.id'], extendTime.trim());
                  toast.success(`Đã gia hạn thêm ${extendTime}`);
                  setExtendTarget(null);
                  load();
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Gia hạn thất bại');
                }
              }}
            >
              Gia hạn
            </Button>
          </div>
        }
      >
        <Field label="Thời gian cộng thêm (VD: 30m, 2h, 1d)">
          <Input value={extendTime} onChange={(e) => setExtendTime(e.target.value)} />
        </Field>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await wifiApi.deleteUser(deleteTarget['.id']);
            toast.success(`Đã xóa ${deleteTarget.name}`);
            setDeleteTarget(null);
            load();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Xóa thất bại');
          }
        }}
        tone="danger"
        title="Xóa tài khoản WiFi?"
        description={`Xóa tài khoản "${deleteTarget?.name ?? ''}" khỏi MikroTik Hotspot?`}
        confirmLabel="Xóa"
      />
    </div>
  );
}
