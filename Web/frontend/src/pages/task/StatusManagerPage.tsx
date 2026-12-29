import { useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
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
  usePagination,
  useToast,
} from '../../components/ui';
import { createStatus, deleteStatus, moveStatus, updateStatus, type TaskStatusItem } from '../../api';
import { STATUS_COLOR_OPTIONS } from '../../task/constants';
import { useStatuses } from '../../task/components/StatusContext';

export default function StatusManagerPage() {
  const toast = useToast();
  const { statuses, reload } = useStatuses();
  const statusPaging = usePagination(statuses, 10);

  const [name, setName] = useState('');
  const [color, setColor] = useState('gray');
  const [isDone, setIsDone] = useState(false);
  const [requireComplete, setRequireComplete] = useState(false);
  const [editing, setEditing] = useState<TaskStatusItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskStatusItem | null>(null);
  const [saving, setSaving] = useState(false);

  const colorOptions = Object.entries(STATUS_COLOR_OPTIONS).map(([k, v]) => ({ value: k, label: v.label }));

  const resetForm = () => {
    setName('');
    setColor('gray');
    setIsDone(false);
    setRequireComplete(false);
    setEditing(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateStatus(editing.id, {
          ten: name.trim(),
          mau: color,
          la_hoan_thanh: isDone,
          yeu_cau_hoan_tat: requireComplete,
        });
        toast.success('Đã cập nhật trạng thái');
      } else {
        await createStatus({
          ten: name.trim(),
          mau: color,
          la_hoan_thanh: isDone,
          yeu_cau_hoan_tat: requireComplete,
        });
        toast.success('Đã thêm trạng thái mới');
      }
      resetForm();
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu trạng thái thất bại');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item: TaskStatusItem) => {
    setEditing(item);
    setName(item.ten);
    setColor(item.mau);
    setIsDone(Boolean(item.la_hoan_thanh));
    setRequireComplete(Boolean(item.yeu_cau_hoan_tat));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteStatus(deleteTarget.id);
      toast.success('Đã xóa trạng thái');
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không xóa được trạng thái');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý trạng thái task"
        description="Tùy chỉnh danh sách trạng thái, màu sắc và quy tắc hoàn thành."
      />

      <Card>
        <CardHeader>
          <CardTitle>{editing ? `Sửa trạng thái: ${editing.ten}` : 'Thêm trạng thái mới'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <Field label="Tên trạng thái" required>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: IN REVIEW..." />
                </Field>
              </div>
              <Field label="Màu sắc">
                <Select value={color} onChange={setColor} options={colorOptions} />
              </Field>
            </div>
            <div className="flex flex-wrap gap-6">
              <Checkbox
                checked={isDone}
                onChange={setIsDone}
                label="Là trạng thái hoàn thành (chuyển sang Đã hoàn thành)"
              />
              <Checkbox
                checked={requireComplete}
                onChange={setRequireComplete}
                label="Yêu cầu 100% tiến độ & tick hết checklist"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button type="submit" loading={saving} disabled={!name.trim()}>
                <Plus className="size-4" />
                {editing ? 'Lưu thay đổi' : 'Thêm trạng thái'}
              </Button>
              {editing && (
                <Button type="button" variant="secondary" onClick={resetForm}>
                  Hủy sửa
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Thứ tự</TableTh>
                <TableTh>Trạng thái</TableTh>
                <TableTh>Hoàn thành</TableTh>
                <TableTh>Yêu cầu đủ 100%</TableTh>
                <TableTh>Số task</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {statuses.length === 0 ? (
                <TableEmpty colSpan={6} message="Chưa có trạng thái nào." />
              ) : (
                statusPaging.pagedItems.map((s, idx) => {
                  const globalIdx = (statusPaging.page - 1) * statusPaging.pageSize + idx;
                  const tone = (STATUS_COLOR_OPTIONS[s.mau] ?? STATUS_COLOR_OPTIONS.gray).tone;
                  return (
                    <TableRow key={s.id}>
                      <TableTd className="tabular-nums text-xs text-fg-muted">{globalIdx + 1}</TableTd>
                      <TableTd>
                        <Badge tone={tone}>{s.ten}</Badge>
                      </TableTd>
                      <TableTd>{s.la_hoan_thanh ? <Badge tone="success">Có</Badge> : '—'}</TableTd>
                      <TableTd>{s.yeu_cau_hoan_tat ? <Badge tone="warning">Có</Badge> : '—'}</TableTd>
                      <TableTd className="tabular-nums text-xs">{s.so_task}</TableTd>
                      <TableTd className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            disabled={globalIdx === 0}
                            onClick={async () => {
                              await moveStatus(s.id, -1);
                              reload();
                            }}
                          >
                            <ArrowUp className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            disabled={globalIdx === statuses.length - 1}
                            onClick={async () => {
                              await moveStatus(s.id, 1);
                              reload();
                            }}
                          >
                            <ArrowDown className="size-3.5" />
                          </Button>
                          <Button type="button" size="icon" variant="ghost" onClick={() => startEdit(s)}>
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            disabled={s.so_task > 0}
                            title={s.so_task > 0 ? 'Đang có task dùng' : 'Xóa'}
                            onClick={() => setDeleteTarget(s)}
                          >
                            <Trash2 className="size-3.5 text-[var(--danger-fg)]" />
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
            page={statusPaging.page}
            totalPages={statusPaging.totalPages}
            totalItems={statusPaging.totalItems}
            pageSize={statusPaging.pageSize}
            onChange={statusPaging.setPage}
              onPageSizeChange={statusPaging.setPageSize}
            className="mt-3"
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        tone="danger"
        title="Xóa trạng thái?"
        description={`Xóa trạng thái "${deleteTarget?.ten ?? ''}"?`}
        confirmLabel="Xóa"
      />
    </div>
  );
}
