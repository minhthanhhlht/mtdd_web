import { useEffect, useState } from 'react';
import { Button, Field, Input, Select } from '../../components/ui';
import type { TaskItem } from '../../api';
import {
  DEFAULT_ASSIGNER,
  fromInputDateTime,
  getNow,
  isHttpUrl,
  LINK_MESSAGE,
  PWIRE_NUMBER_MESSAGE,
  PWIRE_NUMBER_PATTERN,
  sanitizePwireNumber,
  TASK_CODE_PREFIX,
  toInputDateTime,
} from '../constants';
import useDataItems from '../useDataItems';
import RichNoteEditor from './RichNoteEditor';
import { useStatuses } from './StatusContext';

export interface TaskFormProps {
  initial?: Partial<TaskItem> | null;
  submitLabel?: string;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
  onCancel?: () => void;
}

export default function TaskForm({ initial, submitLabel = 'Lưu', onSubmit, onCancel }: TaskFormProps) {
  const isEdit = Boolean(initial?.id);
  const { items: devItems } = useDataItems('dev');
  const { getOptions } = useStatuses();

  const [code, setCode] = useState(initial?.ma_task ?? TASK_CODE_PREFIX);
  const [name, setName] = useState(initial?.ten ?? '');
  const [receivedAt, setReceivedAt] = useState(toInputDateTime(initial?.ngay_nhan ?? getNow()));
  const [deadline, setDeadline] = useState(toInputDateTime(initial?.deadline));
  const [devDoneAt, setDevDoneAt] = useState(toInputDateTime(initial?.dev_hoan_thanh_thuc_te));
  const [assigner, setAssigner] = useState(initial?.nguoi_giao ?? DEFAULT_ASSIGNER);
  const [devCrossCheck, setDevCrossCheck] = useState(initial?.dev_cross_check ?? '');
  const [link, setLink] = useState(initial?.link_test_case ?? '');
  const [progress, setProgress] = useState(String(initial?.tien_do ?? 0));
  const [status, setStatus] = useState(initial?.trang_thai ?? 'OPEN');
  const [note, setNote] = useState(initial?.ghi_chu ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!initial) return;
    setCode(initial.ma_task ?? TASK_CODE_PREFIX);
    setName(initial.ten ?? '');
    setReceivedAt(toInputDateTime(initial.ngay_nhan ?? getNow()));
    setDeadline(toInputDateTime(initial.deadline));
    setDevDoneAt(toInputDateTime(initial.dev_hoan_thanh_thuc_te));
    setAssigner(initial.nguoi_giao ?? DEFAULT_ASSIGNER);
    setDevCrossCheck(initial.dev_cross_check ?? '');
    setLink(initial.link_test_case ?? '');
    setProgress(String(initial.tien_do ?? 0));
    setStatus(initial.trang_thai ?? 'OPEN');
    setNote(initial.ghi_chu ?? '');
  }, [initial]);

  const devOptions = [
    { value: '', label: '(Chưa chọn)' },
    ...devItems.map((item) => ({ value: item.ten, label: item.ten })),
    ...(devCrossCheck && !devItems.some((item) => item.ten.toLowerCase() === devCrossCheck.toLowerCase())
      ? [{ value: devCrossCheck, label: devCrossCheck }]
      : []),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const trimmedCode = code.trim();
    if (!isEdit || trimmedCode !== initial?.ma_task) {
      if (!PWIRE_NUMBER_PATTERN.test(trimmedCode)) nextErrors.ma_task = PWIRE_NUMBER_MESSAGE;
    }
    if (!name.trim()) nextErrors.ten = 'Tên task không được để trống';
    if (!receivedAt) nextErrors.ngay_nhan = 'Ngày giờ nhận không được để trống';
    if (!assigner.trim()) nextErrors.nguoi_giao = 'Người giao không được để trống';
    const trimmedLink = link.trim();
    if (trimmedLink && (!isEdit || trimmedLink !== initial?.link_test_case) && !isHttpUrl(trimmedLink)) {
      nextErrors.link_test_case = LINK_MESSAGE;
    }
    const pct = Number(progress);
    if (isEdit && (!Number.isInteger(pct) || pct < 0 || pct > 100)) {
      nextErrors.tien_do = 'Tiến độ phải là số nguyên từ 0 đến 100';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: Record<string, unknown> = {
      ma_task: trimmedCode,
      ten: name.trim(),
      ngay_nhan: fromInputDateTime(receivedAt),
      deadline: deadline ? fromInputDateTime(deadline) : '',
      dev_hoan_thanh_thuc_te: devDoneAt ? fromInputDateTime(devDoneAt) : '',
      nguoi_giao: assigner.trim(),
      dev_cross_check: devCrossCheck,
      link_test_case: trimmedLink,
      ghi_chu: note,
    };
    if (isEdit) {
      payload.tien_do = pct;
      payload.trang_thai = status;
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Lưu thất bại' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Số Pwire" required error={errors.ma_task}>
          <Input
            value={code}
            onChange={(e) => setCode(sanitizePwireNumber(e.target.value, code))}
            placeholder="PP000017-205779"
            invalid={Boolean(errors.ma_task)}
          />
        </Field>
        <Field label="Tên task" required error={errors.ten}>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nhập tên task..."
            invalid={Boolean(errors.ten)}
          />
        </Field>
        <Field label="Ngày giờ nhận" required error={errors.ngay_nhan}>
          <Input
            type="datetime-local"
            value={receivedAt}
            onChange={(e) => setReceivedAt(e.target.value)}
            invalid={Boolean(errors.ngay_nhan)}
          />
        </Field>
        <Field label="Deadline" error={errors.deadline}>
          <Input
            type="datetime-local"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </Field>
        <Field label="Người giao" required error={errors.nguoi_giao}>
          <Input
            value={assigner}
            onChange={(e) => setAssigner(e.target.value)}
            invalid={Boolean(errors.nguoi_giao)}
          />
        </Field>
        <Field label="Dev Cross check">
          <Select
            value={devCrossCheck}
            onChange={setDevCrossCheck}
            options={devOptions}
            searchable
          />
        </Field>
        <Field label="Link Pwire" error={errors.link_test_case}>
          <Input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://..."
            invalid={Boolean(errors.link_test_case)}
          />
        </Field>
        <Field label="Thực tế dev hoàn thành">
          <Input
            type="datetime-local"
            value={devDoneAt}
            onChange={(e) => setDevDoneAt(e.target.value)}
          />
        </Field>
        {isEdit && (
          <>
            <Field label="Tiến độ (%)" error={errors.tien_do}>
              <Input
                type="number"
                min={0}
                max={100}
                value={progress}
                onChange={(e) => setProgress(e.target.value)}
                invalid={Boolean(errors.tien_do)}
              />
            </Field>
            <Field label="Trạng thái">
              <Select value={status} onChange={setStatus} options={getOptions(status)} searchable />
            </Field>
          </>
        )}
      </div>

      <Field label="Ghi chú">
        <RichNoteEditor value={note} onChange={setNote} placeholder="Ghi chú hoặc dán ảnh minh họa..." />
      </Field>

      {errors.form && <p className="text-sm text-[var(--danger-fg)]">{errors.form}</p>}

      <div className="flex items-center justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Hủy
          </Button>
        )}
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
