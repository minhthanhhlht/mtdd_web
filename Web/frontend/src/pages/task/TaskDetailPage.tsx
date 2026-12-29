import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  PageHeader,
  Pagination,
  Progress,
  Table,
  TableBody,
  TableEmpty,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  Tabs,
  usePagination,
  useToast,
} from '../../components/ui';
import {
  addIssue,
  deleteIssue,
  deleteTask,
  getTask,
  setAllChecklist,
  setChecklistItem,
  updateIssue,
  updateTask,
  type ChecklistItem,
  type TaskDetailData,
} from '../../api';
import { useAuth } from '../../components/AuthContext';
import { formatDateTime } from '../../task/constants';
import { isRichNote, noteToHtml } from '../../task/noteHtml';
import { notifyReportChanged } from '../../task/useReportSummary';
import ChecklistBox from '../../task/components/ChecklistBox';
import IssueForm from '../../task/components/IssueForm';
import IssueRow from '../../task/components/IssueRow';
import PicTransfer from '../../task/components/PicTransfer';
import PwireLink from '../../task/components/PwireLink';
import StatusBadge from '../../task/components/StatusBadge';
import TaskForm from '../../task/components/TaskForm';
import TaskHistory from '../../task/components/TaskHistory';

export interface TaskDetailPageProps {
  taskId: number;
  onNavigate: (path: string) => void;
}

