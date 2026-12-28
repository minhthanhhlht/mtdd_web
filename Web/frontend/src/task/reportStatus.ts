import type { BadgeTone } from '../components/ui';
import type { TaskItem } from '../api';
import { REPORT_CUTOFF_TIME } from './constants';

export type ReportLevel = 'early' | 'after' | 'unknown_time' | 'pending' | 'late' | 'missed';

export const REPORT_LEVEL_TONE: Record<ReportLevel, BadgeTone> = {
  early: 'warning',
  after: 'success',
  unknown_time: 'slate',
  pending: 'danger',
  late: 'danger',
  missed: 'danger',
};

function toDateKey(date: Date): string {
  return date.toLocaleDateString('sv-SE');
}

function shortDate(dateKey: string): string {
  return `${dateKey.slice(8, 10)}/${dateKey.slice(5, 7)}`;
}

function daysBetween(from: string, to: string): number {
  return Math.round((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86400000);
}

export function getReportStatus(task: TaskItem, now = new Date()): {
  level: ReportLevel;
  label: string;
  updatedToday: boolean;
  updatedAt?: string;
  updatedAtFull?: string;
} {
  const today = toDateKey(now);
  const nowTime = now.toLocaleTimeString('sv-SE').slice(0, 5);
  const last = task.ngay_cap_nhat_cuoi;
  if (last === today) {
    if (!task.gio_cap_nhat_cuoi) {
      return { level: 'unknown_time', label: `Đã cập nhật ${shortDate(today)} (chưa có giờ)`, updatedToday: true };
    }
    const updatedAt = String(task.gio_cap_nhat_cuoi).slice(0, 16);
    const level: ReportLevel = updatedAt.slice(11, 16) < REPORT_CUTOFF_TIME ? 'early' : 'after';
    return {
      level,
      label: `Đã cập nhật lúc ${String(task.gio_cap_nhat_cuoi).slice(0, 19)}`,
      updatedToday: true,
      updatedAt,
      updatedAtFull: String(task.gio_cap_nhat_cuoi).slice(0, 19),
    };
  }
  const createdBeforeToday = String(task.tao_luc ?? '').slice(0, 10) < today;
  const yesterday = toDateKey(new Date(now.getTime() - 86400000));
  if (createdBeforeToday && (!last || last < yesterday)) {
    const label = last
      ? `Quá hạn cập nhật, lần cuối ${shortDate(last)} (${daysBetween(last, today)} ngày trước)`
      : 'Quá hạn cập nhật, chưa từng cập nhật';
    return { level: 'missed', label, updatedToday: false };
  }
  if (nowTime >= REPORT_CUTOFF_TIME) return { level: 'late', label: 'Chưa cập nhật', updatedToday: false };
  return { level: 'pending', label: `Chưa cập nhật (chốt lúc ${REPORT_CUTOFF_TIME})`, updatedToday: false };
}
