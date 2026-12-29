import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, KeyRound, Plus, Trash2 } from 'lucide-react';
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
  SearchInput,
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
import { createApiKey, deleteApiKey, listAllApiKeys, listApiKeys, type ApiKeyItem } from '../../api';
import { useAuth } from '../../components/AuthContext';
import { formatDateTime } from '../constants';

export default function ApiKeysPanel({ isAdmin }: { isAdmin: boolean }) {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<ApiKeyItem[]>([]);
  const [name, setName] = useState('');
  const [expiryPreset, setExpiryPreset] = useState('0');
  const [customDate, setCustomDate] = useState('');
  const [search, setSearch] = useState('');
  const [createdKey, setCreatedKey] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ApiKeyItem | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set());

  const endpoint = 'https://mtdd.io.vn/api/external/attendance';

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((k) =>
      [k.ten, k.tien_to, k.chu_so_huu, k.ten_dang_nhap].some((v) =>
        String(v ?? '').toLowerCase().includes(q),
      ),
    );
  }, [items, search]);

  const keysPaging = usePagination(filtered, 10);

  const toggleReveal = (id: number) => {
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const options =
        expiryPreset === 'custom'
          ? { het_han: customDate }
          : { han_su_dung: Number(expiryPreset) || 0 };
      const created = await createApiKey(name.trim(), options);
      setCreatedKey(created.khoa);
      setName('');
      setCustomDate('');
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

  const curlExample = `curl -X POST ${endpoint} \\\n  -H "Authorization: Bearer <API key>" \\\n  -H "Content-Type: application/json" \\\n  -d '{"loai":"vao"}'`;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="size-4 text-primary" />
          Kết nối từ bên ngoài (API)
        </CardTitle>
        <CardDescription>
          Tạo API key rồi dùng nó để điện thoại, máy chấm công hay script tự gửi giờ vào/ra lên web này. Mỗi key gắn với tài khoản của bạn.{' '}
          {isAdmin
            ? 'Là quản trị viên, bạn xem lại được khóa đầy đủ của mọi tài khoản ở bảng bên dưới.'
            : 'Khóa đầy đủ chỉ hiện một lần lúc tạo, mất thì hãy tạo key mới.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[200px]">
            <Field label="Tên key (VD: Điện thoại, Cổng công ty)">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập tên gợi nhớ..."
              />
            </Field>
          </div>
          <div className="w-full sm:w-48">
            <Field label="Thời hạn">
              <Select
                value={expiryPreset}
                onChange={setExpiryPreset}
                options={[
                  { value: '0', label: 'Không hết hạn' },
                  { value: '7', label: '7 ngày' },
                  { value: '30', label: '30 ngày' },
                  { value: '90', label: '90 ngày' },
                  { value: '365', label: '1 năm (365 ngày)' },
                  { value: 'custom', label: 'Chọn ngày cụ thể' },
                ]}
              />
            </Field>
          </div>
          {expiryPreset === 'custom' && (
            <div className="w-full sm:w-44">
              <Field label="Ngày hết hạn">
                <Input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                />
              </Field>
            </div>
          )}
          <Button
            type="submit"
            loading={creating}
            disabled={!name.trim() || (expiryPreset === 'custom' && !customDate)}
          >
            <Plus className="size-4" />
            Tạo API key
          </Button>
        </form>

        {createdKey && (
          <Alert tone="success" title="Đã tạo API key. Hãy sao chép ngay, khóa này chỉ hiện một lần.">
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="rounded bg-surface px-2 py-1 text-xs font-mono border border-border break-all">
                {createdKey}
              </code>
              <CopyButton value={createdKey} />
            </div>
          </Alert>
        )}

        <div className="max-w-sm">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={isAdmin ? 'Tìm theo tên key, tiền tố khóa, chủ key...' : 'Tìm theo tên key, tiền tố khóa...'}
          />
        </div>

        <Table>
          <TableHead>
            <TableRow>
              {isAdmin && <TableTh>Chủ key</TableTh>}
              <TableTh>Tên</TableTh>
              <TableTh>Khóa</TableTh>
              <TableTh>Tạo lúc</TableTh>
              <TableTh>Hết hạn</TableTh>
              <TableTh>Dùng lần cuối</TableTh>
              <TableTh className="text-right">Thao tác</TableTh>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableEmpty colSpan={isAdmin ? 7 : 6} message={search.trim() ? 'Không tìm thấy key nào.' : 'Chưa có API key nào.'} />
            ) : (
              keysPaging.pagedItems.map((item) => {
                const shown = revealed.has(item.id);
                const owner = item.chu_so_huu || item.ten_dang_nhap || '';
                const canDelete = !isAdmin || !owner || owner === user?.ten_dang_nhap;
                return (
                  <TableRow key={item.id}>
                    {isAdmin && (
                      <TableTd>
                        <Badge tone="slate">{owner || '—'}</Badge>
                      </TableTd>
                    )}
                    <TableTd className="font-medium">{item.ten}</TableTd>
                    <TableTd>
                      {isAdmin && item.khoa ? (
                        <div className="inline-flex items-center gap-1.5">
                          <code className="text-xs font-mono text-fg">
                            {shown ? item.khoa : `${item.tien_to}…`}
                          </code>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            title={shown ? 'Ẩn khóa' : 'Hiện khóa'}
                            onClick={() => toggleReveal(item.id)}
                          >
                            {shown ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                          </Button>
                          <CopyButton value={item.khoa} />
                        </div>
                      ) : isAdmin ? (
                        <span className="inline-flex items-center gap-1.5 flex-wrap">
                          <code className="text-xs font-mono text-fg-muted">{item.tien_to}…</code>
                          <span className="text-[11px] text-fg-muted">
                            (không xem lại được: tạo bằng khóa bí mật cũ)
                          </span>
                        </span>
                      ) : (
                        <code className="text-xs font-mono text-fg-muted">{item.tien_to}…</code>
                      )}
                    </TableTd>
                    <TableTd className="text-xs text-fg-muted tabular-nums whitespace-nowrap">
                      {formatDateTime(item.tao_luc)}
                    </TableTd>
                    <TableTd className="text-xs whitespace-nowrap">
                      {!item.het_han ? (
                        <Badge tone="slate">Không hết hạn</Badge>
                      ) : new Date(item.het_han.replace(' ', 'T') + '+07:00').getTime() <= Date.now() ? (
                        <Badge tone="danger">Hết hạn ({formatDateTime(item.het_han)})</Badge>
                      ) : (
                        <Badge tone="info">{formatDateTime(item.het_han)}</Badge>
                      )}
                    </TableTd>
                    <TableTd className="text-xs text-fg-muted tabular-nums whitespace-nowrap">
                      {item.dung_lan_cuoi ? formatDateTime(item.dung_lan_cuoi) : 'Chưa dùng'}
                    </TableTd>
                    <TableTd className="text-right">
                      {canDelete && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          title="Xóa key"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="size-4 text-[var(--danger-fg)]" />
                        </Button>
                      )}
                    </TableTd>
                  </TableRow>
                );
              })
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

        <div className="rounded-[var(--radius-md)] border border-border bg-surface-muted/60 p-4 space-y-2 text-xs text-fg-muted">
          <div className="text-sm font-semibold text-fg">Cách gọi</div>
          <p>
            Gửi <strong>POST</strong> tới địa chỉ dưới đây kèm header{' '}
            <code className="font-mono text-fg">Authorization: Bearer &lt;API key&gt;</code> (hoặc{' '}
            <code className="font-mono text-fg">X-API-Key</code>). Thời gian có múi giờ sẽ được đổi sang giờ Việt Nam; bỏ trống thì lấy giờ lúc nhận.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded bg-surface px-2 py-1 font-mono text-fg border border-border break-all">
              {endpoint}
            </code>
            <CopyButton value={endpoint} />
          </div>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Body JSON (tùy chọn): <code className="font-mono text-fg">loai</code> ={' '}
              <code className="font-mono text-fg">vao</code> hoặc <code className="font-mono text-fg">ra</code> (bỏ trống thì tự đảo so với lượt trước),{' '}
              <code className="font-mono text-fg">thoi_gian</code> theo ISO 8601 (VD: <code className="font-mono text-fg">2026-12-09T08:30:00+07:00</code>),{' '}
              <code className="font-mono text-fg">ghi_chu</code>.
            </li>
            <li>
              Gọn hơn, không cần body: <code className="font-mono text-fg">POST {endpoint}/vao</code>,{' '}
              <code className="font-mono text-fg">/ra</code> hoặc <code className="font-mono text-fg">/toggle</code>.
            </li>
            <li>
              Xem trạng thái: <code className="font-mono text-fg">GET {endpoint}/status</code>.
            </li>
          </ul>
          <pre className="rounded bg-surface p-2.5 font-mono text-[11px] text-fg border border-border overflow-x-auto">
            {curlExample}
          </pre>
        </div>
      </CardContent>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        tone="danger"
        title="Xóa API key?"
        description={`Xóa key "${deleteTarget?.ten ?? ''}"? Hệ thống đang dùng key này sẽ bị từ chối ngay.`}
        confirmLabel="Xóa"
      />
    </Card>
  );
}
