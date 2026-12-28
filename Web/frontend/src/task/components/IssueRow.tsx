import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Badge, Button, Input, Select, Textarea } from '../../components/ui';
import type { IssueItem } from '../../api';
import { formatDateTime, ISSUE_STATUSES, ISSUE_TYPES } from '../constants';

export interface IssueRowProps {
  issue: IssueItem;
  onUpdate: (
    id: number,
    patch: Partial<{ loai: 'QnA' | 'Process'; ly_do: string; nguoi_lien_quan: string; trang_thai: 'Mở' | 'Đã xử lý' }>,
  ) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export default function IssueRow({ issue, onUpdate, onDelete }: IssueRowProps) {
  const [editing, setEditing] = useState(false);
  const [type, setType] = useState<'QnA' | 'Process'>(issue.loai);
  const [reason, setReason] = useState(issue.ly_do);
  const [related, setRelated] = useState(issue.nguoi_lien_quan);
  const [status, setStatus] = useState<'Mở' | 'Đã xử lý'>(issue.trang_thai);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!reason.trim()) return;
    setSaving(true);
    try {
      await onUpdate(issue.id, {
        loai: type,
        ly_do: reason.trim(),
        nguoi_lien_quan: related.trim(),
        trang_thai: status,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <div className="rounded-lg border border-border bg-surface p-3 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <Select
            value={type}
            onChange={(v) => setType(v as 'QnA' | 'Process')}
            options={ISSUE_TYPES.map((t) => ({ value: t, label: t }))}
          />
          <Select
            value={status}
            onChange={(v) => setStatus(v as 'Mở' | 'Đã xử lý')}
            options={ISSUE_STATUSES.map((s) => ({ value: s, label: s }))}
          />
          <Input
            value={related}
            onChange={(e) => setRelated(e.target.value)}
            placeholder="Người liên quan"
          />
        </div>
        <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="flex justify-end gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(false)}>
            Hủy
          </Button>
          <Button type="button" size="sm" loading={saving} onClick={handleSave}>
            Lưu
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-surface p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={issue.loai === 'QnA' ? 'info' : 'violet'}>{issue.loai}</Badge>
          <Badge tone={issue.trang_thai === 'Đã xử lý' ? 'success' : 'warning'}>{issue.trang_thai}</Badge>
          <span className="text-xs text-fg-muted tabular-nums">{formatDateTime(issue.ngay_gio)}</span>
          {issue.nguoi_lien_quan && (
            <span className="text-xs text-fg-muted">• Liên quan: {issue.nguoi_lien_quan}</span>
          )}
        </div>
        <p className="text-sm text-fg whitespace-pre-wrap">{issue.ly_do}</p>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() =>
            onUpdate(issue.id, { trang_thai: issue.trang_thai === 'Mở' ? 'Đã xử lý' : 'Mở' })
          }
        >
          {issue.trang_thai === 'Mở' ? 'Đánh dấu đã xử lý' : 'Mở lại'}
        </Button>
        <Button type="button" size="icon" variant="ghost" title="Sửa" onClick={() => setEditing(true)}>
          <Pencil className="size-3.5" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          title="Xóa"
          onClick={() => onDelete(issue.id)}
        >
          <Trash2 className="size-3.5 text-[var(--danger-fg)]" />
        </Button>
      </div>
    </div>
  );
}
