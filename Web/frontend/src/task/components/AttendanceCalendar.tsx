import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, cn } from '../../components/ui';
import type { AttendanceSummaryDay } from '../../api';

export interface AttendanceCalendarProps {
  month: string; // 'YYYY-MM'
  days: AttendanceSummaryDay[];
  onMonthChange: (nextMonth: string) => void;
  onSelectDay?: (day: string) => void;
  selectedDay?: string;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}g${m > 0 ? String(m).padStart(2, '0') : ''}` : `${m}p`;
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function AttendanceCalendar({
  month,
  days,
  onMonthChange,
  onSelectDay,
  selectedDay,
}: AttendanceCalendarProps) {
  const [year, mon] = month.split('-').map(Number);
  const firstDay = new Date(Date.UTC(year, mon - 1, 1));
  const totalDays = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const offset = (firstDay.getUTCDay() + 6) % 7; // Monday = 0
  const byDate = new Map(days.map((d) => [d.ngay, d]));
  const today = new Date().toLocaleDateString('sv-SE');

  const cells: Array<string | null> = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: totalDays }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle>Lịch chấm công tháng {mon}/{year}</CardTitle>
        <div className="flex items-center gap-1">
          <Button type="button" size="icon" variant="secondary" onClick={() => onMonthChange(shiftMonth(month, -1))}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => onMonthChange(new Date().toLocaleDateString('sv-SE').slice(0, 7))}
          >
            Tháng này
          </Button>
          <Button type="button" size="icon" variant="secondary" onClick={() => onMonthChange(shiftMonth(month, 1))}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-fg-muted mb-1.5">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((dateStr, idx) => {
            if (!dateStr) return <div key={`empty-${idx}`} className="min-h-[68px]" />;
            const info = byDate.get(dateStr);
            const isToday = dateStr === today;
            const isSelected = dateStr === selectedDay;
            const dayNum = Number(dateStr.slice(8, 10));
            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => onSelectDay?.(dateStr)}
                className={cn(
                  'min-h-[68px] rounded-lg border p-1.5 text-left flex flex-col justify-between transition-colors cursor-pointer',
                  isSelected
                    ? 'border-primary bg-[var(--info-soft)]'
                    : isToday
                      ? 'border-primary/60 bg-surface-2/60'
                      : 'border-border bg-surface hover:bg-surface-2/50',
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={cn('text-xs font-semibold tabular-nums', isToday ? 'text-primary' : 'text-fg')}>
                    {dayNum}
                  </span>
                  {info?.dang_o_cong_ty && <span className="size-2 rounded-full bg-success" title="Đang ở công ty" />}
                </div>
                <div className="space-y-0.5">
                  {info?.nghi_loai && (
                    <Badge tone="warning" className="text-[10px] px-1 py-0">
                      {info.nghi_loai === 'ca_ngay' ? 'Nghỉ' : info.nghi_loai === 'sang' ? 'Nghỉ sáng' : 'Nghỉ chiều'}
                    </Badge>
                  )}
                  {info && info.phut_lam > 0 && (
                    <div
                      className={cn(
                        'text-[11px] font-medium tabular-nums',
                        info.du_gio ? 'text-[var(--success-fg)]' : 'text-fg-muted',
                      )}
                    >
                      {formatMinutes(info.phut_lam)}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
