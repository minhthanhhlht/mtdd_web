import { useEffect, useState } from 'react';
import { Badge, Pagination, Table, TableBody, TableEmpty, TableHead, TableRow, TableTd, TableTh } from '../../components/ui';
import { getTaskHistory, type TaskHistoryItem } from '../../api';
import { formatDateTime } from '../constants';

const HISTORY_TYPE_MAP: Record<TaskHistoryItem['loai'], { label: string; tone: 'slate' | 'info' | 'success' | 'warning' }> = {
  task: { label: 'Thông tin', tone: 'slate' },
  tien_do: { label: 'Tiến độ', tone: 'info' },
  checklist: { label: 'Checklist', tone: 'success' },
  van_de: { label: 'Vấn đề', tone: 'warning' },
};

export default function TaskHistory({ taskId, reloadKey }: { taskId: number; reloadKey?: number }) {
  const [items, setItems] = useState<TaskHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  useEffect(() => {
    let cancelled = false;
    getTaskHistory(taskId, { page, limit })
      .then((data) => {
        if (!cancelled) {
          setItems(data.items);
          setTotal(data.total);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setItems([]);
          setTotal(0);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [taskId, page, reloadKey]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-3">
      <Table>
        <TableHead>
          <TableRow>
            <TableTh>Thời gian</TableTh>
            <TableTh>Loại</TableTh>
            <TableTh>Người thực hiện</TableTh>
            <TableTh>Chi tiết</TableTh>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.length === 0 ? (
            <TableEmpty colSpan={4} message="Chưa có nhật ký thay đổi." />
          ) : (
            items.map((item) => {
              const meta = HISTORY_TYPE_MAP[item.loai] ?? HISTORY_TYPE_MAP.task;
              return (
                <TableRow key={item.id}>
                  <TableTd className="tabular-nums whitespace-nowrap text-xs text-fg-muted">
                    {formatDateTime(item.thoi_gian)}
                  </TableTd>
                  <TableTd>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </TableTd>
                  <TableTd className="text-sm">{item.nguoi_thay_doi || '—'}</TableTd>
                  <TableTd className="text-sm whitespace-pre-wrap">{item.mo_ta}</TableTd>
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
    </div>
  );
}
