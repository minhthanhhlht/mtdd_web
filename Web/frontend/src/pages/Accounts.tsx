import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { Selector } from '@astryxdesign/core/Selector';
import { pixel, proportional } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Camera, Circle, CircleCheck, Trash2 } from 'lucide-react';
import {
  changePassword,
  createUser,
  deleteUser,
  listUsers,
  updateProfile,
  updateUser,
  type ProfilePayload,
  type StorageSummary,
  type UserItem,
} from '../api';
import { useAuth } from '../components/AuthContext';
import DataTable from '../components/DataTable';
import { useDialog } from '../components/DialogContext';
import PasswordField from '../components/PasswordField';
import RowMenu from '../components/RowMenu';
import { ErrorBox } from '../components/StateMessage';
import { useToast } from '../components/Toast';
import { getPasswordRules, validateNewPassword } from '../utils/password-policy';

const ROLE_OPTIONS: Array<'user' | 'admin'> = ['user', 'admin'];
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
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        <Heading level={2}>Thông tin cá nhân</Heading>

        <div className="flex flex-wrap items-center gap-4 py-1">
          <Avatar
            name={form.ho_ten || me?.ten_dang_nhap || ''}
            src={form.anh_dai_dien || undefined}
            size={64}
            tooltip={false}
          />
          <div className="flex flex-col gap-2">
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleAvatarChange} />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                label="Chọn ảnh"
                icon={<Icon icon={Camera} />}
                onClick={() => fileRef.current?.click()}
              />
              {form.anh_dai_dien && (
                <Button
                  size="sm"
                  variant="ghost"
                  label="Xóa ảnh"
                  icon={<Icon icon={Trash2} />}
                  onClick={() => setForm((f) => ({ ...f, anh_dai_dien: '' }))}
                />
              )}
            </div>
            <Text type="supporting">Hỗ trợ PNG, JPG, WebP (tự động thu gọn vừa khung).</Text>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextInput
            label="Họ và tên"
            placeholder="Ví dụ: Nguyễn Văn A"
            value={form.ho_ten}
            onChange={(v) => setForm((f) => ({ ...f, ho_ten: v }))}
          />
          <TextInput
            label="Chức vụ / Bộ phận"
            placeholder="Ví dụ: Developer"
            value={form.chuc_vu}
            onChange={(v) => setForm((f) => ({ ...f, chuc_vu: v }))}
          />
          <TextInput
            type="email"
            label="Email"
            placeholder="name@example.com"
            value={form.email}
            onChange={(v) => setForm((f) => ({ ...f, email: v }))}
          />
          <TextInput
            type="tel"
            label="Số điện thoại"
            placeholder="09xx xxx xxx"
            value={form.so_dien_thoai}
            onChange={(v) => setForm((f) => ({ ...f, so_dien_thoai: v }))}
          />
        </div>

        <TextArea
          label="Giới thiệu"
          placeholder="Ghi chú ngắn về bản thân..."
          rows={3}
          value={form.gioi_thieu}
          onChange={(v) => setForm((f) => ({ ...f, gioi_thieu: v }))}
        />

        {error && <Banner status="error" title={error} />}
        <div>
          <Button
            type="submit"
            variant="primary"
            label={saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
            isDisabled={saving}
          />
        </div>
      </form>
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

  const field = (key: 'old' | 'next' | 'confirm', label: string) => (
    <PasswordField
      label={label}
      htmlName={`mat_khau_${key}`}
      autoComplete={key === 'old' ? 'current-password' : 'new-password'}
      value={values[key]}
      onChange={(v) => {
        setValues({ ...values, [key]: v });
        setErrors({});
      }}
      status={errors[key] ? { type: 'error', message: errors[key] } : undefined}
    />
  );

  return (
    <Card>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
          <Heading level={2}>Đổi mật khẩu của tôi</Heading>
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={me?.ten_dang_nhap ?? ''}
            readOnly
            hidden
          />
          {field('old', 'Mật khẩu hiện tại')}
          {field('next', 'Mật khẩu mới')}
          {field('confirm', 'Nhập lại mật khẩu mới')}
          <ul className="flex flex-col gap-1.5">
            {getPasswordRules(values.next, values.old, values.confirm).map((rule) => (
              <li key={rule.text} className="flex items-center gap-2">
                <span className={rule.ok ? 'text-(--color-text-success)' : 'text-(--color-text-secondary)'}>
                  <Icon icon={rule.ok ? CircleCheck : Circle} size="sm" />
                </span>
                <Text color={rule.ok ? 'primary' : 'secondary'}>{rule.text}</Text>
              </li>
            ))}
          </ul>
          {errors.form && <Banner status="error" title={errors.form} />}
        <div>
          <Button
            type="submit"
            variant="primary"
            label={saving ? 'Đang lưu...' : 'Đổi mật khẩu'}
            isDisabled={saving}
          />
        </div>
      </form>
    </Card>
  );
}

type UserRow = UserItem & Record<string, unknown>;

