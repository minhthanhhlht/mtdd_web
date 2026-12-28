import { useEffect, useState } from 'react';

export function useWifiEventSource<T = Record<string, any>>(path: string, initialData: T | null = null) {
  const [data, setData] = useState<T | null>(initialData);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const es = new EventSource(`/api/wifi${path}`, { withCredentials: true });
    es.onopen = () => setConnected(true);
    es.onmessage = (event) => {
      try {
        setData(JSON.parse(event.data) as T);
        setConnected(true);
      } catch {
        // ignore parse errors
      }
    };
    es.onerror = () => {
      setConnected(false);
    };
    return () => {
      es.close();
    };
  }, [path]);

  return { data, connected, setData };
}
