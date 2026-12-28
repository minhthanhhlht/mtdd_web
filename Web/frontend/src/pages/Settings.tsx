import { useEffect, useState } from 'react';
import { Monitor, Moon, SlidersHorizontal, Sun, Users } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
  Tabs,
  useTheme,
  type ThemeMode,
} from '../components/ui';
import Accounts from './Accounts';

const THEME_OPTIONS: Array<{ mode: ThemeMode; label: string; icon: typeof Sun }> = [
  { mode: 'light', label: 'Sáng', icon: Sun },
  { mode: 'dark', label: 'Tối', icon: Moon },
  { mode: 'system', label: 'Theo hệ thống', icon: Monitor },
];

function getTabFromPath(pathname: string): string {
  return pathname === '/settings/general' ? 'general' : 'accounts';
}

export default function Settings() {
  const [tab, setTab] = useState(() => getTabFromPath(window.location.pathname));
  const { mode, setMode } = useTheme();

  const handleTabChange = (nextTab: string) => {
    setTab(nextTab);
    const nextPath = `/settings/${nextTab}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
  };

  useEffect(() => {
    const onPopState = () => setTab(getTabFromPath(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Cài đặt" description="Quản lý tài khoản cá nhân, phân quyền và giao diện." />

      <Tabs
        variant="underline"
        value={tab}
        onChange={handleTabChange}
        items={[
          {
            value: 'accounts',
            label: (
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" />
                <span>Tài khoản</span>
              </span>
            ),
          },
          {
            value: 'general',
            label: (
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal className="size-4" />
                <span>Giao diện</span>
              </span>
            ),
          },
        ]}
      />

      {tab === 'accounts' ? (
        <Accounts embedded />
      ) : (
        <div className="max-w-xl">
          <Card>
            <CardHeader>
              <CardTitle>Chế độ hiển thị</CardTitle>
              <CardDescription>
                Chọn giao diện sáng, tối hoặc tự động theo cài đặt của hệ điều hành.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {THEME_OPTIONS.map((opt) => {
                  const IconComp = opt.icon;
                  return (
                    <Button
                      key={opt.mode}
                      variant={mode === opt.mode ? 'primary' : 'secondary'}
                      onClick={() => setMode(opt.mode)}
                    >
                      <IconComp className="size-4" />
                      <span>{opt.label}</span>
                    </Button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