function ManageUsers() {
  const toast = useToast();
  const dialog = useDialog();
  const { user: me } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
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
        setUsers(data.items as UserRow[]);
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

  const setQuota = async (u: UserRow) => {
    const initial = u.han_muc_luu_tru ? String(Math.round((u.han_muc_luu_tru / GB_BYTES) * 10) / 10) : '';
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

  const resetPassword = async (u: UserRow) => {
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

  const remove = async (u: UserRow) => {
    const ok = await dialog.confirm({
      title: 'Xóa tài khoản',
      message: `Xóa tài khoản "${u.ten_dang_nhap}"?`,
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (ok) run(() => deleteUser(u.id), 'Đã xóa tài khoản');
  };

  const columns = [
    {
      key: 'ten_dang_nhap',
      header: 'Tên đăng nhập',
      width: proportional(1, { minWidth: 160 }),
      renderCell: (u: UserRow) => (
        <span>
          {u.ten_dang_nhap}
          {u.bat_buoc_doi_mat_khau ? (
            <span className="ml-2">
              <Badge variant="warning" label="chưa đổi mật khẩu" />
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'vai_tro',
      header: 'Vai trò',
      width: pixel(135),
      renderCell: (u: UserRow) => (
        <Selector
          label={`Vai trò của ${u.ten_dang_nhap}`}
          isLabelHidden
          width={110}
          value={u.vai_tro}
          options={ROLE_OPTIONS}
          onChange={(v) => v && run(() => updateUser(u.id, { vai_tro: v as 'admin' | 'user' }), 'Đã đổi vai trò')}
        />
      ),
    },
    {
      key: 'han_muc_luu_tru',
      header: 'Hạn mức',
      width: pixel(120),
      renderCell: (u: UserRow) => (
        <span className="tabular-nums text-(--color-text-secondary)">
          {u.vai_tro === 'admin' ? 'Toàn kho' : formatQuotaGB(u.han_muc_luu_tru)}
        </span>
      ),
    },
    {
      key: 'tao_luc',
      header: 'Tạo lúc',
      width: pixel(165),
      renderCell: (u: UserRow) => <span className="tabular-nums">{formatDateTime(u.tao_luc)}</span>,
    },
    {
      key: 'so_phien',
      header: 'Số phiên',
      width: pixel(85),
      renderCell: (u: UserRow) => <span className="tabular-nums">{u.so_phien ?? 0}</span>,
    },
    {
      key: 'thao_tac',
      header: '',
      width: pixel(55),
      renderCell: (u: UserRow) => (
        <RowMenu
          items={[
            ...(u.vai_tro !== 'admin'
              ? [{ label: 'Đặt hạn mức (GB)', icon: 'edit' as const, onClick: () => setQuota(u) }]
              : []),
            { label: 'Đặt lại mật khẩu', icon: 'key', onClick: () => resetPassword(u) },
            {
              label: 'Xóa tài khoản',
              icon: 'trash',
              danger: true,
              disabled: u.ten_dang_nhap === me?.ten_dang_nhap,
              onClick: () => remove(u),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <Card>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Heading level={2}>Quản lý tài khoản</Heading>
          {summary && (
            <Text color="secondary">
              Đã cấp: <Text weight="semibold">{formatQuotaSize(summary.allocatedTotal)}</Text>
              {summary.totalLimit !== null && (
                <>
                  {' · '}Còn lại: <Text weight="semibold">{formatQuotaSize(summary.remaining)}</Text>
                  {' / '}
                  {formatQuotaSize(summary.totalLimit)}
                </>
              )}
            </Text>
          )}
        </div>
        <form onSubmit={add} noValidate className="flex flex-wrap items-end gap-3">
          <TextInput
            label="Tên đăng nhập"
            htmlName="ten_dang_nhap"
            autoComplete="off"
            value={form.ten_dang_nhap}
            onChange={(v) => setForm({ ...form, ten_dang_nhap: v })}
          />
          <TextInput
            label="Mật khẩu"
            htmlName="mat_khau"
            autoComplete="off"
            value={form.mat_khau}
            onChange={(v) => setForm({ ...form, mat_khau: v })}
          />
          <Selector
            label="Vai trò"
            width={120}
            value={form.vai_tro}
            options={ROLE_OPTIONS}
            onChange={(v) => setForm({ ...form, vai_tro: (v as 'admin' | 'user') ?? 'user' })}
          />
          <TextInput
            label="Hạn mức (GB)"
            htmlName="han_muc_gb"
            placeholder="Không giới hạn"
            value={form.han_muc_gb}
            onChange={(v) => setForm({ ...form, han_muc_gb: v })}
          />
          <div className="flex h-8 items-center">
            <Button type="submit" variant="primary" label="Thêm tài khoản" />
          </div>
        </form>
        <ErrorBox message={error} onRetry={load} />
        <DataTable<UserRow> minWidth={720} data={users} columns={columns} idKey="id" density="compact" />
      </div>
    </Card>
  );
}

export default function Accounts({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();
  return (
    <div className="flex flex-col gap-4">
      {!embedded && <Heading level={1}>Tài khoản</Heading>}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 items-start">
        <ProfileCard />
        <ChangeOwnPassword />
      </div>
      {user?.vai_tro === 'admin' && <ManageUsers />}
    </div>
  );
}
