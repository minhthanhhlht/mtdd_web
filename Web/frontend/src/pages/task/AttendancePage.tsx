import { useCallback, useEffect, useState } from 'react';
import { CalendarOff, LogIn, LogOut, Trash2, X } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  ConfirmDialog,
  Field,
  Input,
  PageHeader,
  Pagination,
  Select,
  Table,
  TableBody,
  TableEmpty,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  Tabs,
  useToast,
} from '../../components/ui';
import {
  addAttendance,
  deleteAttendance,
  deleteAttendanceMany,
  deleteLeaveDay,
  getAttendanceStatus,
  getAttendanceSummary,
  listAttendance,
  listLeaveDays,
  saveLeaveDay,
  type AttendanceRecord,
  type AttendanceSummaryDay,
  type LeaveDayItem,
} from '../../api';
import { useAuth } from '../../components/AuthContext';
import { formatDateTime, fromInputDateTime, getNow } from '../../task/constants';
import ApiKeysPanel from '../../task/components/ApiKeysPanel';
import AttendanceCalendar, { LEAVE_LABELS } from '../../task/components/AttendanceCalendar';
import OtKrCalendar from '../../task/components/OtKrCalendar';
import TelegramConnectCard from '../../components/TelegramConnectCard';

const timeOf = (value?: string | null) => (value ? String(value).slice(11, 19) : '—');
const dayOf = (value: string) => `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}`;

function monthBounds(month: string) {
  const [y, m] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return {
    from: `${month}-01`,
    to: `${month}-${String(lastDay).padStart(2, '0')}`,
  };
}