export default function TaskDetailPage({ taskId, onNavigate }: TaskDetailPageProps) {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.vai_tro === 'admin';

  const [task, setTask] = useState<TaskDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [busyChecklist, setBusyChecklist] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [tab, setTab] = useState('checklist');
  const progressPaging = usePagination(task?.progress_log ?? [], 10);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await getTask(taskId);
      setTask(data);
    } catch (err) {
      if (!silent) {
        toast.error(err instanceof Error ? err.message : 'Không tìm thấy task');
        setTask(null);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [taskId, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdateTask = async (payload: Record<string, unknown>) => {
    const updated = await updateTask(taskId, payload);
    toast.success('Đã cập nhật task');
    setEditing(false);
    notifyReportChanged();
    setHistoryVersion((v) => v + 1);
    if (updated.id !== taskId) {
      onNavigate(`/task/${updated.id}`);
    } else {
      await load();
    }
  };

  const handleDeleteTask = async () => {
    try {
      await deleteTask(taskId);
      toast.success('Đã chuyển task vào mục Task đã xóa');
      notifyReportChanged();
      onNavigate('/task');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xóa thất bại');
    }
  };

  const handleToggleChecklistItem = async (item: ChecklistItem) => {
    const nextDone = !item.da_xong;
    const prevTask = task;
    setTask((curr) => {
      if (!curr) return curr;
      const nextList = curr.checklist_items.map((c) => (c.id === item.id ? { ...c, da_xong: nextDone ? 1 : 0 } : c));
      const doneCount = nextList.filter((c) => Boolean(c.da_xong)).length;
      return { ...curr, checklist_items: nextList, checklist_da_xong: doneCount };
    });
    setBusyChecklist(true);
    try {
      await setChecklistItem(item.id, nextDone);
      setHistoryVersion((v) => v + 1);
      await load(true);
    } catch (err) {
      setTask(prevTask);
      toast.error(err instanceof Error ? err.message : 'Cập nhật checklist thất bại');
    } finally {
      setBusyChecklist(false);
    }
  };

  const handleToggleAllChecklist = async (done: boolean) => {
    const prevTask = task;
    setTask((curr) => {
      if (!curr) return curr;
      const nextList = curr.checklist_items.map((c) => ({ ...c, da_xong: done ? 1 : 0 }));
      return { ...curr, checklist_items: nextList, checklist_da_xong: done ? nextList.length : 0 };
    });
    setBusyChecklist(true);
    try {
      await setAllChecklist(taskId, done);
      setHistoryVersion((v) => v + 1);
      await load(true);
    } catch (err) {
      setTask(prevTask);
      toast.error(err instanceof Error ? err.message : 'Cập nhật thất bại');
    } finally {
      setBusyChecklist(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-fg-muted">Đang tải chi tiết task...</div>;
  }

  if (!task) {
    return (
      <div className="space-y-4">
        <Button type="button" variant="secondary" onClick={() => onNavigate('/task')}>
          <ArrowLeft className="size-4" />
          Quay lại danh sách
        </Button>
        <Card>
          <CardContent className="py-10 text-center text-sm text-fg-muted">
            Không tìm thấy task hoặc bạn không có quyền xem.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { label: 'Quản lý Task', onClick: () => onNavigate('/task') },
          { label: task.ma_task },
        ]}
      />

      <PageHeader
        title={`${task.ma_task} — ${task.ten}`}
        description={`Người giao: ${task.nguoi_giao}${task.chu_so_huu ? ` • PIC: ${task.chu_so_huu}` : ''}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditing((v) => !v)}>
              <Pencil className="size-4" />
              {editing ? 'Đóng form sửa' : 'Sửa task'}
            </Button>
            <Button type="button" variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="size-4" />
              Xóa
            </Button>
          </div>
        }
      />

      {editing ? (
        <Card>
          <CardHeader>
            <CardTitle>Chỉnh sửa thông tin task</CardTitle>
          </CardHeader>
          <CardContent>
            <TaskForm
              initial={task}
              submitLabel="Lưu thay đổi"
              onSubmit={handleUpdateTask}
              onCancel={() => setEditing(false)}
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-xs text-fg-muted mb-1">Trạng thái</div>
                <StatusBadge status={task.trang_thai} />
              </div>
              <div>
                <div className="text-xs text-fg-muted mb-1">Tiến độ</div>
                <Progress value={task.tien_do} tone={task.tien_do === 100 ? 'success' : 'primary'} showValue />
              </div>
              <div>
                <div className="text-xs text-fg-muted mb-1">Ngày nhận</div>
                <div className="tabular-nums font-medium">{formatDateTime(task.ngay_nhan)}</div>
              </div>
              <div>
                <div className="text-xs text-fg-muted mb-1">Deadline</div>
                <div className="tabular-nums font-medium">{formatDateTime(task.deadline)}</div>
              </div>
              <div>
                <div className="text-xs text-fg-muted mb-1">Dev Cross check</div>
                <div className="font-medium">{task.dev_cross_check || '—'}</div>
              </div>
              <div>
                <div className="text-xs text-fg-muted mb-1">Thực tế dev hoàn thành</div>
                <div className="tabular-nums font-medium">{formatDateTime(task.dev_hoan_thanh_thuc_te)}</div>
              </div>
              <div>
                <div className="text-xs text-fg-muted mb-1">Link Pwire</div>
                <PwireLink url={task.link_test_case} />
              </div>
              <div>
                <div className="text-xs text-fg-muted mb-1">Cập nhật lần cuối</div>
                <div className="tabular-nums text-fg-muted">{formatDateTime(task.cap_nhat_luc)}</div>
              </div>
            </div>

            {isAdmin && (
              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-fg-muted">Chuyển quyền phụ trách (PIC)</span>
                <PicTransfer
                  taskId={task.id}
                  currentOwnerId={task.nguoi_tao_id}
                  onTransferred={() => {
                    setHistoryVersion((v) => v + 1);
                    load();
                  }}
                />
              </div>
            )}

            {task.ghi_chu && (
              <div className="pt-3 border-t border-border space-y-1.5">
                <div className="text-xs font-medium text-fg-muted">Ghi chú</div>
                {isRichNote(task.ghi_chu) ? (
                  <div
                    className="prose prose-sm max-w-none text-sm text-fg [&_img]:max-w-full [&_img]:rounded-md [&_img]:my-2 [&_a]:text-primary [&_a]:underline"
                    dangerouslySetInnerHTML={{ __html: noteToHtml(task.ghi_chu) }}
                  />
                ) : (
                  <p className="text-sm text-fg whitespace-pre-wrap">{task.ghi_chu}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-5 space-y-4">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              {
                value: 'checklist',
                label: `Checklist (${task.checklist_items.filter((i) => i.da_xong).length}/${task.checklist_items.length})`,
              },
              {
                value: 'issues',
                label: `Vấn đề (${task.issues.length})`,
              },
              {
                value: 'progress',
                label: `Tiến độ hằng ngày (${task.progress_log.length})`,
              },
              {
                value: 'history',
                label: 'Nhật ký thay đổi',
              },
            ]}
          />

          {tab === 'checklist' && (
            <ChecklistBox
              items={task.checklist_items}
              busy={busyChecklist}
              onToggleItem={handleToggleChecklistItem}
              onToggleAll={handleToggleAllChecklist}
            />
          )}

          {tab === 'issues' && (
            <div className="space-y-4">
              <IssueForm
                onAdd={async (body) => {
                  await addIssue(taskId, body);
                  toast.success('Đã thêm vấn đề');
                  setHistoryVersion((v) => v + 1);
                  await load();
                }}
              />
              <div className="space-y-2">
                {task.issues.map((issue) => (
                  <IssueRow
                    key={issue.id}
                    issue={issue}
                    onUpdate={async (id, patch) => {
                      await updateIssue(id, patch);
                      setHistoryVersion((v) => v + 1);
                      await load();
                    }}
                    onDelete={async (id) => {
                      await deleteIssue(id);
                      setHistoryVersion((v) => v + 1);
                      await load();
                    }}
                  />
                ))}
                {task.issues.length === 0 && (
                  <p className="text-center text-sm text-fg-muted py-4">Chưa có vấn đề QnA / Process nào.</p>
                )}
              </div>
            </div>
          )}

          {tab === 'progress' && (
            <>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableTh>Ngày</TableTh>
                    <TableTh>Trạng thái</TableTh>
                    <TableTh>Tiến độ</TableTh>
                    <TableTh>Ghi chú</TableTh>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {task.progress_log.length === 0 ? (
                    <TableEmpty colSpan={4} message="Chưa có bản ghi tiến độ nào." />
                  ) : (
                    progressPaging.pagedItems.map((row) => (
                      <TableRow key={row.id}>
                        <TableTd className="tabular-nums text-xs">
                          {row.cap_nhat_luc ? formatDateTime(row.cap_nhat_luc) : row.ngay}
                        </TableTd>
                        <TableTd>
                          <StatusBadge status={row.trang_thai} />
                        </TableTd>
                        <TableTd className="tabular-nums font-semibold">
                          <Badge tone={row.tien_do === 100 ? 'success' : 'slate'}>{row.tien_do}%</Badge>
                        </TableTd>
                        <TableTd className="text-sm whitespace-pre-wrap">{row.ghi_chu || '—'}</TableTd>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              <Pagination
                page={progressPaging.page}
                totalPages={progressPaging.totalPages}
                totalItems={progressPaging.totalItems}
                pageSize={progressPaging.pageSize}
                onChange={progressPaging.setPage}
              onPageSizeChange={progressPaging.setPageSize}
                className="mt-3"
              />
            </>
          )}

          {tab === 'history' && <TaskHistory taskId={task.id} reloadKey={historyVersion} />}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteTask}
        tone="danger"
        title="Xóa task?"
        description={`Task ${task.ma_task} sẽ được chuyển vào mục Task đã xóa.`}
        confirmLabel="Xóa"
      />
    </div>
  );
}
