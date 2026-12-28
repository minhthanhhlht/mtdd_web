import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { listStatuses, type TaskStatusItem } from '../../api';
import { STATUS_COLOR_OPTIONS } from '../constants';

interface StatusContextValue {
  statuses: TaskStatusItem[];
  loading: boolean;
  reload: () => Promise<void>;
  getStatus: (name: string) => TaskStatusItem | undefined;
  getTone: (name: string) => (typeof STATUS_COLOR_OPTIONS)[string]['tone'];
  getOptions: (extra?: string) => Array<{ value: string; label: string }>;
}

const StatusContext = createContext<StatusContextValue | null>(null);

export function StatusProvider({ children }: { children: ReactNode }) {
  const [statuses, setStatuses] = useState<TaskStatusItem[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const data = await listStatuses();
      setStatuses(data.items);
    } catch {
      setStatuses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const getStatus = useCallback(
    (name: string) => statuses.find((s) => s.ten.toLowerCase() === String(name ?? '').toLowerCase()),
    [statuses],
  );

  const getTone = useCallback(
    (name: string) => {
      const color = getStatus(name)?.mau ?? 'gray';
      return (STATUS_COLOR_OPTIONS[color] ?? STATUS_COLOR_OPTIONS.gray).tone;
    },
    [getStatus],
  );

  const getOptions = useCallback(
    (extra?: string) => {
      const options = statuses.map((s) => ({ value: s.ten, label: s.ten }));
      if (extra && !getStatus(extra)) options.unshift({ value: extra, label: extra });
      return options;
    },
    [statuses, getStatus],
  );

  return (
    <StatusContext.Provider value={{ statuses, loading, reload, getStatus, getTone, getOptions }}>
      {children}
    </StatusContext.Provider>
  );
}

export function useStatuses() {
  const ctx = useContext(StatusContext);
  if (!ctx) throw new Error('useStatuses phải dùng trong StatusProvider');
  return ctx;
}
