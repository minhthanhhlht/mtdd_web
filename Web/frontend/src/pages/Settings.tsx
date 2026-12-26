import { useEffect, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import type { ThemeMode } from '@astryxdesign/core/theme';
import { Monitor, Moon, SlidersHorizontal, Sun, Users } from 'lucide-react';
import { useThemeMode } from '../components/ThemeModeContext';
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
  const { mode, setMode } = useThemeMode();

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
    <div className="flex flex-col gap-4">
      <Heading level={1}>Cài đặt</Heading>

      <TabList value={tab} onChange={handleTabChange} hasDivider role="tablist" aria-label="Danh mục cài đặt">
        <Tab value="accounts" label="Tài khoản" icon={<Icon icon={Users} />} />
        <Tab value="general" label="Giao diện" icon={<Icon icon={SlidersHorizontal} />} />
      </TabList>

      {tab === 'accounts' ? (
        <Accounts embedded />
      ) : (
        <div className="max-w-xl">
          <Card padding={4}>
            <div className="flex flex-col gap-3">
              <Heading level={2}>Chế độ hiển thị</Heading>
              <Text color="secondary">
                Chọn giao diện sáng, tối hoặc tự động theo cài đặt của hệ điều hành.
              </Text>
              <div className="flex flex-wrap gap-2">
                {THEME_OPTIONS.map((opt) => (
                  <Button
                    key={opt.mode}
                    label={opt.label}
                    variant={mode === opt.mode ? 'primary' : 'secondary'}
                    icon={<Icon icon={opt.icon} />}
                    onClick={() => setMode(opt.mode)}
                  />
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
