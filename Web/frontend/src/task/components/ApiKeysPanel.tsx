import { useCallback, useEffect, useState } from 'react';
import { KeyRound, Plus, Trash2 } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  CopyButton,
  Field,
  Input,
  Pagination,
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
import { createApiKey, deleteApiKey, listAllApiKeys, listApiKeys, type ApiKeyItem } from '../../api';
import { formatDateTime } from '../constants';

export default function ApiKeysPanel({ isAdmin }: { isAdmin: boolean }) {
  const toast = useToast();
  const [items, setItems] = useState<ApiKeyItem[]>([]);
  const keysPaging = usePagination(items, 10);
  const [name, setName] = useState('');
  const [createdKey, setCreatedKey] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ApiKeyItem | null>(null);

  const load = useCallback(async () => {
    try {
      const res = isAdmin ? await listAllApiKeys() : await listApiKeys();
      setItems(res.items);
    } catch {
      setItems([]);
    }
  }, [isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const created = await createApiKey(name.trim());
      setCreatedKey(created.khoa);
      setName('');
      toast.success('Đã tạo API key mới');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tạo được API key');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteApiKey(deleteTarget.id);
      toast.success('Đã thu hồi API key');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xóa thất bại');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="size-4 text-primary" />
          API Key chấm công tự động
        </CardTitle>
        <CardDescription>
          Dùng cho Phím tắt iPhone hoặc script bên ngoài gọi POST <code>/api/external/attendance</code> với header{' '}
          <code>X-API-Key</code>.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[200px]">
            <Field label="Tên khóa (VD: iPhone cá nhân)">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập tên gợi nhớ..."
              />
            </Field>
          </div>
          <Button type="submit" loading={creating} disabled={!name.trim()}>
            <Plus className="size-4" />
            Tạo API key
          </Button>
        </form>

        {createdKey && (
          <Alert tone="success" title="Hãy sao chép API key mới tạo ngay">
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="rounded bg-surface px-2 py-1 text-xs font-mono border border-border break-all">
                {createdKey}
              </code>
              <CopyButton value={createdKey} />
            </div>
          </Alert>
        )}

        <Table>
          <TableHead>
            <TableRow>
              <TableTh>Tên</TableTh>
              {isAdmin && <TableTh>Tài khoản</TableTh>}
              <TableTh>Khóa</TableTh>
              <TableTh>Dùng lần cuối</TableTh>
              <TableTh className="text-right">Thao tác</TableTh>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.length === 0 ? (
              <TableEmpty colSpan={isAdmin ? 5 : 4} message="Chưa có API key nào." />
            ) : (
              keysPaging.pagedItems.map((item) => (
                <TableRow key={item.id}>
                  <TableTd className="font-medium">{item.ten}</TableTd>
                  {isAdmin && (
                    <TableTd>
                      <Badge tone="slate">{item.chu_so_huu || item.ten_dang_nhap || '—'}</Badge>
                    </TableTd>
                  )}
                  <TableTd>
                    <div className="flex items-center gap-2">
                      <code className="text-xs font-mono text-fg-muted">
                        {item.khoa ? item.khoa : `${item.tien_to}...`}
                      </code>
                      {item.khoa && <CopyButton value={item.khoa} />}
                    </div>
                  </TableTd>
                  <TableTd className="text-xs text-fg-muted tabular-nums">
                    {formatDateTime(item.dung_lan_cuoi)}
                  </TableTd>
                  <TableTd className="text-right">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title="Thu hồi khóa"
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="size-4 text-[var(--danger-fg)]" />
                    </Button>
                  </TableTd>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <Pagination
          page={keysPaging.page}
          totalPages={keysPaging.totalPages}
          totalItems={keysPaging.totalItems}
          pageSize={keysPaging.pageSize}
          onChange={keysPaging.setPage}
        />
      </CardContent>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        tone="danger"
        title="Thu hồi API key?"
        description={`Khóa "${deleteTarget?.ten ?? ''}" sẽ ngừng hoạt động ngay lập tức.`}
        confirmLabel="Thu hồi"
      />
    </Card>
  );
}
