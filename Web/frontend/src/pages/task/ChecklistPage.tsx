import { useCallback, useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Pagination,
  SearchInput,
  useToast,
} from '../../components/ui';
import { listChecklists, setAllChecklist, setChecklistItem, type ChecklistItem, type TaskItem } from '../../api';
import usePageSize from '../../task/usePageSize';
import ChecklistBox from '../../task/components/ChecklistBox';
import StatusBadge from '../../task/components/StatusBadge';

type ChecklistTask = TaskItem & { checklist_items: ChecklistItem[] };

export default function ChecklistPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const toast = useToast();
  const [items, setItems] = useState<ChecklistTask[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = usePageSize();
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyTaskId, setBusyTaskId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listChecklists({ q: q.trim() || undefined, page, limit });
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được checklist');
    } finally {
      setLoading(false);
    }
  }, [q, page, limit, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggleItem = async (taskId: number, item: ChecklistItem) => {
    setBusyTaskId(taskId);
    try {
      await setChecklistItem(item.id, !item.da_xong);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cập nhật thất bại');
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleToggleAll = async (taskId: number, done: boolean) => {
    setBusyTaskId(taskId);
    try {
      await setAllChecklist(taskId, done);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cập nhật thất bại');
    } finally {
      setBusyTaskId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Checklist công việc"
        description="Tick nhanh các mục checklist cho từng task đang xử lý."
      />

      <div className="max-w-sm">
        <SearchInput
          value={q}
          onChange={(val) => {
                setQ(val);
                setPage(1);
              }}
          placeholder="Tìm theo số Pwire hoặc tên task..."
        />
      </div>

      {loading ? (
        <div className="py-10 text-center text-sm text-fg-muted">Đang tải checklist...</div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-fg-muted">Không có task nào phù hợp.</CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((task) => (
            <Card key={task.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
                <div className="min-w-0">
                  <CardTitle className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/task/${task.id}`)}
                      className="font-mono text-sm text-primary hover:underline cursor-pointer"
                    >
                      {task.ma_task}
                    </button>
                    <span className="truncate">{task.ten}</span>
                  </CardTitle>
                </div>
                <StatusBadge status={task.trang_thai} />
              </CardHeader>
              <CardContent>
                <ChecklistBox
                  items={task.checklist_items}
                  busy={busyTaskId === task.id}
                  onToggleItem={(item) => handleToggleItem(task.id, item)}
                  onToggleAll={(done) => handleToggleAll(task.id, done)}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} totalItems={total} pageSize={limit} onChange={setPage} />
    </div>
  );
}
