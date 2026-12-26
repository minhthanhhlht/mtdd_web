export interface PasswordRuleItem {
  ok: boolean;
  text: string;
}

export function getPasswordRules(newPassword: string, oldPassword: string, confirm: string): PasswordRuleItem[] {
  return [
    { ok: newPassword.length >= 8, text: 'Tối thiểu 8 ký tự' },
    { ok: /[A-Z]/.test(newPassword), text: 'Có ít nhất 1 ký tự viết hoa' },
    { ok: /[^A-Za-z0-9]/.test(newPassword), text: 'Có ít nhất 1 ký tự đặc biệt' },
    { ok: newPassword.length > 0 && newPassword !== oldPassword, text: 'Khác mật khẩu hiện tại' },
    { ok: confirm.length > 0 && confirm === newPassword, text: 'Nhập lại khớp với mật khẩu mới' },
  ];
}

export function validateNewPassword(newPassword: string, oldPassword: string): string | undefined {
  if (newPassword.length < 8) return 'Mật khẩu mới tối thiểu 8 ký tự';
  if (!/[A-Z]/.test(newPassword)) return 'Mật khẩu mới phải có ít nhất 1 ký tự viết hoa';
  if (!/[^A-Za-z0-9]/.test(newPassword)) return 'Mật khẩu mới phải có ít nhất 1 ký tự đặc biệt';
  if (newPassword === oldPassword) return 'Mật khẩu mới phải khác mật khẩu hiện tại';
  return undefined;
}
