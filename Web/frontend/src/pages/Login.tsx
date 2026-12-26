import { useState, type FormEvent } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { login, setupAccount } from '../api';
import AuthLayout from '../components/AuthLayout';
import PasswordField from '../components/PasswordField';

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
          <Text>Hãy tạo tài khoản đầu tiên ngay trên máy chủ (mở http://127.0.0.1:608 trên máy chủ).</Text>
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

  const status = (key: keyof LoginErrors) =>
    errors[key] ? ({ type: 'error', message: errors[key] } as const) : undefined;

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
        <TextInput
          label="Tên đăng nhập"
          htmlName="ten_dang_nhap"
          autoComplete="username"
          size="lg"
          hasAutoFocus
          value={name}
          onChange={setName}
          status={status('name')}
        />
        <PasswordField
          label="Mật khẩu"
          htmlName="mat_khau"
          autoComplete={canSetup ? 'new-password' : 'current-password'}
          size="lg"
          value={password}
          onChange={setPassword}
          status={status('password')}
        />
        {canSetup && (
          <PasswordField
            label="Nhập lại mật khẩu"
            htmlName="mat_khau_nhap_lai"
            autoComplete="new-password"
            size="lg"
            value={confirm}
            onChange={setConfirm}
            status={status('confirm')}
          />
        )}
        <CheckboxInput label="Ghi nhớ đăng nhập" value={remember} onChange={setRemember} htmlName="ghi_nho" />
        {errors.form && <Banner status="error" title={errors.form} />}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          width="100%"
          label={saving ? 'Đang xử lý...' : canSetup ? 'Tạo tài khoản' : 'Đăng nhập'}
          isDisabled={saving}
        />
      </form>
    </AuthLayout>
  );
}
