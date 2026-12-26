import { useEffect, useState } from 'react';
import { AppShell } from '@astryxdesign/core/AppShell';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { SideNav, SideNavItem } from '@astryxdesign/core/SideNav';
import { Text } from '@astryxdesign/core/Text';
import {
  Bot,
  Download,
  FolderKanban,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
} from 'lucide-react';
import { useAuth } from './components/AuthContext';
import Logo from './components/Logo';
import { useThemeMode } from './components/ThemeModeContext';
import UserChip from './components/UserChip';
import SettingsPage from './pages/Settings';
import Storage from './pages/Storage';

interface MenuItem {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const MENU: MenuItem[] = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'projects', label: 'Dự án', icon: FolderKanban },
  { id: 'storage', label: 'Lưu trữ', icon: HardDrive },
  { id: 'ai', label: 'Trợ lý AI', icon: Bot },
];

const VALID_PAGES = ['overview', 'projects', 'storage', 'ai', 'settings'] as const;

function getPageFromPath(pathname: string): string {
  const seg = pathname.split('/').filter(Boolean)[0];
  if (seg && (VALID_PAGES as readonly string[]).includes(seg)) {
    return seg;
  }
  return 'storage';
}

export default function App() {
  const { user, logout } = useAuth();
  const [activeId, setActiveId] = useState(() => getPageFromPath(window.location.pathname));
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navigateTo = (id: string) => {
    setActiveId(id);
    const nextPath = id === 'settings' ? '/settings/accounts' : `/${id}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
  };

  useEffect(() => {
    const onPopState = () => setActiveId(getPageFromPath(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  const { mode, setMode } = useThemeMode();
  const isDark =
    mode === 'dark' ||
    (mode === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const isAdmin = user?.vai_tro === 'admin';
  const activeItem = MENU.find((m) => m.id === activeId) ?? MENU[0];

  const sideNav = (
    <SideNav
      aria-label="Menu chính"
      collapsible={{
        isCollapsed,
        onCollapsedChange: setIsCollapsed,
        hasButton: false,
      }}
      header={
        <button
          type="button"
          onClick={() => navigateTo('overview')}
          aria-label="Về trang chủ"
          className="flex min-w-0 w-full items-center justify-center px-2 py-2 bg-transparent border-0 text-inherit cursor-pointer"
        >
          <Logo height={34} collapsed={isCollapsed} />
        </button>
      }
      footer={
        <div className="flex flex-col gap-1 p-2">
          <SideNavItem label="Xuất dữ liệu" icon={<Icon icon={Download} />} onClick={() => {}} />
          <SideNavItem
            label="Cài đặt"
            icon={<Icon icon={Settings} />}
            isSelected={activeId === 'settings'}
            onClick={() => navigateTo('settings')}
          />
        </div>
      }
    >
      {MENU.map((item) => (
        <SideNavItem
          key={item.id}
          label={item.label}
          icon={<Icon icon={item.icon} />}
          isSelected={activeId === item.id}
          onClick={() => navigateTo(item.id)}
        />
      ))}
    </SideNav>
  );

  return (
    <AppShell variant="section" sideNav={sideNav} contentPadding={0}>
      <div className="flex min-h-full flex-col">
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between border-b border-(--color-border) bg-(--color-background-surface) px-4">
          <div className="flex items-center gap-2">
            <Button
              label={isCollapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
              tooltip={isCollapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
              size="sm"
              variant="ghost"
              isIconOnly
              icon={<Icon icon={isCollapsed ? PanelLeftOpen : PanelLeftClose} />}
              onClick={() => setIsCollapsed((c) => !c)}
            />
          </div>

          <div className="flex items-center gap-2">
            <UserChip
              name={user?.ho_ten || user?.ten_dang_nhap || ''}
              src={user?.anh_dai_dien || undefined}
            />
            {isAdmin && <Badge variant="info" label="admin" />}
            <Button
              label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              tooltip={isDark ? 'Giao diện sáng' : 'Giao diện tối'}
              size="sm"
              isIconOnly
              icon={<Icon icon={isDark ? Sun : Moon} />}
              onClick={() => setMode(isDark ? 'light' : 'dark')}
            />
            <Button
              label="Đăng xuất"
              tooltip="Đăng xuất"
              size="sm"
              isIconOnly
              icon={<Icon icon={LogOut} />}
              onClick={logout}
            />
          </div>
        </header>

        <div className="flex-1 p-4 md:p-6">
          {activeId === 'settings' ? (
            <SettingsPage />
          ) : activeId === 'storage' ? (
            <Storage />
          ) : (
            <div className="flex flex-col gap-4">
              <Heading level={2}>{activeItem.label}</Heading>
              <Card padding={4}>
                <div className="flex flex-col gap-2">
                  <Text weight="semibold">Khung giao diện UI</Text>
                  <Text color="secondary">
                    Phần khung cho mục {activeItem.label}. Bạn có thể chọn mục Lưu trữ để quản lý
                    tệp hoặc Cài đặt ở cuối thanh bên để quản lý tài khoản.
                  </Text>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
