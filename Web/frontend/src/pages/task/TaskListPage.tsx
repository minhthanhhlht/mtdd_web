import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Eye,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Checkbox,
  ConfirmDialog,
  PageHeader,
  Pagination,
  Progress,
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
import { deleteTask, deleteTasks, EXPORT_URL, listTasks, type TaskItem } from '../../api';
import { useAuth } from '../../components/AuthContext';
import { formatDateTime, PAGE_SIZE_OPTIONS } from '../../task/constants';
import { getReportStatus, REPORT_LEVEL_TONE } from '../../task/reportStatus';
import usePageSize from '../../task/usePageSize';
import useReportSummary, { notifyReportChanged } from '../../task/useReportSummary';
import PwireLink from '../../task/components/PwireLink';
import StatusBadge from '../../task/components/StatusBadge';
import { useStatuses } from '../../task/components/StatusContext';

export interface TaskListPageProps {
  archived?: boolean;
  onNavigate: (path: string) => void;
}

export default function TaskListPage({ archived = false, onNavigate }: TaskListPageProps) {
  const { user } = useAuth();
  const toast = useToast();
  const { getOptions } = useStatuses();
  const isAdmin = user?.vai_tro === 'admin';

  const [items, setItems] = useState<TaskItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = usePageSize();
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState<string | undefined>(undefined);
  const [dir, setDir] = useState<'asc' | 'desc'>('asc');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const report = useReportSummary(`${archived}-${page}-${limit}`);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listTasks({
        q: q.trim() || undefined,
        status: statusFilter || undefined,
        page,
        limit,
        archived,
        sort,
        dir,
      });
      setItems(data.items);
      setTotal(data.total);
      setSelectedIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được danh sách task');
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, page, limit, archived, sort, dir, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSort = (col: string) => {
    if (sort === col) {
      setDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSort(col);
      setDir('asc');
    }
    setPage(1);
  };

  const toggleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? items.map((t) => t.id) : []);
  };

  const toggleOne = (id: number, checked: boolean) => {
    setSelectedIds((prev) => (checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)));
  };

  const handleDeleteOne = async () => {
    if (!deleteTarget) return;
    try {
      await deleteTask(deleteTarget.id);
      toast.success(`Đã chuyển ${deleteTarget.ma_task} vào Task đã xóa`);
      setDeleteTarget(null);
      notifyReportChanged();
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xóa thất bại');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      const res = await deleteTasks(selectedIds);
      toast.success(`Đã xóa ${res.deleted} task`);
      setBulkDeleteOpen(false);
      notifyReportChanged();
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xóa nhiều task thất bại');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const allChecked = items.length > 0 && selectedIds.length === items.length;

  return (
    <div className="space-y-5">
      <PageHeader
        title={archived ? 'Task đã hoàn thành' : 'Task đang xử lý'}
        description={
          archived
            ? 'Danh sách các task ở trạng thái hoàn thành (CLOSED / CANCELED).'
            : 'Theo dõi tiến độ, checklist và trạng thái cập nhật hằng ngày.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" onClick={() => window.location.assign(EXPORT_URL)}>
              <Download className="size-4" />
              Xuất CSV
            </Button>
            {!archived && (
              <Button type="button" onClick={() => onNavigate('/task/new')}>
                <Plus className="size-4" />
                Thêm task
              </Button>
            )}
          </div>
        }
      />

      {!archived && report.total > 0 && (
        <Alert
          tone={report.afterCutoff || report.missed > 0 ? 'danger' : 'warning'}
          title={`Còn ${report.total} task chưa cập nhật tiến độ hôm nay`}
          action={
            <Button type="button" size="sm" variant="secondary" onClick={() => onNavigate('/task/eod')}>
              Cập nhật ngay
            </Button>
          }
        >
          {report.missed > 0
            ? `Trong đó có ${report.missed} task quá hạn cập nhật từ những ngày trước.`
            : 'Hãy cập nhật tiến độ trước 16:30 hoặc bấm "Không đổi" nếu không có thay đổi.'}
        </Alert>
      )}

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="w-full sm:w-72">
                <SearchInput
                  value={q}
                  onChange={(val) => {
                setQ(val);
                setPage(1);
              }}
                  placeholder="Tìm số Pwire, tên task, người giao, dev..."
                />
              </div>
              <div className="w-52">
                <Select
                  value={statusFilter}
                  onChange={(val) => {
                    setStatusFilter(val);
                    setPage(1);
                  }}
                  options={[{ value: '', label: 'Tất cả trạng thái' }, ...getOptions()]}
                  searchable
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {selectedIds.length > 0 && (
                <Button type="button" size="sm" variant="danger" onClick={() => setBulkDeleteOpen(true)}>
                  <Trash2 className="size-4" />
                  Xóa ({selectedIds.length})
                </Button>
              )}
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
          </div>

          <Table>
            <TableHead>
              <TableRow>
                <TableTh className="w-10">
                  <Checkbox checked={allChecked} onChange={toggleSelectAll} aria-label="Chọn tất cả" />
                </TableTh>
                <TableTh>
                  <button
                    type="button"
                    onClick={() => handleSort('ma_task')}
                    className="inline-flex items-center gap-1 font-semibold hover:text-fg cursor-pointer"
                  >
                    Số Pwire <ArrowUpDown className="size-3" />
                  </button>
                </TableTh>
                <TableTh>
                  <button
                    type="button"
                    onClick={() => handleSort('ten')}
                    className="inline-flex items-center gap-1 font-semibold hover:text-fg cursor-pointer"
                  >
                    Tên task <ArrowUpDown className="size-3" />
                  </button>
                </TableTh>
                {isAdmin && <TableTh>PIC</TableTh>}
                <TableTh>
                  <button
                    type="button"
                    onClick={() => handleSort('trang_thai')}
                    className="inline-flex items-center gap-1 font-semibold hover:text-fg cursor-pointer"
                  >
                    Trạng thái <ArrowUpDown className="size-3" />
                  </button>
                </TableTh>
                <TableTh>
                  <button
                    type="button"
                    onClick={() => handleSort('tien_do')}
                    className="inline-flex items-center gap-1 font-semibold hover:text-fg cursor-pointer"
                  >
                    Tiến độ <ArrowUpDown className="size-3" />
                  </button>
                </TableTh>
                <TableTh>Checklist</TableTh>
                <TableTh>Cập nhật hôm nay</TableTh>
                <TableTh>Deadline</TableTh>
                <TableTh>Link</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableEmpty colSpan={isAdmin ? 11 : 10} message="Đang tải dữ liệu..." />
              ) : items.length === 0 ? (
                <TableEmpty
                  colSpan={isAdmin ? 11 : 10}
                  message={archived ? 'Chưa có task đã hoàn thành.' : 'Không có task nào phù hợp.'}
                />
              ) : (
                items.map((task) => {
                  const rep = getReportStatus(task);
                  const checked = selectedIds.includes(task.id);
                  return (
                    <TableRow key={task.id}>
                      <TableTd>
                        <Checkbox
                          checked={checked}
                          onChange={(v) => toggleOne(task.id, v)}
                          aria-label={`Chọn ${task.ma_task}`}
                        />
                      </TableTd>
                      <TableTd className="whitespace-nowrap font-mono text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/task/${task.id}`)}
                          className="text-primary hover:underline cursor-pointer"
                        >
                          {task.ma_task}
                        </button>
                      </TableTd>
                      <TableTd className="max-w-[260px]">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/task/${task.id}`)}
                          className="text-left font-medium text-fg hover:text-primary line-clamp-2 cursor-pointer"
                        >
                          {task.ten}
                        </button>
                        {task.dev_cross_check && (
                          <span className="block text-xs text-fg-muted mt-0.5">Dev: {task.dev_cross_check}</span>
                        )}
                      </TableTd>
                      {isAdmin && (
                        <TableTd className="whitespace-nowrap text-xs">
                          {task.chu_so_huu ? <Badge tone="slate">{task.chu_so_huu}</Badge> : '—'}
                        </TableTd>
                      )}
                      <TableTd className="whitespace-nowrap">
                        <StatusBadge status={task.trang_thai} />
                      </TableTd>
                      <TableTd className="min-w-[110px]">
                        <Progress
                          value={task.tien_do}
                          tone={task.tien_do === 100 ? 'success' : 'primary'}
                          size="sm"
                          showValue
                        />
                      </TableTd>
                      <TableTd className="whitespace-nowrap text-xs tabular-nums">
                        {task.checklist_da_xong}/{task.checklist_tong}
                      </TableTd>
                      <TableTd className="whitespace-nowrap">
                        {archived ? (
                          <span className="text-xs text-fg-muted">{formatDateTime(task.cap_nhat_luc)}</span>
                        ) : (
                          <Badge tone={REPORT_LEVEL_TONE[rep.level]}>{rep.label}</Badge>
                        )}
                      </TableTd>
                      <TableTd className="whitespace-nowrap text-xs tabular-nums text-fg-muted">
                        {formatDateTime(task.deadline)}
                      </TableTd>
                      <TableTd className="whitespace-nowrap">
                        <PwireLink url={task.link_test_case} />
                      </TableTd>
                      <TableTd className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            title="Chi tiết"
                            onClick={() => onNavigate(`/task/${task.id}`)}
                          >
                            <Eye className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            title="Xóa task"
                            onClick={() => setDeleteTarget(task)}
                          >
                            <Trash2 className="size-4 text-[var(--danger-fg)]" />
                          </Button>
                        </div>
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
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteOne}
        tone="danger"
        title="Xóa task?"
        description={`Task ${deleteTarget?.ma_task ?? ''} sẽ được chuyển vào mục Task đã xóa (quản trị viên có thể khôi phục).`}
        confirmLabel="Xóa"
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        tone="danger"
        title={`Xóa ${selectedIds.length} task đã chọn?`}
        description="Các task này sẽ được chuyển vào mục Task đã xóa."
        confirmLabel="Xóa tất cả"
      />
    </div>
  );
}
