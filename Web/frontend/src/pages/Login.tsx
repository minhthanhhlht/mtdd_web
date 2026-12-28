import { useState, type FormEvent } from 'react';
import { login, setupAccount } from '../api';
import AuthLayout from '../components/AuthLayout';
import PasswordField from '../components/PasswordField';
import { Alert, Button, Card, CardContent, Checkbox, Field, Input } from '../components/ui';

interface LoginProps {
  needsSetup: boolean;
  canSetup: boolean;
  onDone: () => Promise<void>;
}

interface LoginErrors {
  name?: string;
  password?: string;
  confirm?: string;
  form?: string;
}

export default function Login({ needsSetup, canSetup, onDone }: LoginProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [saving, setSaving] = useState(false);

  if (needsSetup && !canSetup) {
    return (
      <AuthLayout title="Chưa có tài khoản">
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-fg">
              Hãy tạo tài khoản đầu tiên ngay trên máy chủ (mở http://127.0.0.1:608 trên máy chủ).
            </p>
          </CardContent>
        </Card>
      </AuthLayout>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found: LoginErrors = {};
    if (!name.trim()) found.name = 'Vui lòng nhập tên đăng nhập';
    if (!password) found.password = 'Vui lòng nhập mật khẩu';
    if (canSetup && confirm !== password) found.confirm = 'Mật khẩu nhập lại không khớp';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const body = { ten_dang_nhap: name.trim(), mat_khau: password, ghi_nho: remember };
      await (canSetup ? setupAccount(body) : login(body));
      await onDone();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Có lỗi xảy ra';
      setErrors({ form: message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthLayout
      title={canSetup ? 'Tạo tài khoản đầu tiên' : 'Đăng nhập'}
      subtitle={
        canSetup
          ? 'Tài khoản này sẽ là quản trị viên.'
          : 'Chào mừng quay lại, hãy đăng nhập để tiếp tục.'
      }
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Tên đăng nhập" error={errors.name}>
          <Input
            name="ten_dang_nhap"
            autoComplete="username"
            autoFocus
            value={name}
            invalid={Boolean(errors.name)}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <PasswordField
          label="Mật khẩu"
          name="mat_khau"
          autoComplete={canSetup ? 'new-password' : 'current-password'}
          value={password}
          onChange={setPassword}
          error={errors.password}
        />
        {canSetup && (
          <PasswordField
            label="Nhập lại mật khẩu"
            name="mat_khau_nhap_lai"
            autoComplete="new-password"
            value={confirm}
            onChange={setConfirm}
            error={errors.confirm}
          />
        )}
        <Checkbox
          label="Ghi nhớ đăng nhập"
          checked={remember}
          onChange={setRemember}
        />
        {errors.form && <Alert tone="danger">{errors.form}</Alert>}
        <Button type="submit" variant="primary" size="lg" loading={saving} className="w-full">
          {saving ? 'Đang xử lý...' : canSetup ? 'Tạo tài khoản' : 'Đăng nhập'}
        </Button>
      </form>
    </AuthLayout>
  );
}