export default function AttendancePage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.vai_tro === 'admin';

  const [activeTab, setActiveTab] = useState<'cham-cong' | 'ot-kr'>('cham-cong');
  const [month, setMonth] = useState(() => new Date().toLocaleDateString('sv-SE').slice(0, 7));
  const [selectedDay, setSelectedDay] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [inOffice, setInOffice] = useState(false);
  const [lastRecord, setLastRecord] = useState<AttendanceRecord | null>(null);
  const [summaryDays, setSummaryDays] = useState<AttendanceSummaryDay[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [leaves, setLeaves] = useState<LeaveDayItem[]>([]);

  const [manualType, setManualType] = useState('vao');
  const [manualTime, setManualTime] = useState(() => getNow().replace(' ', 'T'));
  const [manualNote, setManualNote] = useState('');
  const [leaveDate, setLeaveDate] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [leaveType, setLeaveType] = useState<'ca_ngay' | 'sang' | 'chieu'>('ca_ngay');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleteLeaveTarget, setDeleteLeaveTarget] = useState<LeaveDayItem | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { from, to } = monthBounds(month);
    const listFilter = selectedDay ? { from: selectedDay, to: selectedDay } : { from, to };
    try {
      const [statusRes, sumRes, listRes, leaveRes] = await Promise.all([
        getAttendanceStatus(),
        getAttendanceSummary({ from, to }),
        listAttendance({ ...listFilter, page, limit }),
        listLeaveDays(),
      ]);
      setInOffice(statusRes.dang_o_cong_ty);
      setLastRecord(statusRes.lan_cuoi);
      setSummaryDays(sumRes.items ?? []);
      setRecords(listRes.items ?? []);
      setTotal(listRes.total);
      setLeaves(leaveRes.items ?? []);
      setSelectedIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được dữ liệu chấm công');
    }
  }, [month, selectedDay, page, limit, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleQuickPunch = async (loai: 'vao' | 'ra') => {
    setSaving(true);
    try {
      const rec = await addAttendance({ loai });
      toast.success(`${loai === 'vao' ? 'Đã ghi vào công ty' : 'Đã ghi ra khỏi công ty'} lúc ${timeOf(rec.thoi_gian)}`);
      const recDay = rec.thoi_gian.slice(0, 10);
      setSelectedDay(recDay);
      setPage(1);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Chấm công thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTime) {
      toast.error('Vui lòng chọn thời điểm');
      return;
    }
    setSaving(true);
    try {
      const rec = await addAttendance({
        loai: manualType,
        thoi_gian: fromInputDateTime(manualTime),
        ghi_chu: manualNote.trim() || undefined,
      });
      toast.success('Đã ghi bù lượt chấm công');
      setManualNote('');
      setSelectedDay(rec.thoi_gian.slice(0, 10));
      setPage(1);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveDate) {
      toast.error('Vui lòng chọn ngày nghỉ');
      return;
    }
    setSaving(true);
    try {
      await saveLeaveDay({ ngay: leaveDate, loai: leaveType });
      toast.success(`Đã ghi ${LEAVE_LABELS[leaveType].toLowerCase()} ngày ${dayOf(leaveDate)}`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu ngày nghỉ thất bại');
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Chấm công vào / ra"
        description="Theo dõi giờ làm việc thực tế (đủ 8 tiếng/ngày, không tính nghỉ trưa 12:00–13:00)."
      />

      <Tabs
        variant="underline"
        value={activeTab}
        onChange={(v) => {
          const next = v as 'cham-cong' | 'ot-kr';
          setActiveTab(next);
          if (next === 'cham-cong') load();
        }}
        items={[
          { value: 'cham-cong', label: 'Chấm công vào / ra' },
          { value: 'ot-kr', label: 'Lịch nghỉ & OT' },
        ]}
      />

      {activeTab === 'ot-kr' ? (
        <OtKrCalendar
          month={month}
          onMonthChange={(m) => {
            setMonth(m);
            setPage(1);
          }}
        />
      ) : (
        <>

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className={`size-3 shrink-0 rounded-full ${inOffice ? 'bg-success' : 'bg-border-strong'}`} />
            <div>
              <div className="font-semibold text-fg">
                {!lastRecord ? 'Chưa có lượt chấm công nào' : inOffice ? 'Đang ở công ty' : 'Đang ở ngoài công ty'}
              </div>
              {lastRecord && (
                <div className="text-sm text-fg-muted tabular-nums">
                  {inOffice ? 'Vào lúc' : 'Ra lúc'} {timeOf(lastRecord.thoi_gian)} ngày{' '}
                  {dayOf(lastRecord.thoi_gian.slice(0, 10))}
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="lg"
              variant={inOffice ? 'secondary' : 'primary'}
              disabled={saving}
              onClick={() => handleQuickPunch('vao')}
            >
              <LogIn className="size-4" />
              Vào công ty
            </Button>
            <Button
              type="button"
              size="lg"
              variant={inOffice ? 'primary' : 'secondary'}
              disabled={saving}
              onClick={() => handleQuickPunch('ra')}
            >
              <LogOut className="size-4" />
              Ra khỏi công ty
            </Button>
          </div>
        </CardContent>
      </Card>

      <AttendanceCalendar
        month={month}
        days={summaryDays}
        selectedDay={selectedDay}
        onSelectDay={(day) => {
          setSelectedDay(day);
          setPage(1);
        }}
        onMonthChange={(m) => {
          setMonth(m);
          setPage(1);
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Ghi bù lượt vào / ra</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleManualAdd} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Thời điểm">
                  <Input
                    type="datetime-local"
                    value={manualTime}
                    onChange={(e) => setManualTime(e.target.value)}
                  />
                </Field>
                <Field label="Loại">
                  <Select
                    value={manualType}
                    onChange={setManualType}
                    options={[
                      { value: 'vao', label: 'Vào công ty' },
                      { value: 'ra', label: 'Ra khỏi công ty' },
                      { value: 'toggle', label: 'Tự đảo theo lần cuối' },
                    ]}
                  />
                </Field>
              </div>
              <Field label="Ghi chú">
                <Input
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="VD: Quên bấm lúc sáng..."
                />
              </Field>
              <Button type="submit" variant="primary" loading={saving}>
                Thêm lượt
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarOff className="size-4 text-warning" />
              Ngày nghỉ phép
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form onSubmit={handleSaveLeave} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Ngày nghỉ">
                  <Input type="date" value={leaveDate} onChange={(e) => setLeaveDate(e.target.value)} />
                </Field>
                <Field label="Loại nghỉ">
                  <Select
                    value={leaveType}
                    onChange={(v) => setLeaveType(v as 'ca_ngay' | 'sang' | 'chieu')}
                    options={[
                      { value: 'ca_ngay', label: 'Nghỉ cả ngày' },
                      { value: 'sang', label: 'Nghỉ buổi sáng (làm chiều 4 giờ)' },
                      { value: 'chieu', label: 'Nghỉ buổi chiều (làm sáng 4 giờ)' },
                    ]}
                  />
                </Field>
              </div>
              <Button type="submit" variant="primary" loading={saving}>
                Lưu ngày nghỉ
              </Button>
            </form>
            {leaves.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                {leaves.slice(0, 12).map((l) => (
                  <span
                    key={l.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-2/50 py-1 pl-2.5 pr-1 text-xs"
                  >
                    <span className="tabular-nums font-medium">{dayOf(l.ngay)}</span>
                    <Badge tone="slate">{LEAVE_LABELS[l.loai]}</Badge>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title={`Xóa ngày nghỉ ${dayOf(l.ngay)}`}
                      onClick={() => setDeleteLeaveTarget(l)}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>
              {selectedDay ? `Các lượt ngày ${dayOf(selectedDay)}` : 'Lịch sử vào / ra trong tháng'}
            </CardTitle>
            {selectedDay && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setSelectedDay('');
                  setPage(1);
                }}
              >
                Xem cả tháng
              </Button>
            )}
          </div>
          {selectedIds.length > 0 && (
            <Button type="button" size="sm" variant="danger" onClick={() => setBulkDeleteOpen(true)}>
              <Trash2 className="size-4" />
              Xóa ({selectedIds.length})
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          <Table>
            <TableHead>
              <TableRow>
                <TableTh className="w-10">
                  <Checkbox
                    checked={records.length > 0 && selectedIds.length === records.length}
                    onChange={(c) => setSelectedIds(c ? records.map((r) => r.id) : [])}
                    aria-label="Chọn tất cả"
                  />
                </TableTh>
                <TableTh>Thời gian</TableTh>
                <TableTh>Loại</TableTh>
                <TableTh>Nguồn</TableTh>
                <TableTh>Ghi chú</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {records.length === 0 ? (
                <TableEmpty
                  colSpan={6}
                  message={selectedDay ? 'Ngày này chưa có lượt chấm công nào.' : 'Chưa có lượt chấm công nào trong tháng.'}
                />
              ) : (
                records.map((r) => (
                  <TableRow key={r.id}>
                    <TableTd>
                      <Checkbox
                        checked={selectedIds.includes(r.id)}
                        onChange={(c) =>
                          setSelectedIds((prev) => (c ? [...new Set([...prev, r.id])] : prev.filter((x) => x !== r.id)))
                        }
                      />
                    </TableTd>
                    <TableTd className="tabular-nums text-xs">{formatDateTime(r.thoi_gian)}</TableTd>
                    <TableTd>
                      <Badge tone={r.loai === 'vao' ? 'success' : 'warning'}>
                        {r.loai === 'vao' ? 'Vào' : 'Ra'}
                      </Badge>
                    </TableTd>
                    <TableTd>
                      <Badge tone="slate">{r.nguon}</Badge>
                    </TableTd>
                    <TableTd className="text-sm">{r.ghi_chu || '—'}</TableTd>
                    <TableTd className="text-right">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={async () => {
                          await deleteAttendance(r.id);
                          toast.success('Đã xóa lượt chấm công');
                          load();
                        }}
                      >
                        <Trash2 className="size-4 text-[var(--danger-fg)]" />
                      </Button>
                    </TableTd>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={total}
            pageSize={limit}
            onChange={setPage}
            onPageSizeChange={(n) => {
              setLimit(n);
              setPage(1);
            }}
          />
        </CardContent>
      </Card>

      <TelegramConnectCard />

      <ApiKeysPanel isAdmin={isAdmin} />
        </>
      )}

      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={async () => {
          await deleteAttendanceMany(selectedIds);
          setBulkDeleteOpen(false);
          toast.success(`Đã xóa ${selectedIds.length} lượt chấm công`);
          load();
        }}
        tone="danger"
        title={`Xóa ${selectedIds.length} bản ghi chấm công?`}
        description="Hành động này không thể hoàn tác."
        confirmLabel="Xóa"
      />

      <ConfirmDialog
        open={Boolean(deleteLeaveTarget)}
        onClose={() => setDeleteLeaveTarget(null)}
        onConfirm={async () => {
          if (!deleteLeaveTarget) return;
          await deleteLeaveDay(deleteLeaveTarget.id);
          setDeleteLeaveTarget(null);
          toast.success('Đã xóa ngày nghỉ');
          load();
        }}
        tone="danger"
        title="Xóa ngày nghỉ?"
        description={
          deleteLeaveTarget
            ? `Xóa "${LEAVE_LABELS[deleteLeaveTarget.loai]}" ngày ${dayOf(deleteLeaveTarget.ngay)}? Ngày đó sẽ tính lại như ngày làm bình thường.`
            : ''
        }
        confirmLabel="Xóa"
      />
    </div>
  );
}
