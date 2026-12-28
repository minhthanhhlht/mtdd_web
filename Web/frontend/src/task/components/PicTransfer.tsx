import { useEffect, useState } from 'react';
import { Button, Select } from '../../components/ui';
import { listUsers, transferTask, type UserItem } from '../../api';

export interface PicTransferProps {
  taskId: number;
  currentOwnerId: number | null;
  onTransferred: () => void;
}

export default function PicTransfer({ taskId, currentOwnerId, onTransferred }: PicTransferProps) {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [selectedId, setSelectedId] = useState(currentOwnerId ? String(currentOwnerId) : '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    listUsers()
      .then((data) => setUsers(data.items))
      .catch(() => setUsers([]));
  }, []);

  useEffect(() => {
    setSelectedId(currentOwnerId ? String(currentOwnerId) : '');
  }, [currentOwnerId]);

  const handleTransfer = async () => {
    const targetId = Number(selectedId);
    if (!targetId || targetId === currentOwnerId) return;
    setSaving(true);
    setMsg('');
    try {
      await transferTask(taskId, targetId);
      setMsg('Đã chuyển PIC');
      onTransferred();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Chuyển PIC thất bại');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="w-48">
        <Select
          value={selectedId}
          onChange={setSelectedId}
          options={users.map((u) => ({ value: String(u.id), label: u.ten_dang_nhap }))}
          placeholder="Chọn PIC..."
          searchable
        />
      </div>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        loading={saving}
        disabled={!selectedId || Number(selectedId) === currentOwnerId}
        onClick={handleTransfer}
      >
        Chuyển PIC
      </Button>
      {msg && <span className="text-xs text-fg-muted">{msg}</span>}
    </div>
  );
}
