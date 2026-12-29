import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Field,
  Input,
  PageHeader,
  Pagination,
  Table,
  TableBody,
  TableEmpty,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  Textarea,
  usePagination,
  useToast,
} from '../../components/ui';
import {
  createDataItem,
  createDataItemsBulk,
  deleteDataItem,
  listDataGroups,
  moveDataItem,
  updateDataItem,
  type DataGroup,
  type DataGroupItem,
} from '../../api';

export default function DataManagerPage() {
  const toast = useToast();
  const [groups, setGroups] = useState<DataGroup[]>([]);
  const [singleName, setSingleName] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [editing, setEditing] = useState<DataGroupItem | null>(null);
  const [editName, setEditName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DataGroupItem | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await listDataGroups();
      setGroups(res.groups);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được dữ liệu');
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const devGroup = groups.find((g) => g.key === 'dev');

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleName.trim()) return;
    setSaving(true);
    try {
      await createDataItem({ nhom: 'dev', ten: singleName.trim() });
      setSingleName('');
      toast.success('Đã thêm thành viên Dev');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Thêm thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleAddBulk = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = bulkText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (list.length === 0) return;
    setSaving(true);
    try {
      const res = await createDataItemsBulk({ nhom: 'dev', ten_list: list });
      setBulkText('');
      toast.success(`Đã thêm ${res.added} mục (bỏ qua ${res.skipped} mục trùng)`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Thêm hàng loạt thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editing || !editName.trim()) return;
    setSaving(true);
    try {
      await updateDataItem(editing.id, { ten: editName.trim() });
      setEditing(null);
      toast.success('Đã cập nhật tên');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cập nhật thất bại');
    } finally {
      setSaving(false);
    }
  };

  const devPaging = usePagination(devGroup?.items ?? [], 10);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý danh mục dữ liệu"
        description="Danh sách Dev dùng cho trường Dev Cross check trên task."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Thêm từng mục (Dev)</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddSingle} className="flex items-end gap-2">
              <div className="flex-1">
                <Field label="Tên Dev">
                  <Input
                    value={singleName}
                    onChange={(e) => setSingleName(e.target.value)}
                    placeholder="VD: Nguyen Van A"
                  />
                </Field>
              </div>
              <Button type="submit" loading={saving} disabled={!singleName.trim()}>
                <Plus className="size-4" />
                Thêm
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Thêm nhanh nhiều dòng</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddBulk} className="space-y-3">
              <Field label="Mỗi dòng một tên">
                <Textarea
                  rows={3}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'Nguyen Van A\nTran Thi B'}
                />
              </Field>
              <Button type="submit" variant="secondary" loading={saving} disabled={!bulkText.trim()}>
                Thêm danh sách
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách Dev ({devGroup?.items.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Thứ tự</TableTh>
                <TableTh>Tên</TableTh>
                <TableTh>Số task đang dùng</TableTh>
                <TableTh className="text-right">Thao tác</TableTh>
              </TableRow>
            </TableHead>
            <TableBody>
              {!devGroup || devGroup.items.length === 0 ? (
                <TableEmpty colSpan={4} message="Chưa có dữ liệu Dev nào." />
              ) : (
                devPaging.pagedItems.map((item, idx) => {
                  const globalIdx = (devPaging.page - 1) * devPaging.pageSize + idx;
                  return (
                  <TableRow key={item.id}>
                    <TableTd className="tabular-nums text-xs text-fg-muted">{globalIdx + 1}</TableTd>
                    <TableTd>
                      {editing?.id === item.id ? (
                        <div className="flex items-center gap-2 max-w-xs">
                          <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                          <Button type="button" size="sm" loading={saving} onClick={handleSaveEdit}>
                            Lưu
                          </Button>
                          <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(null)}>
                            Hủy
                          </Button>
                        </div>
                      ) : (
                        <span className="font-medium">{item.ten}</span>
                      )}
                    </TableTd>
                    <TableTd>
                      <Badge tone="slate">{item.so_task ?? 0}</Badge>
                    </TableTd>
                    <TableTd className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={globalIdx === 0}
                          onClick={async () => {
                            await moveDataItem(item.id, -1);
                            load();
                          }}
                        >
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={globalIdx === devGroup.items.length - 1}
                          onClick={async () => {
                            await moveDataItem(item.id, 1);
                            load();
                          }}
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setEditing(item);
                            setEditName(item.ten);
                          }}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={(item.so_task ?? 0) > 0}
                          onClick={() => setDeleteTarget(item)}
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
            page={devPaging.page}
            totalPages={devPaging.totalPages}
            totalItems={devPaging.totalItems}
            pageSize={devPaging.pageSize}
            onChange={devPaging.setPage}
              onPageSizeChange={devPaging.setPageSize}
            className="mt-3"
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteDataItem(deleteTarget.id);
            setDeleteTarget(null);
            toast.success('Đã xóa mục dữ liệu');
            load();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Xóa thất bại');
          }
        }}
        tone="danger"
        title="Xóa mục dữ liệu?"
        description={`Xóa "${deleteTarget?.ten ?? ''}" khỏi danh sách?`}
        confirmLabel="Xóa"
      />
    </div>
  );
}
