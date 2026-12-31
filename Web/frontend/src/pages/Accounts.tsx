import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Circle, CircleCheck, Trash2 } from 'lucide-react';
import {
  changePassword,
  createUser,
  deleteUser,
  listUsers,
  resetUserSalaryPin,
  updateProfile,
  updateUser,
  type ProfilePayload,
  type StorageSummary,
  type UserItem,
} from '../api';
import { useAuth } from '../components/AuthContext';
import { useDialog } from '../components/DialogContext';
import PasswordField from '../components/PasswordField';
import RowMenu from '../components/RowMenu';
import { ErrorBox } from '../components/StateMessage';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Pagination,
  Select,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  Textarea,
  usePagination,
  useToast,
} from '../components/ui';
import { getPasswordRules, validateNewPassword } from '../utils/password-policy';

const ROLE_OPTIONS = [
  { value: 'user', label: 'user' },
  { value: 'admin', label: 'admin' },
];
const GB_BYTES = 1024 * 1024 * 1024;

function formatDateTime(value?: string) {
  return value ? String(value).slice(0, 19) : '—';
}

function formatQuotaSize(bytes?: number | null) {
  if (bytes === undefined || bytes === null) return 'Không giới hạn';
  if (bytes === 0) return '0 GB';
  const tb = 1024 * GB_BYTES;
  if (bytes >= tb) {
    const v = bytes / tb;
    return `${Number.isInteger(v) ? v : v.toFixed(1)} TB`;
  }
  const gb = bytes / GB_BYTES;
  return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
}

function formatQuotaGB(bytes?: number | null) {
  if (!bytes) return 'Không giới hạn';
  const gb = bytes / GB_BYTES;
  return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
}

function parseGBInput(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const gb = Number(trimmed);
  if (!Number.isFinite(gb) || gb <= 0) return NaN;
  return Math.round(gb * GB_BYTES);
}

function resizeAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxSize = 256;
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Không xử lý được ảnh'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không đọc được tệp ảnh'));
    };
    img.src = objectUrl;
  });
}

