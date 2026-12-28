import { useState } from 'react';
import { Button, Field, Input, Select, Textarea } from '../../components/ui';
import { ISSUE_TYPES } from '../constants';

export interface IssueFormProps {
  onAdd: (payload: { loai: 'QnA' | 'Process'; ly_do: string; nguoi_lien_quan: string }) => Promise<void>;
}

export default function IssueForm({ onAdd }: IssueFormProps) {
  const [type, setType] = useState<'QnA' | 'Process'>('QnA');
  const [reason, setReason] = useState('');
  const [related, setRelated] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Nội dung vấn đề không được để trống');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onAdd({ loai: type, ly_do: reason.trim(), nguoi_lien_quan: related.trim() });
      setReason('');
      setRelated('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thêm được vấn đề');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-border bg-surface-2/40 p-3 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Field label="Loại">
          <Select
            value={type}
            onChange={(val) => setType(val as 'QnA' | 'Process')}
            options={ISSUE_TYPES.map((t) => ({ value: t, label: t }))}
          />
        </Field>
        <div className="md:col-span-2">
          <Field label="Người liên quan">
            <Input
              value={related}
              onChange={(e) => setRelated(e.target.value)}
              placeholder="VD: Dev A, BrSE B..."
            />
          </Field>
        </div>
      </div>
      <Field label="Lý do / Mô tả vấn đề" required error={error}>
        <Textarea
          rows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Nhập chi tiết vấn đề QnA hoặc Process..."
        />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" size="sm" loading={saving}>
          Thêm vấn đề
        </Button>
      </div>
    </form>
  );
}
