import { useEffect, useState } from 'react';
import { listDataGroups, type DataGroupItem } from '../api';

export default function useDataItems(group: string) {
  const [items, setItems] = useState<DataGroupItem[]>([]);
  useEffect(() => {
    let cancelled = false;
    listDataGroups()
      .then((data) => {
        if (!cancelled) setItems(data.groups.find((g) => g.key === group)?.items ?? []);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [group]);
  return { items };
}
