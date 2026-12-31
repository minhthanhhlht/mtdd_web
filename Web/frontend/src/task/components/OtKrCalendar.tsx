import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calculator, CheckCircle2, ChevronLeft, ChevronRight, Clock, Eye, EyeOff, KeyRound, Plus, Trash2 } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  Field,
  Input,
  Pagination,
  Select,
  Switch,
  Table,
  TableBody,
  TableEmpty,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  Textarea,
  cn,
  usePagination,
  useToast,
} from '../../components/ui';
import { deleteOtKrLog, listOtKrLogs, lockSalaryPin, saveOtKrLog, setSalaryPin, updateUserSettings, verifySalaryPin, type OtKrLogItem } from '../../api';
import { useAuth } from '../../components/AuthContext';

const WEEKDAYS = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'];

const pad2 = (n: number) => String(n).padStart(2, '0');
const dayDisplay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`;
}

function defaultCycleBounds(month: string) {
  const [y, m] = month.split('-').map(Number);
  const prev = new Date(Date.UTC(y, m - 2, 21));
  const end = new Date(Date.UTC(y, m - 1, 20));
  return {
    from: `${prev.getUTCFullYear()}-${pad2(prev.getUTCMonth() + 1)}-${pad2(prev.getUTCDate())}`,
    to: `${end.getUTCFullYear()}-${pad2(end.getUTCMonth() + 1)}-${pad2(end.getUTCDate())}`,
  };
}

function monthBounds(month: string) {
  const [y, m] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return {
    from: `${month}-01`,
    to: `${month}-${pad2(lastDay)}`,
  };
}

function countWeekdays(from: string, to: string): number {
  if (!from || !to || from > to) return 0;
  let count = 0;
  const cur = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (cur <= end) {
    const dow = cur.getUTCDay();
    if (dow !== 0 && dow !== 6) count += 1;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return count;
}

function isWeekday(day: string): boolean {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay();
  return dow !== 0 && dow !== 6;
}

const OT_KR_LABELS: Record<OtKrLogItem['loai'], string> = {
  ot: 'OT',
  nghi_kr: 'Nghỉ Hàn Quốc',
  nghi_phep: 'Nghỉ phép',
};

const OT_MULTIPLIER_OPTIONS = [
  { value: '1.5', label: '1.5x (150% — Ngày thường, ban ngày)' },
  { value: '2', label: '2.0x (200% — T7/CN ban ngày hoặc Đêm thường chưa OT ngày)' },
  { value: '2.1', label: '2.1x (210% — Ngày thường, ban đêm đã OT ngày)' },
  { value: '2.7', label: '2.7x (270% — T7/CN, ban đêm 22h–06h)' },
  { value: '3', label: '3.0x (300% — Ngày lễ / Tết, ban ngày)' },
  { value: '3.9', label: '3.9x (390% — Ngày lễ / Tết, ban đêm 22h–06h)' },
];

const formatVnd = (amount: number) => `${Math.round(amount).toLocaleString('vi-VN')} đ`;
const formatVndInput = (val: number | string) => {
  const digits = String(val).replace(/\D/g, '');
  return digits ? Number(digits).toLocaleString('vi-VN') : '';
};
const parseVndInput = (val: string) => Number(val.replace(/\D/g, '') || 0);

const OT_TONES = {
  logged: {
    label: 'Đã log',
    dot: 'bg-success/80',
    border: 'border-success/35',
    ring: 'ring-2 ring-success/50 border-success/60',
    head: 'bg-[var(--success-soft)] text-[var(--success-fg)] border-b border-success/20',
    body: 'bg-[var(--success-soft)]/60 text-fg',
  },
  pending: {
    label: 'Chưa log OT / Ngày nghỉ (Hàn Quốc)',
    dot: 'bg-danger/80',
    border: 'border-danger/35',
    ring: 'ring-2 ring-danger/50 border-danger/60',
    head: 'bg-[var(--danger-soft)] text-[var(--danger-fg)] border-b border-danger/20',
    body: 'bg-[var(--danger-soft)]/60 text-fg',
  },
};

export default function OtKrCalendar({
  month,
  onMonthChange,
}: {
  month: string;
  onMonthChange: (nextMonth: string) => void;
}) {
  const { user, reload } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<OtKrLogItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [salaryInput, setSalaryInput] = useState('');
  const [savingSalary, setSavingSalary] = useState(false);
  const [salaryRevealed, setSalaryRevealed] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'verify' | 'setup' | 'change' | null>(null);
  const [pinValue, setPinValue] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [currentPinValue, setCurrentPinValue] = useState('');
  const [pinSaving, setPinSaving] = useState(false);
  const hasSalaryPin = Boolean(user?.settings?.hasSalaryPin);

  const initialCycle = useMemo(() => defaultCycleBounds(month), [month]);
  const [rangeFrom, setRangeFrom] = useState(initialCycle.from);
  const [rangeTo, setRangeTo] = useState(initialCycle.to);

  useEffect(() => {
    const cycle = defaultCycleBounds(month);
    setRangeFrom(cycle.from);
    setRangeTo(cycle.to);
  }, [month]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<OtKrLogItem | null>(null);
  const [formDay, setFormDay] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [formType, setFormType] = useState<OtKrLogItem['loai']>('ot');
  const [formHours, setFormHours] = useState('2');
  const [formMultiplier, setFormMultiplier] = useState('1.5');
  const [formLogged, setFormLogged] = useState(false);
  const [formNote, setFormNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const mBounds = monthBounds(month);
      const fetchFrom = rangeFrom && rangeFrom < mBounds.from ? rangeFrom : mBounds.from;
      const fetchTo = rangeTo && rangeTo > mBounds.to ? rangeTo : mBounds.to;
      const res = await listOtKrLogs({ from: fetchFrom, to: fetchTo });
      setItems(res.items ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được lịch OT / nghỉ Hàn Quốc');
    } finally {
      setLoading(false);
    }
  }, [month, rangeFrom, rangeTo, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const [year, mon] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(year, mon - 1, 1)).getUTCDay() + 6) % 7;
  const cellCount = Math.ceil((offset + daysInMonth) / 7) * 7;
  const todayKey = new Date().toLocaleDateString('sv-SE');

  const byDay = useMemo(() => {
    const map = new Map<string, OtKrLogItem[]>();
    for (const item of items) {
      const list = map.get(item.ngay);
      if (list) list.push(item);
      else map.set(item.ngay, [item]);
    }
    return map;
  }, [items]);
  const rangeItems = useMemo(
    () => items.filter((item) => (!rangeFrom || item.ngay >= rangeFrom) && (!rangeTo || item.ngay <= rangeTo)),
    [items, rangeFrom, rangeTo],
  );
  const standardDays = useMemo(() => countWeekdays(rangeFrom, rangeTo), [rangeFrom, rangeTo]);
  const standardHours = standardDays * 8;
  const loggedCount = rangeItems.filter((item) => item.da_log).length;
  const pendingCount = rangeItems.length - loggedCount;
  const totalOtHours = rangeItems.reduce((sum, item) => sum + (item.loai === 'ot' ? Number(item.gio_ot || 0) : 0), 0);
  const totalWeightedOtHours =
    Math.round(
      rangeItems.reduce(
        (sum, item) => sum + (item.loai === 'ot' ? Number(item.gio_ot || 0) * Number(item.he_so || 1.5) : 0),
        0,
      ) * 100,
    ) / 100;
  const loggedOtHours = rangeItems.reduce(
    (sum, item) => sum + (item.loai === 'ot' && item.da_log ? Number(item.gio_ot || 0) : 0),
    0,
  );

  const monthlySalary = Math.max(0, parseVndInput(salaryInput));
  const hourlyRate = standardHours > 0 && monthlySalary > 0 ? monthlySalary / standardHours : 0;

  const otSummary = useMemo(() => {
    const otSorted = [...rangeItems]
      .filter((item) => item.loai === 'ot' && Number(item.gio_ot || 0) > 0)
      .sort((a, b) => a.ngay.localeCompare(b.ngay) || a.id - b.id);

    let accHours = 0;
    let totalPay = 0;
    let taxFreePay = 0;
    let taxablePay = 0;
    const hoursByDay = new Map<string, number>();

    for (const item of otSorted) {
      const h = Number(item.gio_ot || 0);
      const mult = Number(item.he_so || 1.5);
      hoursByDay.set(item.ngay, (hoursByDay.get(item.ngay) ?? 0) + h);

      const remainingFree = Math.max(0, 40 - accHours);
      const freeH = Math.min(h, remainingFree);
      const taxH = Math.max(0, h - freeH);
      accHours += h;

      totalPay += hourlyRate * mult * h;
      taxFreePay += hourlyRate * mult * freeH;
      taxablePay += hourlyRate * mult * taxH;
    }

    let overDailyLimitDays = 0;
    for (const dayHours of hoursByDay.values()) {
      if (dayHours > 4) overDailyLimitDays += 1;
    }

    return {
      totalPay,
      taxFreePay,
      taxablePay,
      overMonthlyLimitHours: Math.max(0, accHours - 40),
      overDailyLimitDays,
    };
  }, [rangeItems, hourlyRate]);

  const pager = usePagination(rangeItems, 10);

  const startNewEntry = (dayKey: string) => {
    setEditingItem(null);
    setFormDay(dayKey);
    setFormType('ot');
    setFormHours('2');
    setFormMultiplier(isWeekday(dayKey) ? '1.5' : '2');
    setFormLogged(false);
    setFormNote('');
  };

  const startEditEntry = (item: OtKrLogItem) => {
    setEditingItem(item);
    setFormDay(item.ngay);
    setFormType(item.loai);
    setFormHours(String(item.gio_ot || 0));
    setFormMultiplier(
      item.loai === 'ot' && item.he_so ? String(Number(item.he_so)) : isWeekday(item.ngay) ? '1.5' : '2',
    );
    setFormLogged(item.da_log);
    setFormNote(item.ghi_chu ?? '');
  };

  const openForDay = (dayKey: string, specificItem?: OtKrLogItem) => {
    if (specificItem) {
      startEditEntry(specificItem);
    } else {
      startNewEntry(dayKey);
    }
    setModalOpen(true);
  };

  const handleSaveSalary = async () => {
    const val = Math.max(0, Math.round(parseVndInput(salaryInput)));
    setSavingSalary(true);
    try {
      await updateUserSettings({ otLuongThucTra: val });
      await reload();
      toast.success('Đã lưu mức lương cơ bản');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không lưu được mức lương');
    } finally {
      setSavingSalary(false);
    }
  };

  const openPinModal = (mode: 'verify' | 'setup' | 'change') => {
    setPinValue('');
    setPinConfirm('');
    setCurrentPinValue('');
    setPinModalMode(mode);
  };

  const handleToggleSalaryVisibility = () => {
    if (salaryRevealed) {
      setSalaryRevealed(false);
      setSalaryInput('');
      lockSalaryPin().catch(() => {});
      return;
    }
    openPinModal(hasSalaryPin ? 'verify' : 'setup');
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pin = pinValue.trim();
    if (!/^\d{4,8}$/.test(pin)) {
      toast.error('Mã PIN phải gồm 4 đến 8 chữ số');
      return;
    }
    setPinSaving(true);
    try {
      if (pinModalMode === 'verify') {
        const res = await verifySalaryPin(pin);
        setSalaryInput(res.otLuongThucTra > 0 ? formatVndInput(res.otLuongThucTra) : '');
        setSalaryRevealed(true);
        setPinModalMode(null);
      } else {
        if (pin !== pinConfirm.trim()) {
          toast.error('Mã PIN xác nhận không khớp');
          setPinSaving(false);
          return;
        }
        const res = await setSalaryPin({
          pin,
          currentPin: pinModalMode === 'change' ? currentPinValue.trim() : undefined,
        });
        await reload();
        setSalaryInput(res.otLuongThucTra > 0 ? formatVndInput(res.otLuongThucTra) : '');
        setSalaryRevealed(true);
        setPinModalMode(null);
        toast.success(pinModalMode === 'change' ? 'Đã đổi mã PIN xem lương' : 'Đã thiết lập mã PIN xem lương');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xác thực PIN thất bại');
    } finally {
      setPinSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDay) {
      toast.error('Vui lòng chọn ngày');
      return;
    }
    setSaving(true);
    try {
      await saveOtKrLog({
        id: editingItem?.id,
        ngay: formDay,
        loai: formType,
        da_log: formLogged,
        gio_ot: formType === 'ot' ? Number(formHours || 0) : 0,
        he_so: formType === 'ot' ? Number(formMultiplier || 1.5) : 0,
        ghi_chu: formNote.trim(),
      });
      toast.success(editingItem ? 'Đã cập nhật ghi chú' : 'Đã thêm ghi chú OT / nghỉ');
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (item: OtKrLogItem) => {
    try {
      await saveOtKrLog({
        id: item.id,
        ngay: item.ngay,
        loai: item.loai,
        da_log: !item.da_log,
        gio_ot: item.gio_ot,
        he_so: item.he_so,
        ghi_chu: item.ghi_chu,
      });
      toast.success(!item.da_log ? 'Đã đánh dấu là đã log' : 'Đã chuyển về chưa log');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cập nhật thất bại');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteOtKrLog(id);
      toast.success('Đã xóa ghi chú');
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xóa thất bại');
    }
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="space-y-3 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button type="button" size="icon" variant="secondary" onClick={() => onMonthChange(shiftMonth(month, -1))}>
                <ChevronLeft className="size-4" />
              </Button>
              <CardTitle>
                Lịch nghỉ & OT — Tháng {pad2(mon)}/{year}
              </CardTitle>
              <Button type="button" size="icon" variant="secondary" onClick={() => onMonthChange(shiftMonth(month, 1))}>
                <ChevronRight className="size-4" />
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => onMonthChange(todayKey.slice(0, 7))}>
                Tháng này
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-xs sm:text-sm text-fg-muted tabular-nums">
                <strong className="text-[var(--success-fg)]">{loggedCount}</strong> đã log ·{' '}
                <strong className="text-[var(--danger-fg)]">{pendingCount}</strong> chưa log / nghỉ · Tổng{' '}
                <strong className="text-fg">{totalOtHours}g OT</strong>
              </div>
              <Button type="button" size="sm" onClick={() => openForDay(todayKey)}>
                <Plus className="size-4" />
                Ghi chú ngày
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-2/50 px-3 py-2 text-xs">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
              <span className="font-medium text-fg whitespace-nowrap">Kỳ công:</span>
              <input
                type="date"
                value={rangeFrom}
                onChange={(e) => setRangeFrom(e.target.value)}
                className="h-7 rounded-md border border-border bg-surface px-2 text-xs text-fg tabular-nums outline-none focus:border-primary"
                aria-label="Từ ngày"
              />
              <span className="text-fg-muted">→</span>
              <input
                type="date"
                value={rangeTo}
                onChange={(e) => setRangeTo(e.target.value)}
                className="h-7 rounded-md border border-border bg-surface px-2 text-xs text-fg tabular-nums outline-none focus:border-primary"
                aria-label="Đến ngày"
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs whitespace-nowrap"
                onClick={() => {
                  const cycle = defaultCycleBounds(month);
                  setRangeFrom(cycle.from);
                  setRangeTo(cycle.to);
                }}
              >
                21→20
              </Button>
            </div>
            <div className="flex flex-wrap lg:flex-nowrap items-center gap-x-3 gap-y-1 tabular-nums text-fg-muted lg:whitespace-nowrap">
              <span>
                Công chuẩn: <strong className="text-fg">{standardDays} ngày ({standardHours}g)</strong>
              </span>
              <span>
                OT: <strong className="text-primary">{totalOtHours}g</strong> (quy đổi{' '}
                <strong className="text-fg">{totalWeightedOtHours}g</strong> · đã log{' '}
                <strong className="text-[var(--success-fg)]">{loggedOtHours}g</strong>)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-muted">
            {Object.entries(OT_TONES).map(([key, tone]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span className={cn('size-3 rounded-sm', tone.dot)} />
                <span>{tone.label}</span>
              </span>
            ))}
            <span>Bấm vào bất kỳ ngày nào trên lịch để ghi chú OT, ngày nghỉ bên Hàn Quốc hoặc đánh dấu đã log.</span>
          </div>
        </CardHeader>

        <CardContent>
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
                      className="h-full min-h-[56px] md:min-h-[96px] rounded-lg border border-border bg-surface-2/40 opacity-45"
                    />
                  );
                }
                const key = `${month}-${pad2(day)}`;
                const dayEntries = byDay.get(key) ?? [];
                const isToday = key === todayKey;

                if (dayEntries.length === 0) {
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => openForDay(key)}
                      className={cn(
                        'h-full w-full min-h-[56px] md:min-h-[96px] flex flex-col items-start justify-between rounded-lg border border-border bg-surface-2/40 p-2 text-left text-xs text-fg-muted tabular-nums hover:bg-surface-2 cursor-pointer transition-all',
                        isToday && 'ring-2 ring-primary',
                      )}
                    >
                      <span className="font-semibold">{pad2(day)}/{pad2(mon)}</span>
                      <span className="hidden md:inline text-[11px] opacity-60">+ Thêm note</span>
                    </button>
                  );
                }

                const allLogged = dayEntries.every((e) => e.da_log);
                const loggedInDay = dayEntries.filter((e) => e.da_log).length;
                const firstEntry = dayEntries[0];
                const tone = allLogged ? OT_TONES.logged : OT_TONES.pending;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => openForDay(key)}
                    className={cn(
                      'flex h-full w-full min-h-[56px] md:min-h-[96px] flex-col overflow-hidden rounded-lg border text-left outline-none transition-all cursor-pointer hover:brightness-[0.98]',
                      tone.border,
                      isToday && tone.ring,
                    )}
                  >
                    <div className={cn('flex w-full items-center justify-between gap-1 px-2 py-1 text-[11px] font-semibold tabular-nums', tone.head)}>
                      <span>{pad2(day)}/{pad2(mon)}</span>
                      <span className="hidden sm:inline truncate">
                        {dayEntries.length > 1
                          ? `${loggedInDay}/${dayEntries.length} log`
                          : allLogged
                            ? 'Đã log'
                            : firstEntry.loai === 'nghi_kr'
                              ? 'Nghỉ HQ'
                              : firstEntry.loai === 'nghi_phep'
                                ? 'Nghỉ phép'
                                : 'Chưa log'}
                      </span>
                    </div>
                    <div className={cn('flex w-full flex-1 flex-col gap-0.5 px-2 py-1.5 text-[11px]', tone.body)}>
                      {dayEntries.map((entry) => (
                        <div
                          key={entry.id}
                          className={cn('font-bold leading-tight', entry.da_log ? 'text-[var(--success-fg)]' : 'text-[var(--danger-fg)]')}
                        >
                          {entry.loai === 'ot' ? `OT ${entry.gio_ot}g ×${Number(entry.he_so || 1.5)}` : OT_KR_LABELS[entry.loai]}
                        </div>
                      ))}
                      {dayEntries.length === 1 && firstEntry.ghi_chu && (
                        <div className="hidden md:line-clamp-2 text-[11px] text-fg-muted break-words">
                          {firstEntry.ghi_chu}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="size-4 text-primary" />
                <span>Tính lương OT & Thuế TNCN (Cập nhật 2026)</span>
              </CardTitle>
              <CardDescription>
                Lương giờ = Lương cơ bản / {standardHours}g công chuẩn · Tổng giờ OT quy đổi (× hệ số):{' '}
                <strong className="text-fg tabular-nums">{totalWeightedOtHours} giờ</strong> · Miễn thuế TNCN 100% trong trần 40g/tháng (NĐ 253/2026/NĐ-CP).
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {salaryRevealed ? (
                <>
                  <div className="relative">
                    <Input
                      type="text"
                      inputMode="numeric"
                      value={salaryInput}
                      onChange={(e) => setSalaryInput(formatVndInput(e.target.value))}
                      placeholder="Nhập lương cơ bản"
                      className="h-8 w-56 pr-11 text-xs tabular-nums"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-fg-muted">
                      VNĐ
                    </span>
                  </div>
                  <Button type="button" size="sm" variant="secondary" disabled={savingSalary} onClick={handleSaveSalary}>
                    Lưu lương
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={handleToggleSalaryVisibility}>
                    <EyeOff className="size-3.5" />
                    Ẩn
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => openPinModal('change')}>
                    <KeyRound className="size-3.5" />
                    Đổi PIN
                  </Button>
                </>
              ) : (
                <>
                  <Input
                    type="text"
                    readOnly
                    value="•••••••• VNĐ"
                    className="h-8 w-40 text-xs text-fg-muted tabular-nums cursor-default"
                    aria-label="Lương cơ bản đang ẩn"
                  />
                  <Button type="button" size="sm" variant="secondary" onClick={handleToggleSalaryVisibility}>
                    <Eye className="size-3.5" />
                    Hiện (PIN)
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg border border-border bg-surface-2/50 p-3">
              <div className="text-xs text-fg-muted">Lương giờ cơ bản</div>
              <div className="mt-1 text-base font-bold text-fg tabular-nums">
                {salaryRevealed ? `${formatVnd(hourlyRate)}/g` : '•••••• đ/g'}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-surface-2/50 p-3">
              <div className="text-xs text-fg-muted">Tổng tiền OT kỳ này</div>
              <div className="mt-1 text-base font-bold text-primary tabular-nums">
                {salaryRevealed ? formatVnd(otSummary.totalPay) : '•••••• đ'}
              </div>
            </div>
            <div className="rounded-lg border border-success/30 bg-[var(--success-soft)]/50 p-3">
              <div className="text-xs text-[var(--success-fg)]">Miễn thuế TNCN (≤ 40g)</div>
              <div className="mt-1 text-base font-bold text-[var(--success-fg)] tabular-nums">
                {salaryRevealed ? formatVnd(otSummary.taxFreePay) : '•••••• đ'}
              </div>
            </div>
            <div
              className={cn(
                'rounded-lg border p-3',
                otSummary.taxablePay > 0
                  ? 'border-danger/35 bg-[var(--danger-soft)]/50'
                  : 'border-border bg-surface-2/50',
              )}
            >
              <div className={cn('text-xs', otSummary.taxablePay > 0 ? 'text-[var(--danger-fg)]' : 'text-fg-muted')}>
                Chịu thuế TNCN (&gt; 40g)
              </div>
              <div className={cn('mt-1 text-base font-bold tabular-nums', otSummary.taxablePay > 0 ? 'text-[var(--danger-fg)]' : 'text-fg')}>
                {salaryRevealed ? formatVnd(otSummary.taxablePay) : '•••••• đ'}
              </div>
            </div>
          </div>

          {(otSummary.overMonthlyLimitHours > 0 || otSummary.overDailyLimitDays > 0) && (
            <Alert tone="warning" title="Lưu ý giới hạn luật lao động">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
                {otSummary.overMonthlyLimitHours > 0 && (
                  <span>Vượt trần 40 giờ/tháng ({otSummary.overMonthlyLimitHours}g sẽ chịu thuế TNCN).</span>
                )}
                {otSummary.overDailyLimitDays > 0 && (
                  <span>Có {otSummary.overDailyLimitDays} ngày OT vượt quá 4 giờ/ngày.</span>
                )}
              </div>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="size-4 text-primary" />
            <span>
              Danh sách ghi chú kỳ {rangeFrom ? dayDisplay(rangeFrom) : '—'} – {rangeTo ? dayDisplay(rangeTo) : '—'}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Ngày</TableTh>
                <TableTh>Loại</TableTh>
                <TableTh>Giờ OT</TableTh>
                <TableTh>Hệ số</TableTh>
                <TableTh>Giờ quy đổi</TableTh>
                <TableTh>Tiền OT</TableTh>
                <TableTh>Trạng thái</TableTh>
                <TableTh>Ghi chú</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {rangeItems.length === 0 ? (
                <TableEmpty colSpan={9} message={loading ? 'Đang tải...' : 'Chưa có ghi chú OT / nghỉ nào trong kỳ công này'} />
              ) : (
                pager.pagedItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableTd className="font-medium tabular-nums">{dayDisplay(item.ngay)}</TableTd>
                    <TableTd>
                      <Badge tone={item.loai === 'ot' ? 'primary' : item.loai === 'nghi_kr' ? 'danger' : 'amber'}>
                        {OT_KR_LABELS[item.loai]}
                      </Badge>
                    </TableTd>
                    <TableTd className="tabular-nums">{item.loai === 'ot' ? `${item.gio_ot} giờ` : '—'}</TableTd>
                    <TableTd className="tabular-nums">{item.loai === 'ot' ? `${Number(item.he_so || 1.5)}x` : '—'}</TableTd>
                    <TableTd className="tabular-nums font-medium text-primary">
                      {item.loai === 'ot'
                        ? `${Math.round(Number(item.gio_ot || 0) * Number(item.he_so || 1.5) * 100) / 100} giờ`
                        : '—'}
                    </TableTd>
                    <TableTd className="tabular-nums font-medium">
                      {item.loai === 'ot' && hourlyRate > 0
                        ? salaryRevealed
                          ? formatVnd(hourlyRate * Number(item.he_so || 1.5) * Number(item.gio_ot || 0))
                          : '•••••• đ'
                        : '—'}
                    </TableTd>
                    <TableTd>
                      <Badge tone={item.da_log ? 'success' : 'danger'}>
                        {item.da_log ? 'Đã log' : 'Chưa log'}
                      </Badge>
                    </TableTd>
                    <TableTd className="max-w-xs truncate text-fg-muted">{item.ghi_chu || '—'}</TableTd>
                    <TableTd className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button type="button" size="sm" variant="secondary" onClick={() => handleQuickToggle(item)}>
                          <CheckCircle2 className="size-3.5" />
                          <span>{item.da_log ? 'Bỏ log' : 'Đã log'}</span>
                        </Button>
                        <Button type="button" size="sm" variant="ghost" onClick={() => openForDay(item.ngay, item)}>
                          Sửa
                        </Button>
                        <Button type="button" size="icon" variant="ghost" onClick={() => handleDelete(item.id)} aria-label="Xóa">
                          <Trash2 className="size-4 text-danger" />
                        </Button>
                      </div>
                    </TableTd>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pagination
            page={pager.page}
            totalPages={pager.totalPages}
            totalItems={pager.totalItems}
            pageSize={pager.pageSize}
            onChange={pager.setPage}
            onPageSizeChange={pager.setPageSize}
            className="px-4 py-3 border-t border-border"
          />
        </CardContent>
      </Card>

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Ghi chú OT / Nghỉ Hàn Quốc (${dayDisplay(formDay)})`}
        description="Ngày chưa log OT hoặc ngày nghỉ sẽ hiển thị màu đỏ; ngày đã log sẽ chuyển sang màu xanh lá."
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <div>
              {editingItem && (
                <Button type="button" variant="danger" size="sm" onClick={() => handleDelete(editingItem.id)}>
                  <Trash2 className="size-4" />
                  Xóa ngày này
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
                Đóng
              </Button>
              <Button type="submit" form="ot-kr-form" size="sm" disabled={saving}>
                {editingItem ? 'Cập nhật ghi chú' : 'Thêm ghi chú'}
              </Button>
            </div>
          </div>
        }
      >
        {(byDay.get(formDay) ?? []).length > 0 && (
          <div className="mb-4 space-y-2 rounded-lg border border-border bg-surface-2/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-fg">
                Đã có {(byDay.get(formDay) ?? []).length} ghi chú trong ngày {dayDisplay(formDay)}
              </span>
              {editingItem && (
                <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => startNewEntry(formDay)}>
                  <Plus className="size-3.5" />
                  Thêm dòng mới
                </Button>
              )}
            </div>
            <div className="space-y-1.5">
              {(byDay.get(formDay) ?? []).map((entry) => (
                <div
                  key={entry.id}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs',
                    editingItem?.id === entry.id ? 'border-primary bg-[var(--primary-soft)]/40' : 'border-border bg-surface',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 font-medium">
                      <span>
                        {entry.loai === 'ot' ? `OT ${entry.gio_ot}g ×${Number(entry.he_so || 1.5)}` : OT_KR_LABELS[entry.loai]}
                      </span>
                      <Badge tone={entry.da_log ? 'success' : 'danger'}>
                        {entry.da_log ? 'Đã log' : 'Chưa log'}
                      </Badge>
                    </div>
                    {entry.ghi_chu && <div className="truncate text-[11px] text-fg-muted">{entry.ghi_chu}</div>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => startEditEntry(entry)}>
                      Sửa
                    </Button>
                    <Button type="button" size="icon" variant="ghost" className="size-7" onClick={() => handleDelete(entry.id)} aria-label="Xóa">
                      <Trash2 className="size-3.5 text-danger" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <form id="ot-kr-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Ngày">
              <Input type="date" value={formDay} onChange={(e) => setFormDay(e.target.value)} required />
            </Field>
            <Field label="Loại">
              <Select
                value={formType}
                onChange={(v) => setFormType(v as OtKrLogItem['loai'])}
                options={[
                  { value: 'ot', label: 'OT (Làm thêm giờ)' },
                  { value: 'nghi_kr', label: 'Ngày nghỉ bên Hàn Quốc' },
                  { value: 'nghi_phep', label: 'Nghỉ phép' },
                ]}
              />
            </Field>
          </div>

          {formType === 'ot' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Số giờ OT">
                  <Input
                    type="number"
                    min="0"
                    max="24"
                    step="0.5"
                    value={formHours}
                    onChange={(e) => setFormHours(e.target.value)}
                    placeholder="VD: 2 hoặc 2.5"
                  />
                </Field>
                <Field label="Hệ số OT">
                  <Select
                    value={formMultiplier}
                    onChange={setFormMultiplier}
                    options={OT_MULTIPLIER_OPTIONS}
                  />
                </Field>
              </div>
              <div className="rounded-lg border border-border bg-surface-2/50 px-3 py-2 text-xs text-fg-muted tabular-nums">
                Giờ OT quy đổi (× hệ số):{' '}
                <strong className="text-fg">
                  {Math.round(Number(formHours || 0) * Number(formMultiplier || 1.5) * 100) / 100} giờ
                </strong>
                {salaryRevealed && hourlyRate > 0 && (
                  <>
                    {' · '}Ước tính tiền OT:{' '}
                    <strong className="text-primary">
                      {formatVnd(hourlyRate * Number(formMultiplier || 1.5) * Number(formHours || 0))}
                    </strong>{' '}
                    ({formatVnd(hourlyRate)}/g × {formMultiplier} × {formHours || 0}g)
                  </>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between rounded-lg border border-border bg-surface-2/50 px-3 py-2.5">
            <div>
              <div className="text-sm font-medium text-fg">Đã log hệ thống</div>
              <div className="text-xs text-fg-muted">Bật xanh lá nếu đã log xong; tắt để bôi đỏ nhắc chưa log.</div>
            </div>
            <Switch checked={formLogged} onChange={setFormLogged} />
          </div>

          <Field label="Ghi chú">
            <Textarea
              rows={3}
              value={formNote}
              onChange={(e) => setFormNote(e.target.value)}
              placeholder="VD: OT deploy bản mới, hoặc Nghỉ lễ Chuseok / Tết..."
            />
          </Field>
        </form>
      </Dialog>

      <Dialog
        open={pinModalMode !== null}
        onClose={() => setPinModalMode(null)}
        title={
          pinModalMode === 'verify'
            ? 'Nhập mã PIN để xem lương'
            : pinModalMode === 'change'
              ? 'Đổi mã PIN xem lương'
              : 'Thiết lập mã PIN xem lương'
        }
        description="Mã PIN gồm 4 đến 8 chữ số dùng để bảo vệ thông tin lương cơ bản và tiền OT."
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setPinModalMode(null)}>
              Hủy
            </Button>
            <Button type="submit" form="salary-pin-form" size="sm" disabled={pinSaving}>
              {pinModalMode === 'verify' ? 'Mở khóa' : 'Lưu mã PIN'}
            </Button>
          </div>
        }
      >
        <form id="salary-pin-form" onSubmit={handlePinSubmit} className="space-y-3">
          {pinModalMode === 'change' && (
            <Field label="Mã PIN hiện tại">
              <Input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={currentPinValue}
                onChange={(e) => setCurrentPinValue(e.target.value.replace(/\D/g, ''))}
                placeholder="Nhập PIN hiện tại"
                autoFocus
                required
              />
            </Field>
          )}
          <Field label={pinModalMode === 'verify' ? 'Mã PIN' : 'Mã PIN mới (4–8 số)'}>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={pinValue}
              onChange={(e) => setPinValue(e.target.value.replace(/\D/g, ''))}
              placeholder="Nhập 4–8 chữ số"
              autoFocus={pinModalMode !== 'change'}
              required
            />
          </Field>
          {pinModalMode !== 'verify' && (
            <Field label="Xác nhận mã PIN mới">
              <Input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={pinConfirm}
                onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, ''))}
                placeholder="Nhập lại mã PIN mới"
                required
              />
            </Field>
          )}
        </form>
      </Dialog>
    </div>
  );
}
