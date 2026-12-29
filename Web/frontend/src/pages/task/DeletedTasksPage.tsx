import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  PageHeader,
  Pagination,
  SearchInput,
  Table,
  TableBody,
  TableEmpty,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  useToast,
} from '../../components/ui';
import { listDeletedTasks, purgeDeletedTask, restoreDeletedTask, type TaskItem } from '../../api';
import { formatDateTime } from '../../task/constants';
import { notifyReportChanged } from '../../task/useReportSummary';
import StatusBadge from '../../task/components/StatusBadge';

export default function DeletedTasksPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const toast = useToast();
  const [items, setItems] = useState<TaskItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [purgeTarget, setPurgeTarget] = useState<TaskItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listDeletedTasks({ q: q.trim() || undefined, page, limit });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được task đã xóa');
    } finally {
      setLoading(false);
    }
  }, [q, page, limit, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRestore = async (task: TaskItem) => {
    try {
      await restoreDeletedTask(task.id);
      toast.success(`Đã khôi phục ${task.ma_task}`);
      notifyReportChanged();
      await load();
      onNavigate(`/task/${task.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Khôi phục thất bại');
    }
  };

  const handlePurge = async () => {
    if (!purgeTarget) return;
    try {
      await purgeDeletedTask(purgeTarget.id);
      toast.success(`Đã xóa vĩnh viễn ${purgeTarget.ma_task}`);
      setPurgeTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xóa vĩnh viễn thất bại');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Task đã xóa"
        description="Quản trị viên có thể khôi phục task đã xóa mềm hoặc xóa vĩnh viễn khỏi database."
      />

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="max-w-sm">
            <SearchInput
              value={q}
              onChange={(val) => {
                setQ(val);
                setPage(1);
              }}
              placeholder="Tìm số Pwire, tên task, người xóa..."
            />
          </div>

          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Số Pwire</TableTh>
                <TableTh>Tên task</TableTh>
                <TableTh>Trạng thái</TableTh>
                <TableTh>Người xóa</TableTh>
                <TableTh>Thời điểm xóa</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableEmpty colSpan={6} message="Đang tải..." />
              ) : items.length === 0 ? (
                <TableEmpty colSpan={6} message="Thùng rác đang trống." />
              ) : (
                items.map((t) => (
                  <TableRow key={t.id}>
                    <TableTd className="font-mono text-xs font-semibold">{t.ma_task}</TableTd>
                    <TableTd className="font-medium max-w-[260px] truncate">{t.ten}</TableTd>
                    <TableTd>
                      <StatusBadge status={t.trang_thai} />
                    </TableTd>
                    <TableTd>
                      <Badge tone="slate">{t.nguoi_xoa || '—'}</Badge>
                    </TableTd>
                    <TableTd className="tabular-nums text-xs text-fg-muted">{formatDateTime(t.xoa_luc)}</TableTd>
                    <TableTd className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button type="button" size="sm" variant="secondary" onClick={() => handleRestore(t)}>
                          <RotateCcw className="size-3.5" />
                          Khôi phục
                        </Button>
                        <Button type="button" size="sm" variant="danger" onClick={() => setPurgeTarget(t)}>
                          <Trash2 className="size-3.5" />
                          Xóa hẳn
                        </Button>
                      </div>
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

      <ConfirmDialog
        open={Boolean(purgeTarget)}
        onClose={() => setPurgeTarget(null)}
        onConfirm={handlePurge}
        tone="danger"
        title="Xóa vĩnh viễn task?"
        description={`Task ${purgeTarget?.ma_task ?? ''} và toàn bộ checklist, vấn đề, lịch sử sẽ bị xóa vĩnh viễn.`}
        confirmLabel="Xóa vĩnh viễn"
      />
    </div>
  );
}
