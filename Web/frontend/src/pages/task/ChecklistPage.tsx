import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  ConfirmDialog,
  Input,
  PageHeader,
  Pagination,
  RadioGroup,
  SearchInput,
  Select,
  Tabs,
  useToast,
} from '../../components/ui';
import {
  applyTemplates,
  getTemplates,
  listChecklists,
  listTasks,
  saveTemplates,
  setAllChecklist,
  setChecklistItem,
  type ChecklistItem,
  type TaskItem,
} from '../../api';
import { useAuth } from '../../components/AuthContext';
import { PAGE_SIZE_OPTIONS } from '../../task/constants';
import usePageSize from '../../task/usePageSize';
import ChecklistBox from '../../task/components/ChecklistBox';
import StatusBadge from '../../task/components/StatusBadge';
import { useStatuses } from '../../task/components/StatusContext';

type ChecklistTask = TaskItem & { checklist_items: ChecklistItem[] };

function ChecklistTemplateTab({ onApplied }: { onApplied: () => void }) {
  const toast = useToast();
  const [savedItems, setSavedItems] = useState<string[]>([]);
  const [items, setItems] = useState<string[]>([]);
  const [newItem, setNewItem] = useState('');
  const [saving, setSaving] = useState(false);

  const [applyMode, setApplyMode] = useState('all');
  const [activeTasks, setActiveTasks] = useState<TaskItem[]>([]);
  const [taskSearch, setTaskSearch] = useState('');
  const [selectedTaskIds, setSelectedTaskIds] = useState<number[]>([]);
  const [applying, setApplying] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const loadTemplates = useCallback(async () => {
    try {
      const res = await getTemplates();
      const list = res.items.map((i) => i.ten_muc);
      setSavedItems(list);
      setItems(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được mẫu checklist');
    }
  }, [toast]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  useEffect(() => {
    if (applyMode !== 'some') return;
    listTasks({ page: 1, limit: 200, q: taskSearch.trim() || undefined })
      .then((res) => setActiveTasks(res.items))
      .catch(() => setActiveTasks([]));
  }, [applyMode, taskSearch]);

  const dirty =
    items.length !== savedItems.length || items.some((val, idx) => val.trim() !== (savedItems[idx] ?? '').trim());

  const moveItem = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setItems(copy);
  };

  const handleSave = async () => {
    const cleaned = items.map((s) => s.trim()).filter(Boolean);
    if (cleaned.length === 0) return;
    setSaving(true);
    try {
      const res = await saveTemplates(cleaned.map((ten_muc) => ({ ten_muc })));
      const list = res.items.map((i) => i.ten_muc);
      setSavedItems(list);
      setItems(list);
      toast.success('Đã lưu mẫu checklist');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu mẫu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleApply = async () => {
    setApplying(true);
    try {
      const res = await applyTemplates(applyMode === 'all' ? { all: true } : { task_ids: selectedTaskIds });
      const skipped = res.tasks_bo_qua > 0 ? ` (bỏ qua ${res.tasks_bo_qua} task đã hoàn thành)` : '';
      if (res.tasks_thay_doi === 0) {
        toast.info(`Không có gì thay đổi, checklist đã đúng mẫu${skipped}`);
      } else {
        toast.success(
          `Đã ghi đè checklist của ${res.tasks_thay_doi}/${res.tasks} task (thêm ${res.muc_them}, xóa ${res.muc_xoa} mục)${skipped}`,
        );
      }
      setConfirmOpen(false);
      onApplied();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Áp dụng mẫu thất bại');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Mẫu checklist cho task mới ({items.length} mục)</CardTitle>
            <CardDescription>Thêm, sửa, xóa hoặc đổi thứ tự các mục checklist mặc định.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {dirty && (
              <Button type="button" variant="secondary" onClick={() => setItems(savedItems)}>
                <RotateCcw className="size-4" />
                Hoàn tác
              </Button>
            )}
            <Button type="button" loading={saving} disabled={!dirty} onClick={handleSave}>
              <Save className="size-4" />
              Lưu mẫu
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newItem.trim()) return;
              setItems((prev) => [...prev, newItem.trim()]);
              setNewItem('');
            }}
            className="flex items-center gap-2"
          >
            <Input
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="Thêm mục checklist mới..."
            />
            <Button type="submit" variant="secondary" disabled={!newItem.trim()}>
              <Plus className="size-4" />
              Thêm
            </Button>
          </form>

          <div className="divide-y divide-border rounded-lg border border-border">
            {items.map((text, idx) => (
              <div key={idx} className="flex items-center gap-2 px-3 py-2">
                <span className="text-xs font-mono text-fg-muted w-6">{idx + 1}.</span>
                <Input
                  value={text}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = e.target.value;
                    setItems(next);
                  }}
                />
                <div className="flex items-center gap-1 shrink-0">
                  <Button type="button" size="icon" variant="ghost" disabled={idx === 0} onClick={() => moveItem(idx, -1)}>
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={items.length <= 1}
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="size-3.5 text-[var(--danger-fg)]" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Áp dụng mẫu cho task đã có</CardTitle>
          <CardDescription>
            Ghi đè checklist của các task chưa hoàn thành theo mẫu hiện tại (giữ nguyên tick với các mục trùng tên).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <RadioGroup
            name="apply-mode"
            value={applyMode}
            onChange={setApplyMode}
            orientation="horizontal"
            options={[
              { value: 'all', label: 'Tất cả task chưa hoàn thành' },
              { value: 'some', label: 'Chọn task cụ thể' },
            ]}
          />

          {applyMode === 'some' && (
            <div className="space-y-2 rounded-lg border border-border p-3 bg-surface-2/30">
              <SearchInput
                value={taskSearch}
                onChange={setTaskSearch}
                placeholder="Tìm task cần áp dụng..."
              />
              <div className="max-h-56 overflow-y-auto divide-y divide-border">
                {activeTasks.map((t) => (
                  <div key={t.id} className="py-2">
                    <Checkbox
                      checked={selectedTaskIds.includes(t.id)}
                      onChange={(c) =>
                        setSelectedTaskIds((prev) => (c ? [...new Set([...prev, t.id])] : prev.filter((x) => x !== t.id)))
                      }
                      label={
                        <span className="text-sm">
                          <span className="font-mono text-xs text-primary mr-2">{t.ma_task}</span>
                          {t.ten}
                        </span>
                      }
                    />
                  </div>
                ))}
                {activeTasks.length === 0 && (
                  <p className="py-4 text-center text-xs text-fg-muted">Không có task phù hợp.</p>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="danger"
              disabled={dirty || applying || (applyMode === 'some' && selectedTaskIds.length === 0)}
              onClick={() => setConfirmOpen(true)}
            >
              Áp dụng mẫu (ghi đè)
            </Button>
            {dirty && <span className="text-xs text-fg-muted">Hãy lưu hoặc hoàn tác mẫu trước khi áp dụng.</span>}
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleApply}
        loading={applying}
        tone="danger"
        title="Áp dụng mẫu (ghi đè)?"
        description={`Ghi đè checklist của ${applyMode === 'all' ? 'tất cả task chưa hoàn thành' : `${selectedTaskIds.length} task đã chọn`} bằng mẫu hiện tại? Mục không có trong mẫu sẽ bị xóa, mục trùng tên giữ trạng thái tick.`}
        confirmLabel="Ghi đè"
      />
    </div>
  );
}

export default function ChecklistPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const { getOptions } = useStatuses();
  const isAdmin = user?.vai_tro === 'admin';

  const [tab, setTab] = useState(isAdmin ? 'template' : 'overview');
  const [items, setItems] = useState<ChecklistTask[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = usePageSize();
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [archived, setArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyTaskId, setBusyTaskId] = useState<number | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await listChecklists({
        q: q.trim() || undefined,
        status: !archived && statusFilter ? statusFilter : undefined,
        archived,
        page,
        limit,
      });
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      if (!silent) toast.error(err instanceof Error ? err.message : 'Không tải được checklist');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [q, statusFilter, archived, page, limit, toast]);

  useEffect(() => {
    if (tab === 'overview') load();
  }, [tab, load]);

  const handleToggleItem = async (taskId: number, item: ChecklistItem) => {
    const nextDone = !item.da_xong;
    const prevItems = items;
    setItems((curr) =>
      curr.map((t) => {
        if (t.id !== taskId) return t;
        const nextChecklist = t.checklist_items.map((c) => (c.id === item.id ? { ...c, da_xong: nextDone ? 1 : 0 } : c));
        const doneCount = nextChecklist.filter((c) => Boolean(c.da_xong)).length;
        return { ...t, checklist_items: nextChecklist, checklist_da_xong: doneCount };
      }),
    );
    setBusyTaskId(taskId);
    try {
      await setChecklistItem(item.id, nextDone);
      await load(true);
    } catch (err) {
      setItems(prevItems);
      toast.error(err instanceof Error ? err.message : 'Cập nhật thất bại');
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleToggleAll = async (taskId: number, done: boolean) => {
    const prevItems = items;
    setItems((curr) =>
      curr.map((t) => {
        if (t.id !== taskId) return t;
        const nextChecklist = t.checklist_items.map((c) => ({ ...c, da_xong: done ? 1 : 0 }));
        return { ...t, checklist_items: nextChecklist, checklist_da_xong: done ? nextChecklist.length : 0 };
      }),
    );
    setBusyTaskId(taskId);
    try {
      await setAllChecklist(taskId, done);
      await load(true);
    } catch (err) {
      setItems(prevItems);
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
        description="Quản lý mẫu checklist mặc định và tick nhanh checklist theo từng task."
      />

      {isAdmin && (
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'template', label: 'Mẫu checklist' },
            { value: 'overview', label: 'Tổng hợp theo task' },
          ]}
        />
      )}

      {tab === 'template' && isAdmin ? (
        <ChecklistTemplateTab onApplied={() => setTab('overview')} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="w-full sm:w-72">
                <SearchInput
                  value={q}
                  onChange={(val) => {
                    setQ(val);
                    setPage(1);
                  }}
                  placeholder="Tìm số Pwire hoặc tên task..."
                />
              </div>
              {!archived && (
                <div className="w-52">
                  <Select
                    value={statusFilter}
                    onChange={(v) => {
                      setStatusFilter(v);
                      setPage(1);
                    }}
                    options={[{ value: '', label: 'Tất cả trạng thái' }, ...getOptions()]}
                    searchable
                  />
                </div>
              )}
              <div className="w-44">
                <Select
                  value={archived ? '1' : '0'}
                  onChange={(v) => {
                    setArchived(v === '1');
                    setStatusFilter('');
                    setPage(1);
                  }}
                  options={[
                    { value: '0', label: 'Đang xử lý' },
                    { value: '1', label: 'Đã hoàn thành' },
                  ]}
                />
              </div>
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

          {loading ? (
            <div className="py-10 text-center text-sm text-fg-muted">Đang tải checklist...</div>
          ) : items.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-fg-muted">Không có task nào phù hợp.</CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {items.map((task) => (
                <Card key={task.id}>
                  <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
                    <div className="min-w-0 flex-1">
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
      )}
    </div>
  );
}
