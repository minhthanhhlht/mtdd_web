import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle, Tooltip, cn } from '../../components/ui';
import type { AttendanceSummaryDay } from '../../api';

export interface AttendanceCalendarProps {
  month: string; // 'YYYY-MM'
  days: AttendanceSummaryDay[];
  onMonthChange: (nextMonth: string) => void;
  onSelectDay?: (day: string) => void;
  selectedDay?: string;
}

export const LEAVE_LABELS: Record<'ca_ngay' | 'sang' | 'chieu', string> = {
  ca_ngay: 'Nghỉ cả ngày',
  sang: 'Nghỉ buổi sáng',
  chieu: 'Nghỉ buổi chiều',
};

const WEEKDAYS = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'];

const TONES = {
  done: {
    label: 'Đủ 8 giờ trong văn phòng',
    dot: 'bg-success/80',
    border: 'border-success/35',
    ring: 'ring-2 ring-success/50 border-success/60',
    head: 'bg-[var(--success-soft)] text-[var(--success-fg)] border-b border-success/20',
    body: 'bg-[var(--success-soft)]/60 text-fg',
  },
  short: {
    label: 'Vào muộn (sau 08:30)',
    dot: 'bg-danger/80',
    border: 'border-danger/35',
    ring: 'ring-2 ring-danger/50 border-danger/60',
    head: 'bg-[var(--danger-soft)] text-[var(--danger-fg)] border-b border-danger/20',
    body: 'bg-[var(--danger-soft)]/60 text-fg',
  },
  leave: {
    label: 'Nghỉ cả ngày',
    dot: 'bg-danger/80',
    border: 'border-danger/35',
    ring: 'ring-2 ring-danger/50 border-danger/60',
    head: 'bg-[var(--danger-soft)] text-[var(--danger-fg)] border-b border-danger/20',
    body: 'bg-[var(--danger-soft)]/60 text-fg',
  },
  warn: {
    label: 'Chưa đủ 8 giờ',
    dot: 'bg-warning/80',
    border: 'border-warning/35',
    ring: 'ring-2 ring-warning/50 border-warning/60',
    head: 'bg-[var(--warning-soft)] text-[var(--warning-fg)] border-b border-warning/20',
    body: 'bg-[var(--warning-soft)]/60 text-fg',
  },
  inside: {
    label: 'Hôm nay chưa đủ giờ (đang ở công ty hoặc chưa tới 16:30)',
    dot: 'bg-primary/85',
    border: 'border-primary/35',
    ring: 'ring-2 ring-primary/50 border-primary/60',
    head: 'bg-[var(--primary-soft)] text-[var(--primary-soft-fg)] border-b border-primary/20',
    body: 'bg-[var(--primary-soft)]/60 text-fg',
  },
};

const pad2 = (n: number) => String(n).padStart(2, '0');
const hms = (value?: string | null) => (value ? String(value).slice(11, 19) : '--:--:--');

function formatMinutes(total: number): string {
  if (!total) return '0 phút';
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours === 0) return `${minutes} phút`;
  return minutes === 0 ? `${hours} giờ` : `${hours} giờ ${pad2(minutes)} phút`;
}

const shortMinutes = (total: number) => (total >= 60 ? `${Math.floor(total / 60)}g${pad2(total % 60)}` : `${total}p`);

function toneOf(entry: AttendanceSummaryDay): keyof typeof TONES {
  if (entry.nghi === 'ca_ngay') return entry.nghi_da_log ? 'done' : 'leave';
  if (entry.sai_khung) return 'short';
  if (entry.du_gio) return 'done';
  return entry.dang_o_cong_ty || entry.chua_den_han ? 'inside' : 'warn';
}

function overtimeText(entry: AttendanceSummaryDay): string {
  if (entry.du_phut > 0) return `Dư: ${formatMinutes(entry.du_phut)}`;
  if (entry.du_gio) return `Đủ ${formatMinutes(entry.yeu_cau_phut)}`;
  return `Thiếu: ${formatMinutes(entry.thieu_phut)}`;
}

function leaveHintText(entry: AttendanceSummaryDay): string {
  if (entry.co_the_ra_ngay) return 'Có thể ra về ngay';
  const text = `Dự kiến ra: ${String(entry.ra_som_nhat ?? '').slice(11, 19)}`;
  return entry.dang_o_cong_ty ? text : `Vào lại ngay, ${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`;
}

