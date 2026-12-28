import { useEffect, useState } from 'react';
import {
  Blocks,
  Bot,
  Download,
  FolderKanban,
  HardDrive,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from 'lucide-react';
import { useAuth } from './components/AuthContext';
import Logo from './components/Logo';
import UserChip from './components/UserChip';
import {
  AppShell,
  Badge,
  Button,
  Card,
  CardContent,
  PageHeader,
  ThemeToggle,
  type NavItem,
} from './components/ui';
import ComponentUI from './pages/ComponentUI';
import SettingsPage from './pages/Settings';
import Storage from './pages/Storage';

const MENU = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'projects', label: 'Dự án', icon: FolderKanban },
  { id: 'storage', label: 'Lưu trữ', icon: HardDrive },
  { id: 'ai', label: 'Trợ lý AI', icon: Bot },
  { id: 'components', label: 'Component UI', icon: Blocks },
] as const;

const VALID_PAGES = ['overview', 'projects', 'storage', 'ai', 'components', 'settings'] as const;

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
  const [collapsed, setCollapsed] = useState(false);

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

  const isAdmin = user?.vai_tro === 'admin';
  const activeItem = MENU.find((m) => m.id === activeId);

  const navItems: NavItem[] = MENU.map((item) => {
    const IconComp = item.icon;
    return {
      id: item.id,
      label: item.label,
      icon: <IconComp className="size-4" />,
      active: activeId === item.id,
      onClick: () => navigateTo(item.id),
    };
  });

  const mobileTabItems: NavItem[] = [
    ...navItems,
    {
      id: 'settings',
      label: 'Cài đặt',
      icon: <Settings className="size-4" />,
      active: activeId === 'settings',
      onClick: () => navigateTo('settings'),
    },
  ];

  return (
    <AppShell
      collapsed={collapsed}
      brand={
        <button
          type="button"
          onClick={() => navigateTo('overview')}
          aria-label="Về trang chủ"
          className="flex w-full items-center justify-center cursor-pointer"
        >
          <Logo height={30} collapsed={collapsed} />
        </button>
      }
      navItems={navItems}
      mobileTabItems={mobileTabItems}
      sidebarFooter={
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {}}
            title={collapsed ? 'Xuất dữ liệu' : undefined}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium text-fg-muted hover:bg-surface-2 hover:text-fg transition-colors cursor-pointer overflow-hidden whitespace-nowrap"
          >
            <Download className="size-4 shrink-0" />
            <span className={`truncate transition-opacity duration-150 ${collapsed ? 'opacity-0 w-0' : 'opacity-100'}`}>
              Xuất dữ liệu
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo('settings')}
            title={collapsed ? 'Cài đặt' : undefined}
            aria-current={activeId === 'settings' ? 'page' : undefined}
            className={`flex w-full items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer overflow-hidden whitespace-nowrap ${
              activeId === 'settings'
                ? 'bg-[var(--info-soft)] text-[var(--info-fg)]'
                : 'text-fg-muted hover:bg-surface-2 hover:text-fg'
            }`}
          >
            <Settings className="size-4 shrink-0" />
            <span className={`truncate transition-opacity duration-150 ${collapsed ? 'opacity-0 w-0' : 'opacity-100'}`}>
              Cài đặt
            </span>
          </button>
          <button
            type="button"
            aria-label={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
            title={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex w-full items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium text-fg-muted hover:bg-surface-2 hover:text-fg transition-colors cursor-pointer overflow-hidden whitespace-nowrap"
          >
            {collapsed ? <PanelLeftOpen className="size-4 shrink-0" /> : <PanelLeftClose className="size-4 shrink-0" />}
            <span className={`truncate transition-opacity duration-150 ${collapsed ? 'opacity-0 w-0' : 'opacity-100'}`}>
              Thu gọn
            </span>
          </button>
        </div>
      }
      topbarLeft={
        <span className="text-sm font-semibold text-fg">
          {activeId === 'settings' ? 'Cài đặt' : activeItem?.label ?? 'MTDD'}
        </span>
      }
      topbarRight={
        <div className="flex items-center gap-2">
          <UserChip
            name={user?.ho_ten || user?.ten_dang_nhap || ''}
            src={user?.anh_dai_dien || undefined}
          />
          {isAdmin && <Badge tone="primary">admin</Badge>}
          <ThemeToggle />
          <Button
            size="icon"
            variant="ghost"
            aria-label="Đăng xuất"
            title="Đăng xuất"
            onClick={logout}
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      }
    >
      {activeId === 'settings' ? (
        <SettingsPage />
      ) : activeId === 'storage' ? (
        <Storage />
      ) : activeId === 'components' ? (
        <ComponentUI />
      ) : (
        <div className="flex flex-col gap-5">
          <PageHeader
            title={activeItem?.label ?? 'Tổng quan'}
            description="Không gian làm việc MTDD xây dựng trên MTDD Design System."
          />
          <Card>
            <CardContent className="pt-4">
              <p className="text-sm text-fg-muted">
                Phần khung cho mục <strong className="text-fg">{activeItem?.label}</strong>. Bạn có
                thể chọn <strong className="text-fg">Lưu trữ</strong> để quản lý tệp Google Drive NAS
                hoặc <strong className="text-fg">Cài đặt</strong> ở cuối sidebar để quản lý tài khoản.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