function ProfileCard() {
  const toast = useToast();
  const { user: me, reload } = useAuth();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState<ProfilePayload>({
    ho_ten: me?.ho_ten ?? '',
    email: me?.email ?? '',
    so_dien_thoai: me?.so_dien_thoai ?? '',
    chuc_vu: me?.chuc_vu ?? '',
    gioi_thieu: me?.gioi_thieu ?? '',
    anh_dai_dien: me?.anh_dai_dien ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!me) return;
    setForm({
      ho_ten: me.ho_ten ?? '',
      email: me.email ?? '',
      so_dien_thoai: me.so_dien_thoai ?? '',
      chuc_vu: me.chuc_vu ?? '',
      gioi_thieu: me.gioi_thieu ?? '',
      anh_dai_dien: me.anh_dai_dien ?? '',
    });
  }, [me]);

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn tệp hình ảnh');
      return;
    }
    try {
      const dataUrl = await resizeAvatarToDataUrl(file);
      setForm((f) => ({ ...f, anh_dai_dien: dataUrl }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không xử lý được ảnh');
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await updateProfile(form);
      await reload();
      toast.success('Đã cập nhật hồ sơ cá nhân');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không cập nhật được hồ sơ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Thông tin cá nhân</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-4 py-1">
            <Avatar
              name={form.ho_ten || me?.ten_dang_nhap || ''}
              src={form.anh_dai_dien || undefined}
              size="xl"
            />
            <div className="flex flex-col gap-2">
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleAvatarChange} />
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                  <Camera className="size-3.5" />
                  <span>Chọn ảnh</span>
                </Button>
                {form.anh_dai_dien && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setForm((f) => ({ ...f, anh_dai_dien: '' }))}
                  >
                    <Trash2 className="size-3.5" />
                    <span>Xóa ảnh</span>
                  </Button>
                )}
              </div>
              <p className="text-xs text-fg-muted">Hỗ trợ PNG, JPG, WebP (tự động thu gọn vừa khung).</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Họ và tên">
              <Input
                placeholder="Ví dụ: Nguyễn Văn A"
                value={form.ho_ten}
                onChange={(e) => setForm((f) => ({ ...f, ho_ten: e.target.value }))}
              />
            </Field>
            <Field label="Chức vụ / Bộ phận">
              <Input
                placeholder="Ví dụ: Developer"
                value={form.chuc_vu}
                onChange={(e) => setForm((f) => ({ ...f, chuc_vu: e.target.value }))}
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                placeholder="name@example.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </Field>
            <Field label="Số điện thoại">
              <Input
                type="tel"
                placeholder="09xx xxx xxx"
                value={form.so_dien_thoai}
                onChange={(e) => setForm((f) => ({ ...f, so_dien_thoai: e.target.value }))}
              />
            </Field>
          </div>

          <Field label="Giới thiệu">
            <Textarea
              placeholder="Ghi chú ngắn về bản thân..."
              rows={3}
              value={form.gioi_thieu}
              onChange={(e) => setForm((f) => ({ ...f, gioi_thieu: e.target.value }))}
            />
          </Field>

          {error && <Alert tone="danger">{error}</Alert>}
          <div>
            <Button type="submit" variant="primary" loading={saving}>
              {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

interface OwnPasswordErrors {
  old?: string;
  next?: string;
  confirm?: string;
  form?: string;
}

function ChangeOwnPassword() {
  const toast = useToast();
  const { user: me } = useAuth();
  const [values, setValues] = useState({ old: '', next: '', confirm: '' });
  const [errors, setErrors] = useState<OwnPasswordErrors>({});
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found: OwnPasswordErrors = {};
    if (!values.old) found.old = 'Vui lòng nhập mật khẩu hiện tại';
    const nextErr = validateNewPassword(values.next, values.old);
    if (nextErr) found.next = nextErr;
    if (values.confirm !== values.next) found.confirm = 'Mật khẩu nhập lại không khớp';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await changePassword({ mat_khau_cu: values.old, mat_khau_moi: values.next });
      toast.success('Đã đổi mật khẩu');
      setValues({ old: '', next: '', confirm: '' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Có lỗi xảy ra';
      setErrors({ form: message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Đổi mật khẩu của tôi</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-3">
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={me?.ten_dang_nhap ?? ''}
            readOnly
            hidden
          />
          <PasswordField
            label="Mật khẩu hiện tại"
            name="mat_khau_old"
            autoComplete="current-password"
            value={values.old}
            onChange={(v) => {
              setValues({ ...values, old: v });
              setErrors({});
            }}
            error={errors.old}
          />
          <PasswordField
            label="Mật khẩu mới"
            name="mat_khau_new"
            autoComplete="new-password"
            value={values.next}
            onChange={(v) => {
              setValues({ ...values, next: v });
              setErrors({});
            }}
            error={errors.next}
          />
          <PasswordField
            label="Nhập lại mật khẩu mới"
            name="mat_khau_confirm"
            autoComplete="new-password"
            value={values.confirm}
            onChange={(v) => {
              setValues({ ...values, confirm: v });
              setErrors({});
            }}
            error={errors.confirm}
          />
          <ul className="flex flex-col gap-1.5 text-sm">
            {getPasswordRules(values.next, values.old, values.confirm).map((rule) => (
              <li key={rule.text} className="flex items-center gap-2">
                {rule.ok ? (
                  <CircleCheck className="size-4 text-success shrink-0" />
                ) : (
                  <Circle className="size-4 text-fg-subtle shrink-0" />
                )}
                <span className={rule.ok ? 'text-fg' : 'text-fg-muted'}>{rule.text}</span>
              </li>
            ))}
          </ul>
          {errors.form && <Alert tone="danger">{errors.form}</Alert>}
          <div>
            <Button type="submit" variant="primary" loading={saving}>
              {saving ? 'Đang lưu...' : 'Đổi mật khẩu'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function ManageUsers() {
  const toast = useToast();
  const dialog = useDialog();
  const { user: me, reload } = useAuth();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [summary, setSummary] = useState<StorageSummary | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState<{
    ten_dang_nhap: string;
    mat_khau: string;
    vai_tro: 'admin' | 'user';
    han_muc_gb: string;
  }>({
    ten_dang_nhap: '',
    mat_khau: '',
    vai_tro: 'user',
    han_muc_gb: '',
  });

  const load = useCallback(() => {
    listUsers()
      .then((data) => {
        setUsers(data.items);
        setSummary(data.storageSummary ?? null);
        setError('');
      })
      .catch((err) => {
        const message = err instanceof Error ? err.message : 'Có lỗi xảy ra';
        setError(message);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<unknown>, message?: string) => {
    try {
      await action();
      if (message) toast.success(message);
      load();
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Có lỗi xảy ra');
      return false;
    }
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const quotaBytes = parseGBInput(form.han_muc_gb);
    if (Number.isNaN(quotaBytes)) {
      toast.error('Hạn mức (GB) phải là số dương hoặc để trống');
      return;
    }
    if (
      await run(
        () =>
          createUser({
            ten_dang_nhap: form.ten_dang_nhap,
            mat_khau: form.mat_khau,
            vai_tro: form.vai_tro,
            han_muc_luu_tru: quotaBytes,
          }),
        'Đã tạo tài khoản (người dùng sẽ phải đổi mật khẩu ở lần đăng nhập đầu)',
      )
    ) {
      setForm({ ten_dang_nhap: '', mat_khau: '', vai_tro: 'user', han_muc_gb: '' });
    }
  };

  const setQuota = async (u: UserItem) => {
    const initial = u.han_muc_luu_tru
      ? String(Math.round((u.han_muc_luu_tru / GB_BYTES) * 10) / 10)
      : '';
    const availableForUser =
      summary?.remaining !== null && summary?.remaining !== undefined
        ? summary.remaining + (u.han_muc_luu_tru ?? 0)
        : null;
    const hint =
      availableForUser !== null
        ? ` Còn lại tối đa cho tài khoản này: ${formatQuotaSize(availableForUser)}.`
        : '';
    const input = await dialog.prompt({
      title: `Hạn mức lưu trữ cho ${u.ten_dang_nhap}`,
      message: `Nhập số GB (để trống nếu không giới hạn).${hint}`,
      inputLabel: 'Hạn mức (GB)',
      initialValue: initial,
      placeholder: 'Ví dụ: 10',
      confirmLabel: 'Lưu',
      validate: (v) => {
        const parsed = parseGBInput(v);
        return Number.isNaN(parsed) ? 'Vui lòng nhập số dương hợp lệ hoặc để trống' : '';
      },
    });
    if (input === null) return;
    const quotaBytes = parseGBInput(input);
    run(
      () => updateUser(u.id, { han_muc_luu_tru: quotaBytes }),
      quotaBytes ? `Đã đặt hạn mức ${formatQuotaGB(quotaBytes)}` : 'Đã bỏ giới hạn dung lượng',
    );
  };

  const resetPassword = async (u: UserItem) => {
    const password = await dialog.prompt({
      title: `Đặt lại mật khẩu cho ${u.ten_dang_nhap}`,
      inputLabel: 'Mật khẩu mới',
      inputType: 'password',
      confirmLabel: 'Đặt lại',
      validate: (v) => (v.length < 4 ? 'Mật khẩu tối thiểu 4 ký tự' : ''),
    });
    if (password) {
      run(() => updateUser(u.id, { mat_khau: password }), 'Đã đặt lại mật khẩu');
    }
  };

  const resetPin = async (u: UserItem) => {
    const ok = await dialog.confirm({
      title: `Reset mã PIN xem lương cho ${u.ten_dang_nhap}?`,
      message: 'Mã PIN cũ sẽ bị xóa. Lần tới khi bấm Hiện (PIN), tài khoản này có thể thiết lập mã PIN mới.',
      confirmLabel: 'Reset PIN',
    });
    if (!ok) return;
    await run(async () => {
      await resetUserSalaryPin(u.id);
      if (u.ten_dang_nhap === me?.ten_dang_nhap) await reload();
    }, `Đã reset mã PIN xem lương cho ${u.ten_dang_nhap}`);
  };

  const remove = async (u: UserItem) => {
    const ok = await dialog.confirm({
      title: 'Xóa tài khoản',
      message: `Xóa tài khoản "${u.ten_dang_nhap}"?`,
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (ok) run(() => deleteUser(u.id), 'Đã xóa tài khoản');
  };

  const usersPaging = usePagination(users, 10);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>Quản lý tài khoản</CardTitle>
        {summary && (
          <p className="text-xs text-fg-muted">
            Đã cấp: <span className="font-semibold text-fg">{formatQuotaSize(summary.allocatedTotal)}</span>
            {summary.totalLimit !== null && (
              <>
                {' · '}Còn lại:{' '}
                <span className="font-semibold text-fg">{formatQuotaSize(summary.remaining)}</span>
                {' / '}
                {formatQuotaSize(summary.totalLimit)}
              </>
            )}
          </p>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form onSubmit={add} noValidate className="flex flex-wrap items-end gap-3">
          <Field label="Tên đăng nhập" className="w-full sm:w-48">
            <Input
              name="ten_dang_nhap"
              autoComplete="off"
              value={form.ten_dang_nhap}
              onChange={(e) => setForm({ ...form, ten_dang_nhap: e.target.value })}
            />
          </Field>
          <Field label="Mật khẩu" className="w-full sm:w-44">
            <Input
              name="mat_khau"
              autoComplete="off"
              value={form.mat_khau}
              onChange={(e) => setForm({ ...form, mat_khau: e.target.value })}
            />
          </Field>
          <Field label="Vai trò" className="w-28">
            <Select
              value={form.vai_tro}
              options={ROLE_OPTIONS}
              onChange={(v) => setForm({ ...form, vai_tro: (v as 'admin' | 'user') ?? 'user' })}
            />
          </Field>
          <Field label="Hạn mức (GB)" className="w-full sm:w-36">
            <Input
              name="han_muc_gb"
              placeholder="Không giới hạn"
              value={form.han_muc_gb}
              onChange={(e) => setForm({ ...form, han_muc_gb: e.target.value })}
            />
          </Field>
          <Button type="submit" variant="primary">
            Thêm tài khoản
          </Button>
        </form>

        <ErrorBox message={error} onRetry={load} />

        <Table>
          <TableHead>
            <TableRow>
              <TableTh>Tên đăng nhập</TableTh>
              <TableTh>Vai trò</TableTh>
              <TableTh>Hạn mức</TableTh>
              <TableTh>Tạo lúc</TableTh>
              <TableTh numeric>Số phiên</TableTh>
              <TableTh className="w-14" />
            </TableRow>
          </TableHead>
          <TableBody>
            {usersPaging.pagedItems.map((u) => (
              <TableRow key={u.id}>
                <TableTd>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-fg">{u.ten_dang_nhap}</span>
                    {Boolean(u.bat_buoc_doi_mat_khau) && (
                      <Badge tone="warning">chưa đổi mật khẩu</Badge>
                    )}
                  </div>
                </TableTd>
                <TableTd>
                  <div className="w-28">
                    <Select
                      value={u.vai_tro}
                      options={ROLE_OPTIONS}
                      onChange={(v) =>
                        v && run(() => updateUser(u.id, { vai_tro: v as 'admin' | 'user' }), 'Đã đổi vai trò')
                      }
                    />
                  </div>
                </TableTd>
                <TableTd className="tabular-nums text-fg-muted">
                  {u.vai_tro === 'admin' ? 'Toàn kho' : formatQuotaGB(u.han_muc_luu_tru)}
                </TableTd>
                <TableTd className="tabular-nums text-fg-muted">{formatDateTime(u.tao_luc)}</TableTd>
                <TableTd numeric className="tabular-nums">
                  {u.so_phien ?? 0}
                </TableTd>
                <TableTd>
                  <RowMenu
                    items={[
                      ...(u.vai_tro !== 'admin'
                        ? [{ label: 'Đặt hạn mức (GB)', icon: 'edit' as const, onClick: () => setQuota(u) }]
                        : []),
                      { label: 'Đặt lại mật khẩu', icon: 'key', onClick: () => resetPassword(u) },
                      { label: 'Reset mã PIN lương', icon: 'key', onClick: () => resetPin(u) },
                      {
                        label: 'Xóa tài khoản',
                        icon: 'trash',
                        danger: true,
                        disabled: u.ten_dang_nhap === me?.ten_dang_nhap,
                        onClick: () => remove(u),
                      },
                    ]}
                  />
                </TableTd>
              </TableRow>
            ))}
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
  );
}

export default function Accounts({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();
  return (
    <div className="flex flex-col gap-5">
      {!embedded && <h1 className="text-xl font-bold tracking-tight text-fg">Tài khoản</h1>}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 items-start">
        <ProfileCard />
        <ChangeOwnPassword />
      </div>
      {user?.vai_tro === 'admin' && <ManageUsers />}
    </div>
  );
}