function DayTooltip({ entry, title }: { entry: AttendanceSummaryDay; title: string }) {
  return (
    <div className="flex flex-col gap-0.5 py-0.5 text-xs">
      <div className="font-semibold">{title}</div>
      {entry.nghi && <div>{LEAVE_LABELS[entry.nghi]}</div>}
      {(entry.luot ?? []).map((r, idx) => (
        <div key={`${r.loai}-${r.thoi_gian}-${idx}`} className="flex gap-2 tabular-nums">
          <span className="w-7">{r.loai === 'vao' ? 'Vào' : 'Ra'}</span>
          <span>{String(r.thoi_gian).slice(11, 19)}</span>
          {r.lap && <span className="opacity-70">(quẹt lặp, không tính)</span>}
        </div>
      ))}
      {entry.ra_tu_dong && (
        <div className="flex gap-2 tabular-nums opacity-85">
          <span className="w-7">Ra</span>
          <span>{String(entry.ra_tu_dong).slice(11, 19)}</span>
          <span>(tự tính, quên quẹt)</span>
        </div>
      )}
    </div>
  );
}

function DayCell({
  entry,
  day,
  monthNum,
  isToday,
  title,
  selected = false,
  onSelect,
}: {
  entry: AttendanceSummaryDay;
  day: number;
  monthNum: number;
  isToday: boolean;
  title: string;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const tone = TONES[toneOf(entry)];
  return (
    <Tooltip content={<DayTooltip entry={entry} title={title} />} className="flex w-full h-full">
      <div
        tabIndex={onSelect ? 0 : undefined}
        role={onSelect ? 'button' : undefined}
        aria-pressed={onSelect ? selected : undefined}
        onClick={onSelect}
        onKeyDown={
          onSelect
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect();
                }
              }
            : undefined
        }
        className={cn(
          'flex w-full h-full min-h-[104px] flex-col overflow-hidden rounded-lg border outline-none transition-all',
          tone.border,
          onSelect ? 'cursor-pointer hover:brightness-[0.98]' : 'cursor-default',
          (isToday || selected) && tone.ring,
        )}
      >
        <div className={cn('flex items-center justify-between gap-1 px-2 py-1 text-[11px] font-semibold tabular-nums', tone.head)}>
          <span>
            {pad2(day)}/{pad2(monthNum)}
          </span>
          <span className="truncate">
            {entry.nghi === 'ca_ngay' && !entry.vao_dau
              ? 'Nghỉ'
              : `${hms(entry.vao_dau)} – ${entry.dang_o_cong_ty ? '--:--:--' : hms(entry.ra_tu_dong ?? entry.ra_cuoi)}`}
          </span>
        </div>
        <div className={cn('flex flex-1 items-start gap-2 px-2 py-2', tone.body)}>
          {entry.nghi === 'ca_ngay' && entry.so_lan_vao === 0 ? (
            <div className={cn('text-xs font-bold', entry.nghi_da_log ? 'text-[var(--success-fg)]' : 'text-[var(--danger-fg)]')}>
              {entry.nghi_da_log ? 'Nghỉ cả ngày (Đã log)' : 'Nghỉ cả ngày'}
            </div>
          ) : (
            <>
              <div className="flex w-9 shrink-0 flex-col items-center leading-tight">
                <span className="text-lg font-bold tabular-nums">{entry.so_lan_vao}</span>
                <span className="whitespace-nowrap text-[10px] text-fg-muted">lần vào</span>
              </div>
              <div className="min-w-0 text-[11px] leading-snug space-y-0.5">
                {entry.nghi && (
                  <div className="font-bold">
                    {LEAVE_LABELS[entry.nghi]} (cần {formatMinutes(entry.yeu_cau_phut)})
                  </div>
                )}
                <div className="tabular-nums">
                  Trong VP: <strong>{formatMinutes(entry.tong_phut)}</strong>
                </div>
                <div className="tabular-nums">
                  <strong>{overtimeText(entry)}</strong>
                </div>
                {entry.ra_som_nhat && (
                  <div className="font-semibold tabular-nums text-primary">{leaveHintText(entry)}</div>
                )}
                {(entry.canh_bao ?? []).map((note) => (
                  <div key={note} className="tabular-nums text-[var(--danger-fg)] font-medium">
                    {note}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </Tooltip>
  );
}

export default function AttendanceCalendar({
  month,
  days,
  onMonthChange,
  onSelectDay,
  selectedDay = '',
}: AttendanceCalendarProps) {
  const [year, mon] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(year, mon - 1, 1)).getUTCDay() + 6) % 7;
  const cellCount = Math.ceil((offset + daysInMonth) / 7) * 7;
  const todayKey = new Date().toLocaleDateString('sv-SE');
  const [tooltipDay, setTooltipDay] = useState<string | null>(null);

  const byDay = useMemo(() => new Map((days ?? []).map((entry) => [entry.ngay, entry])), [days]);
  const counted = (days ?? []).filter((entry) => !(entry.nghi === 'ca_ngay' && entry.so_lan_vao === 0));
  const totalMinutes = (days ?? []).reduce((sum, entry) => sum + entry.tong_phut, 0);
  const enough = counted.filter((entry) => entry.du_gio && !entry.sai_khung).length;
  const short = counted.length - enough;

  const selectedEntry = selectedDay ? byDay.get(selectedDay) : undefined;
  const selectedInMonth = selectedDay.startsWith(`${month}-`);

  return (
    <Card>
      <CardHeader className="space-y-3 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button type="button" size="icon" variant="secondary" onClick={() => onMonthChange(shiftMonth(month, -1))}>
              <ChevronLeft className="size-4" />
            </Button>
            <CardTitle>
              Tháng {pad2(mon)}/{year}
            </CardTitle>
            <Button type="button" size="icon" variant="secondary" onClick={() => onMonthChange(shiftMonth(month, 1))}>
              <ChevronRight className="size-4" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onMonthChange(todayKey.slice(0, 7))}
            >
              Tháng này
            </Button>
          </div>
          <div className="text-xs sm:text-sm text-fg-muted tabular-nums">
            <strong className="text-[var(--success-fg)]">{enough}</strong> ngày đạt quy định ·{' '}
            <strong className="text-[var(--warning-fg)]">{short}</strong> ngày chưa đạt · Tổng{' '}
            <strong className="text-fg">{formatMinutes(totalMinutes)}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-muted">
          {Object.entries(TONES).map(([key, tone]) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span className={cn('size-3 rounded-sm', tone.dot)} />
              <span>{tone.label}</span>
            </span>
          ))}
          <span>
            Giờ trong văn phòng = các khoảng vào→ra, trừ nghỉ trưa 12:00–13:00. Rê chuột (hoặc chạm) vào ngày để xem từng lượt.
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1.5 md:gap-2">
            {WEEKDAYS.map((name) => (
              <div key={name} className="py-1 text-center text-[10px] md:text-xs font-semibold text-fg-muted">
                {name}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5 md:gap-2 md:auto-rows-fr">
            {Array.from({ length: cellCount }, (_, index) => {
              const day = index - offset + 1;
              if (day < 1 || day > daysInMonth) {
                return (
                  <div
                    key={`empty-${index}`}
                    className="h-full min-h-[56px] md:min-h-[104px] rounded-lg border border-border bg-surface-2/40 opacity-45"
                  />
                );
              }
              const key = `${month}-${pad2(day)}`;
              const entry = byDay.get(key);
              const weekday = WEEKDAYS[index % 7];
              const title = `${weekday}, ${pad2(day)}/${pad2(mon)}/${year}`;
              const isToday = key === todayKey;
              const isSelected = selectedDay === key;

              if (!entry) {
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      onSelectDay?.(key);
                      setTooltipDay(null);
                    }}
                    className={cn(
                      'h-full w-full min-h-[56px] md:min-h-[104px] flex flex-col items-start rounded-lg border border-border bg-surface-2/50 px-2 py-1 text-left text-xs text-fg-muted tabular-nums hover:bg-surface-2 cursor-pointer',
                      (isToday || isSelected) && 'ring-2 ring-primary',
                    )}
                  >
                    {pad2(day)}
                  </button>
                );
              }

              const tone = TONES[toneOf(entry)];
              return (
                <div key={key} className="min-w-0 h-full">
                  <div className="hidden md:block h-full">
                    <DayCell
                      entry={entry}
                      day={day}
                      monthNum={mon}
                      isToday={isToday}
                      title={title}
                      selected={isSelected}
                      onSelect={() => onSelectDay?.(key)}
                    />
                  </div>
                  <div className="md:hidden h-full">
                    <Tooltip content={<DayTooltip entry={entry} title={title} />} className="flex w-full h-full">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectDay?.(key);
                          setTooltipDay(tooltipDay === key ? null : key);
                        }}
                        className={cn(
                          'flex min-h-[56px] h-full w-full flex-col overflow-hidden rounded-md border p-0 cursor-pointer transition-all', tone.border, (isToday || isSelected) && tone.ring,
                        )}
                      >
                        <span className={cn('px-1 py-0.5 text-center text-[11px] font-semibold tabular-nums', tone.head)}>
                          {pad2(day)}
                        </span>
                        <span className={cn('flex flex-1 items-center justify-center px-0.5 text-[11px] font-medium tabular-nums', tone.body)}>
                          {entry.nghi === 'ca_ngay' && entry.so_lan_vao === 0 ? 'Nghỉ' : shortMinutes(entry.tong_phut)}
                        </span>
                      </button>
                    </Tooltip>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {selectedInMonth && (
          <div className="md:hidden pt-2 border-t border-border">
            {selectedEntry ? (
              <DayCell
                entry={selectedEntry}
                day={Number(selectedDay.slice(8, 10))}
                monthNum={mon}
                isToday={selectedDay === todayKey}
                title={`${WEEKDAYS[(offset + Number(selectedDay.slice(8, 10)) - 1) % 7]}, ${selectedDay.slice(8, 10)}/${selectedDay.slice(5, 7)}/${selectedDay.slice(0, 4)}`}
              />
            ) : (
              <p className="text-sm text-fg-muted">
                Ngày {selectedDay.slice(8, 10)}/{selectedDay.slice(5, 7)}/{selectedDay.slice(0, 4)} chưa có lượt chấm công nào.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
