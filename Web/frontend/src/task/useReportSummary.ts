import { useCallback, useEffect, useState } from 'react';
import { listTasks, type TaskItem } from '../api';
import { REPORT_CUTOFF_TIME } from './constants';
import { getReportStatus } from './reportStatus';

export function notifyReportChanged() {
  window.dispatchEvent(new Event('report-changed'));
}

export default function useReportSummary(reloadKey: string) {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [now, setNow] = useState(() => new Date());
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    window.addEventListener('report-changed', reload);
    return () => window.removeEventListener('report-changed', reload);
  }, [reload]);

  useEffect(() => {
    let cancelled = false;
    listTasks({ notUpdated: true, page: 1, limit: 200 })
      .then((data) => {
        if (!cancelled) setTasks(data.items);
      })
      .catch(() => {
        if (!cancelled) setTasks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey, version]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const afterCutoff = now.toLocaleTimeString('sv-SE').slice(0, 5) >= REPORT_CUTOFF_TIME;
  const missed = tasks.filter((t) => getReportStatus(t, now).level === 'missed').length;
  const total = tasks.length;
  return { total, missed, now, afterCutoff, reload };
}
