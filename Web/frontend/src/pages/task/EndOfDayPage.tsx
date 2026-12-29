import { useCallback, useEffect, useState } from 'react';
import { CheckCheck, Save } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Checkbox,
  ConfirmDialog,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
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
import { listTasks, saveEod, type TaskItem } from '../../api';
import { PAGE_SIZE_OPTIONS } from '../../task/constants';
import { getReportStatus, REPORT_LEVEL_TONE } from '../../task/reportStatus';
import usePageSize from '../../task/usePageSize';
import { notifyReportChanged } from '../../task/useReportSummary';
import { useStatuses } from '../../task/components/StatusContext';

interface DraftRow {
  tien_do: string;
  trang_thai: string;
  ghi_chu: string;
  dirty: boolean;
}

export default function EndOfDayPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const toast = useToast();
  const { getOptions } = useStatuses();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = usePageSize();
  const [q, setQ] = useState('');
  const [onlyPending, setOnlyPending] = useState(false);
  const [drafts, setDrafts] = useState<Record<number, DraftRow>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmAllOpen, setConfirmAllOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listTasks({
        q: q.trim() || undefined,
        notUpdated: onlyPending,
        page,
        limit,
      });
      setTasks(data.items);
      setTotal(data.total);
      const next: Record<number, DraftRow> = {};
      data.items.forEach((t) => {
        next[t.id] = {
          tien_do: String(t.tien_do),
          trang_thai: t.trang_thai,
          ghi_chu: t.ghi_chu_rich ? '' : t.ghi_chu,
          dirty: false,
        };
      });
      setDrafts(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được danh sách task');
    } finally {
      setLoading(false);
    }
  }, [q, onlyPending, page, limit, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const updateDraft = (id: number, patch: Partial<DraftRow>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch, dirty: true },
    }));
  };

  const handleConfirmUnchanged = async (task: TaskItem) => {
    setSaving(true);
    try {
      await saveEod([{ task_id: task.id, tien_do: task.tien_do, trang_thai: task.trang_thai }]);
      toast.success(`Đã xác nhận ${task.ma_task} không đổi`);
      notifyReportChanged();
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const untouchedTasks = tasks.filter((t) => !getReportStatus(t).updatedToday && !drafts[t.id]?.dirty);

  const handleConfirmAllUnchanged = async () => {
    if (untouchedTasks.length === 0) return;
    setSaving(true);
    try {
      const res = await saveEod(
        untouchedTasks.map((t) => ({ task_id: t.id, tien_do: t.tien_do, trang_thai: t.trang_thai })),
      );
      setConfirmAllOpen(false);
      toast.success(`Đã ghi nhận không đổi cho ${res.saved} task`);
      notifyReportChanged();
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAll = async () => {
    const changedTasks = tasks.filter((t) => drafts[t.id]?.dirty);
    if (changedTasks.length === 0) {
      toast.info('Chưa có thay đổi nào để lưu.');
      return;
    }

    const payload = changedTasks.map((t) => {
      const d = drafts[t.id];
      const item: { task_id: number; tien_do: number; trang_thai: string; ghi_chu?: string } = {
        task_id: t.id,
        tien_do: Number(d.tien_do),
        trang_thai: d.trang_thai,
      };
      if (!t.ghi_chu_rich || d.ghi_chu.trim() !== '') {
        item.ghi_chu = d.ghi_chu;
      }
      return item;
    });

    setSaving(true);
    try {
      const res = await saveEod(payload);
      toast.success(`Đã lưu tiến độ cho ${res.saved} task`);
      notifyReportChanged();
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu tiến độ thất bại');
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cập nhật tiến độ cuối ngày"
        description="Cập nhật nhanh tiến độ, trạng thái và ghi chú cho tất cả task đang xử lý."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {untouchedTasks.length > 0 && (
              <Button type="button" variant="secondary" disabled={saving} onClick={() => setConfirmAllOpen(true)}>
                <CheckCheck className="size-4" />
                Không đổi tất cả ({untouchedTasks.length})
              </Button>
            )}
            <Button type="button" loading={saving} disabled={tasks.length === 0} onClick={handleSaveAll}>
              <Save className="size-4" />
              Lưu thay đổi
            </Button>
          </div>
        }
      />

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
              <div className="w-full sm:w-72">
                <SearchInput
                  value={q}
                  onChange={(val) => {
                    setQ(val);
                    setPage(1);
                  }}
                  placeholder="Tìm số Pwire, tên task..."
                />
              </div>
              <Checkbox
                checked={onlyPending}
                onChange={(c) => {
                  setOnlyPending(c);
                  setPage(1);
                }}
                label="Chỉ hiện task chưa cập nhật hôm nay"
              />
            </div>

            <div className="w-28">
              <Select
                value={String(limit)}
                onChange={(v) => {
                  setLimit(Number(v));
                  setPage(1);
                }}
                options={PAGE_SIZE_OPTIONS.map((n) => ({ value: String(n), label: `${n}/trang` }))}
              />
            </div>
          </div>

          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Task</TableTh>
                <TableTh>Hôm nay</TableTh>
                <TableTh className="w-28">Tiến độ (%)</TableTh>
                <TableTh className="w-52">Trạng thái</TableTh>
                <TableTh className="min-w-[220px]">Ghi chú</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableEmpty colSpan={6} message="Đang tải danh sách task..." />
              ) : tasks.length === 0 ? (
                <TableEmpty colSpan={6} message="Không có task đang xử lý." />
              ) : (
                tasks.map((task) => {
                  const d = drafts[task.id] ?? {
                    tien_do: String(task.tien_do),
                    trang_thai: task.trang_thai,
                    ghi_chu: '',
                    dirty: false,
                  };
                  const rep = getReportStatus(task);
                  return (
                    <TableRow key={task.id}>
                      <TableTd className="max-w-[260px]">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/task/${task.id}`)}
                          className="font-mono text-xs font-semibold text-primary hover:underline cursor-pointer"
                        >
                          {task.ma_task}
                        </button>
                        <div className="text-sm font-medium text-fg line-clamp-2">{task.ten}</div>
                      </TableTd>
                      <TableTd className="whitespace-nowrap">
                        <Badge tone={REPORT_LEVEL_TONE[rep.level]}>{rep.label}</Badge>
                      </TableTd>
                      <TableTd>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={d.tien_do}
                          onChange={(e) => updateDraft(task.id, { tien_do: e.target.value })}
                        />
                      </TableTd>
                      <TableTd>
                        <Select
                          value={d.trang_thai}
                          onChange={(v) => updateDraft(task.id, { trang_thai: v })}
                          options={getOptions(d.trang_thai)}
                          searchable
                        />
                      </TableTd>
                      <TableTd>
                        <Input
                          value={d.ghi_chu}
                          onChange={(e) => updateDraft(task.id, { ghi_chu: e.target.value })}
                          placeholder={task.ghi_chu_rich ? '(Đang dùng ghi chú rich — nhập để ghi đè)' : 'Ghi chú...'}
                        />
                      </TableTd>
                      <TableTd className="text-right whitespace-nowrap">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={saving}
                          onClick={() => handleConfirmUnchanged(task)}
                        >
                          <CheckCheck className="size-3.5" />
                          Không đổi
                        </Button>
                      </TableTd>
                    </TableRow>
                  );
                })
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

      <ConfirmDialog
        open={confirmAllOpen}
        onClose={() => setConfirmAllOpen(false)}
        onConfirm={handleConfirmAllUnchanged}
        loading={saving}
        title="Xác nhận không đổi?"
        description={`Ghi nhận "không đổi" cho ${untouchedTasks.length} task chưa cập nhật trên trang này?`}
        confirmLabel="Xác nhận"
      />
    </div>
  );
}
