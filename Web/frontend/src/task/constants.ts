import type { BadgeTone } from '../components/ui';

export const ISSUE_TYPES = ['QnA', 'Process'] as const;
export const ISSUE_STATUSES = ['Mở', 'Đã xử lý'] as const;

export const DEFAULT_ASSIGNER = 'Ngo Hai Nhu';

export const TASK_CODE_PREFIX = 'PP000017-';
export const PWIRE_NUMBER_PATTERN = /^PP000017-\d+$/;
export const PWIRE_NUMBER_MESSAGE =
  'Số Pwire phải bắt đầu bằng PP000017- và sau dấu - chỉ gồm chữ số, ví dụ PP000017-205779';
export const LINK_MESSAGE = 'Link Pwire phải là địa chỉ bắt đầu bằng http:// hoặc https://';

export const REPORT_CUTOFF_TIME = '16:30';

export const PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100, 200] as const;

export const STATUS_COLOR_OPTIONS: Record<string, { label: string; tone: BadgeTone }> = {
  gray: { label: 'Xám', tone: 'slate' },
  blue: { label: 'Xanh dương', tone: 'info' },
  orange: { label: 'Cam', tone: 'warning' },
  purple: { label: 'Tím', tone: 'violet' },
  green: { label: 'Xanh lá', tone: 'success' },
  red: { label: 'Đỏ', tone: 'danger' },
  yellow: { label: 'Vàng', tone: 'warning' },
};

export function isHttpUrl(value: unknown): boolean {
  return /^https?:\/\/\S+$/i.test(String(value ?? '').trim());
}

export function sanitizePwireNumber(next: string, previous?: string): string {
  if (
    previous &&
    !previous.toUpperCase().startsWith(TASK_CODE_PREFIX) &&
    !next.toUpperCase().startsWith(TASK_CODE_PREFIX)
  ) {
    return next;
  }
  let rest = next;
  if (next.toUpperCase().startsWith(TASK_CODE_PREFIX)) rest = next.slice(TASK_CODE_PREFIX.length);
  else if (TASK_CODE_PREFIX.startsWith(next.toUpperCase())) rest = '';
  return TASK_CODE_PREFIX + rest.replace(/\D/g, '');
}

export function getNow(): string {
  return new Date().toLocaleString('sv-SE').slice(0, 16);
}

export function toInputDateTime(value?: string | null): string {
  if (!value) return '';
  const text = String(value);
  return text.length === 10 ? `${text}T00:00` : `${text.slice(0, 10)}T${text.slice(11, 16)}`;
}

export function fromInputDateTime(value: string): string {
  return value ? value.replace('T', ' ') : '';
}

export function formatDateTime(value?: string | null): string {
  return value ? String(value).slice(0, 19) : '—';
}
