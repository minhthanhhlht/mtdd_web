import { useCallback, useEffect, useState } from 'react';
import { CalendarOff, LogIn, LogOut, Trash2 } from 'lucide-react';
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
import { formatDateTime } from '../../task/constants';
import ApiKeysPanel from '../../task/components/ApiKeysPanel';
import AttendanceCalendar from '../../task/components/AttendanceCalendar';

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

  const [month, setMonth] = useState(() => new Date().toLocaleDateString('sv-SE').slice(0, 7));
  const [selectedDay, setSelectedDay] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [inOffice, setInOffice] = useState(false);
  const [lastRecord, setLastRecord] = useState<AttendanceRecord | null>(null);
  const [summaryDays, setSummaryDays] = useState<AttendanceSummaryDay[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [leaves, setLeaves] = useState<LeaveDayItem[]>([]);

  const [manualType, setManualType] = useState('toggle');
  const [manualTime, setManualTime] = useState('');
  const [manualNote, setManualNote] = useState('');
  const [leaveDate, setLeaveDate] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [leaveType, setLeaveType] = useState<'ca_ngay' | 'sang' | 'chieu'>('ca_ngay');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { from, to } = monthBounds(month);
    try {
      const [statusRes, sumRes, listRes, leaveRes] = await Promise.all([
        getAttendanceStatus(),
        getAttendanceSummary({ from, to }),
        listAttendance({ from, to, page, limit: 10 }),
        listLeaveDays(),
      ]);
      setInOffice(statusRes.dang_o_cong_ty);
      setLastRecord(statusRes.lan_cuoi);
      setSummaryDays(sumRes.items ?? []);
      setRecords(listRes.items ?? []);
      setTotal(listRes.total);
      setLeaves(leaveRes.items);
      setSelectedIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được dữ liệu chấm công');
    }
  }, [month, page, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleQuickPunch = async (loai: 'vao' | 'ra') => {
    setSaving(true);
    try {
      await addAttendance({ loai });
      toast.success(loai === 'vao' ? 'Đã chấm công VÀO' : 'Đã chấm công RA');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Chấm công thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addAttendance({
        loai: manualType,
        thoi_gian: manualTime || undefined,
        ghi_chu: manualNote.trim() || undefined,
      });
      toast.success('Đã ghi nhận lượt chấm công');
      setManualTime('');
      setManualNote('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveDate) return;
    setSaving(true);
    try {
      await saveLeaveDay({ ngay: leaveDate, loai: leaveType });
      toast.success(`Đã lưu ngày nghỉ ${leaveDate}`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu ngày nghỉ thất bại');
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Chấm công vào / ra"
        description="Theo dõi giờ làm việc thực tế (đủ 8 tiếng/ngày, trừ giờ nghỉ trưa 12:00–13:00)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={inOffice ? 'success' : 'slate'}>
              {inOffice ? 'Đang ở công ty' : 'Ngoài công ty'}
            </Badge>
            <Button
              type="button"
              variant={inOffice  ? 'secondary' : 'primary'}
              disabled={saving}
              onClick={() => handleQuickPunch('vao')}
            >
              <LogIn className="size-4" />
              Chấm VÀO
            </Button>
            <Button
              type="button"
              variant={inOffice  ? 'primary' : 'secondary'}
              disabled={saving}
              onClick={() => handleQuickPunch('ra')}
            >
              <LogOut className="size-4" />
              Chấm RA
            </Button>
          </div>
        }
      />

      {lastRecord && (
        <p className="text-xs text-fg-muted">
          Lần gần nhất: <strong>{lastRecord.loai === 'vao' ? 'Vào' : 'Ra'}</strong> lúc{' '}
          <span className="tabular-nums">{formatDateTime(lastRecord.thoi_gian)}</span>
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <AttendanceCalendar
            month={month}
            days={summaryDays}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onMonthChange={(m) => {
              setMonth(m);
              setPage(1);
            }}
          />
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Bổ sung lượt vào/ra</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleManualAdd} className="space-y-3">
                <Field label="Loại">
                  <Select
                    value={manualType}
                    onChange={setManualType}
                    options={[
                      { value: 'toggle', label: 'Tự đảo theo lần cuối' },
                      { value: 'vao', label: 'Vào' },
                      { value: 'ra', label: 'Ra' },
                    ]}
                  />
                </Field>
                <Field label="Thời gian (bỏ trống = hiện tại)">
                  <Input
                    type="datetime-local"
                    value={manualTime}
                    onChange={(e) => setManualTime(e.target.value)}
                  />
                </Field>
                <Field label="Ghi chú">
                  <Input
                    value={manualNote}
                    onChange={(e) => setManualNote(e.target.value)}
                    placeholder="VD: Quên bấm lúc sáng..."
                  />
                </Field>
                <Button type="submit" loading={saving} className="w-full">
                  Ghi nhận
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarOff className="size-4 text-warning" />
                Khai báo ngày nghỉ
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={handleSaveLeave} className="space-y-3">
                <Field label="Ngày">
                  <Input type="date" value={leaveDate} onChange={(e) => setLeaveDate(e.target.value)} />
                </Field>
                <Field label="Hình thức">
                  <Select
                    value={leaveType}
                    onChange={(v) => setLeaveType(v as 'ca_ngay' | 'sang' | 'chieu')}
                    options={[
                      { value: 'ca_ngay', label: 'Nghỉ cả ngày' },
                      { value: 'sang', label: 'Nghỉ buổi sáng (làm chiều 4h)' },
                      { value: 'chieu', label: 'Nghỉ buổi chiều (làm sáng 4h)' },
                    ]}
                  />
                </Field>
                <Button type="submit" variant="secondary" loading={saving} className="w-full">
                  Lưu ngày nghỉ
                </Button>
              </form>
              {leaves.length > 0 && (
                <div className="pt-2 border-t border-border space-y-1.5 max-h-40 overflow-y-auto">
                  {leaves.map((l) => (
                    <div key={l.id} className="flex items-center justify-between text-xs">
                      <span className="tabular-nums">
                        {l.ngay} —{' '}
                        {l.loai === 'ca_ngay' ? 'Cả ngày' : l.loai === 'sang' ? 'Nghỉ sáng' : 'Nghỉ chiều'}
                      </span>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={async () => {
                          await deleteLeaveDay(l.id);
                          load();
                        }}
                      >
                        <Trash2 className="size-3.5 text-[var(--danger-fg)]" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>Lịch sử vào / ra trong tháng</CardTitle>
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
                <TableEmpty colSpan={6} message="Chưa có lượt chấm công nào trong tháng này." />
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
          <Pagination page={page} totalPages={totalPages} totalItems={total} pageSize={10} onChange={setPage} />
        </CardContent>
      </Card>

      <ApiKeysPanel isAdmin={isAdmin} />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={async () => {
          await deleteAttendanceMany(selectedIds);
          setBulkDeleteOpen(false);
          load();
        }}
        tone="danger"
        title={`Xóa ${selectedIds.length} bản ghi chấm công?`}
        description="Hành động này không thể hoàn tác."
        confirmLabel="Xóa"
      />
    </div>
  );
}
