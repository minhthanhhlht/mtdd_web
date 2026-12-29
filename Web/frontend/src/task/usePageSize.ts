import { useState } from 'react';
import { updateUserSettings } from '../api';
import { PAGE_SIZE, PAGE_SIZE_OPTIONS } from './constants';

export default function usePageSize(): [number, (value: number) => void] {
  const [limit, setLimit] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('pageSize'));
      return (PAGE_SIZE_OPTIONS as readonly number[]).includes(saved) ? saved : PAGE_SIZE;
    } catch {
      return PAGE_SIZE;
    }
  });
  const changeLimit = (value: number) => {
    setLimit(value);
    try {
      localStorage.setItem('pageSize', String(value));
    } catch {
      // ignore storage errors
    }
    updateUserSettings({ pageSize: value }).catch(() => {});
  };
  return [limit, changeLimit];
}
