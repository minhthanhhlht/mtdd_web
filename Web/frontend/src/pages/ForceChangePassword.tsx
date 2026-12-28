import { useState, type FormEvent } from 'react';
import { Circle, CircleCheck, KeyRound } from 'lucide-react';
import { changePassword } from '../api';
import { useAuth } from '../components/AuthContext';
import AuthLayout from '../components/AuthLayout';
import PasswordField from '../components/PasswordField';
import UserChip from '../components/UserChip';
import { Alert, Button } from '../components/ui';
import { getPasswordRules, validateNewPassword } from '../utils/password-policy';

interface PasswordErrors {
  old?: string;
  new?: string;
  confirm?: string;
  form?: string;
}

export default function ForceChangePassword() {
  const { user, reload, logout } = useAuth();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<PasswordErrors>({});
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found: PasswordErrors = {};
    if (!oldPassword) found.old = 'Vui lòng nhập mật khẩu hiện tại';
    const newErr = validateNewPassword(newPassword, oldPassword);
    if (newErr) found.new = newErr;
    if (confirm !== newPassword) found.confirm = 'Mật khẩu nhập lại không khớp';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await changePassword({ mat_khau_cu: oldPassword, mat_khau_moi: newPassword });
      await reload();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Có lỗi xảy ra';
      setErrors({ form: message });
    } finally {
      setSaving(false);
    }
  };

  const rules = getPasswordRules(newPassword, oldPassword, confirm);

  return (
    <AuthLayout
      title="Bạn cần đổi mật khẩu"
      icon={KeyRound}
      subtitle="Tài khoản này đang dùng mật khẩu mặc định/do quản trị viên đặt. Hãy đặt mật khẩu mới để tiếp tục."
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-fg-muted">Tài khoản:</span>
          <UserChip name={user?.ten_dang_nhap ?? ''} />
        </div>
        <input type="text" name="username" autoComplete="username" value={user?.ten_dang_nhap ?? ''} readOnly hidden />
        <PasswordField
          label="Mật khẩu hiện tại"
          name="mat_khau_old"
          autoComplete="current-password"
          value={oldPassword}
          onChange={(v) => {
            setOldPassword(v);
            setErrors({});
          }}
          error={errors.old}
        />
        <PasswordField
          label="Mật khẩu mới"
          name="mat_khau_new"
          autoComplete="new-password"
          value={newPassword}
          onChange={(v) => {
            setNewPassword(v);
            setErrors({});
          }}
          error={errors.new}
        />
        <PasswordField
          label="Nhập lại mật khẩu mới"
          name="mat_khau_confirm"
          autoComplete="new-password"
          value={confirm}
          onChange={(v) => {
            setConfirm(v);
            setErrors({});
          }}
          error={errors.confirm}
        />
        <ul className="flex flex-col gap-1.5 text-sm">
          {rules.map((rule) => (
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
        <div className="flex gap-2">
          <Button type="submit" variant="primary" size="lg" loading={saving}>
            {saving ? 'Đang lưu...' : 'Đổi mật khẩu'}
          </Button>
          <Button size="lg" variant="secondary" onClick={logout}>
            Đăng xuất
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
