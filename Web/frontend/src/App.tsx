import { useEffect, useState } from 'react';
import {
  Download,
  FolderKanban,
  HardDrive,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Wifi,
} from 'lucide-react';
import { EXPORT_URL, updateUserSettings } from './api';
import AppSwitcher from './components/AppSwitcher';
import { useAuth } from './components/AuthContext';
import Logo from './components/Logo';
import UserChip from './components/UserChip';
import {
  AppShell,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Drawer,
  PageHeader,
  ThemeToggle,
  type NavItem,
} from './components/ui';
import { APPS, resolveRoute, type AppId } from './config/apps';
import ComponentUI from './pages/ComponentUI';
import IpManagerPage from './pages/IpManagerPage';
import SettingsPage from './pages/Settings';
import Storage from './pages/Storage';
import AttendancePage from './pages/task/AttendancePage';
import ChecklistPage from './pages/task/ChecklistPage';
import DataManagerPage from './pages/task/DataManagerPage';
import DeletedTasksPage from './pages/task/DeletedTasksPage';
import EndOfDayPage from './pages/task/EndOfDayPage';
import StatusManagerPage from './pages/task/StatusManagerPage';
import TaskDetailPage from './pages/task/TaskDetailPage';
import TaskListPage from './pages/task/TaskListPage';
import TaskNewPage from './pages/task/TaskNewPage';
import TaskSettingsPage from './pages/task/TaskSettingsPage';
import WifiDashboardPage from './pages/wifi/WifiDashboardPage';
import WifiHassPage from './pages/wifi/WifiHassPage';
import WifiIpamPage from './pages/wifi/WifiIpamPage';
import WifiProfilesPage from './pages/wifi/WifiProfilesPage';
import WifiProxmoxGuestsPage from './pages/wifi/WifiProxmoxGuestsPage';
import WifiProxmoxPage from './pages/wifi/WifiProxmoxPage';
import WifiSessionsPage from './pages/wifi/WifiSessionsPage';
import WifiSettingsPage from './pages/wifi/WifiSettingsPage';
import WifiSmartHomePage from './pages/wifi/WifiSmartHomePage';
import WifiStaticIpPage from './pages/wifi/WifiStaticIpPage';
import WifiSystemPerformancePage from './pages/wifi/WifiSystemPerformancePage';
import WifiUsersPage from './pages/wifi/WifiUsersPage';
import { StatusProvider } from './task/components/StatusContext';
import useReportSummary from './task/useReportSummary';

export default function App() {
  const { user, logout } = useAuth();
  const [route, setRoute] = useState(() => resolveRoute(window.location.pathname));
  const [collapsed, setCollapsed] = useState(() => Boolean(user?.settings?.sidebarCollapsed));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (user?.settings?.sidebarCollapsed !== undefined) {
      setCollapsed(Boolean(user.settings.sidebarCollapsed));
    }
  }, [user?.settings?.sidebarCollapsed]);

  const navigateToPath = (nextPath: string) => {
    const resolved = resolveRoute(nextPath);
    setRoute(resolved);
    setMobileMenuOpen(false);
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
  };

  const handleSelectApp = (appId: AppId) => {
    const target = APPS.find((a) => a.id === appId);
    if (target) navigateToPath(target.defaultPath);
  };

  useEffect(() => {
    const onPopState = () => setRoute(resolveRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const isAdmin = user?.vai_tro === 'admin';
  const report = useReportSummary(route.path);
  const currentApp = APPS.find((a) => a.id === route.appId) ?? APPS[0];

  const visibleNavConfigs = currentApp.navItems.filter((item) => !item.adminOnly || isAdmin);

  const isNavItemActive = (itemPath: string) => {
    if (itemPath === '/task') {
      return route.path === '/task' || /^\/task\/\d+$/.test(route.path);
    }
    if (itemPath === '/settings') {
      return route.path.startsWith('/settings');
    }
    return route.path === itemPath;
  };

  const navItems: NavItem[] = visibleNavConfigs.map((item) => {
    const IconComp = item.icon;
    return {
      id: item.id,
      label: item.label,
      icon: <IconComp className="size-4" />,
      active: isNavItemActive(item.path),
      badge: item.badgeKey === 'eod' && report.total > 0 ? report.total : undefined,
      onClick: () => navigateToPath(item.path),
    };
  });

  const mobileTabItems: NavItem[] = [
    ...navItems.slice(0, 4),
    {
      id: 'mobile-more',
      label: 'Thêm',
      icon: <Menu className="size-4" />,
      active: mobileMenuOpen || !navItems.slice(0, 4).some((item) => item.active),
      onClick: () => setMobileMenuOpen(true),
    },
  ];

  const activeNavLabel =
    route.path.startsWith('/settings')
      ? 'Cài đặt'
      : /^\/task\/\d+$/.test(route.path)
        ? 'Chi tiết Task'
        : visibleNavConfigs.find((item) => isNavItemActive(item.path))?.label ?? currentApp.name;

  const renderTaskContent = () => {
    const taskIdMatch = /^\/task\/(\d+)$/.exec(route.path);
    if (taskIdMatch) {
      return <TaskDetailPage taskId={Number(taskIdMatch[1])} onNavigate={navigateToPath} />;
    }
    switch (route.path) {
      case '/task':
        return <TaskListPage onNavigate={navigateToPath} />;
      case '/task/new':
        return <TaskNewPage onNavigate={navigateToPath} />;
      case '/task/eod':
        return <EndOfDayPage onNavigate={navigateToPath} />;
      case '/task/checklist':
        return <ChecklistPage onNavigate={navigateToPath} />;
      case '/task/archive':
        return <TaskListPage archived onNavigate={navigateToPath} />;
      case '/task/attendance':
        return <AttendancePage />;
      case '/task/statuses':
        return isAdmin ? <StatusManagerPage /> : <TaskListPage onNavigate={navigateToPath} />;
      case '/task/data':
        return isAdmin ? <DataManagerPage /> : <TaskListPage onNavigate={navigateToPath} />;
      case '/task/deleted':
        return isAdmin ? <DeletedTasksPage onNavigate={navigateToPath} /> : <TaskListPage onNavigate={navigateToPath} />;
      case '/task/settings':
        return <TaskSettingsPage />;
      default:
        return <TaskListPage onNavigate={navigateToPath} />;
    }
  };

  const renderWifiContent = () => {
    switch (route.path) {
      case '/wifi/performance':
        return <WifiSystemPerformancePage />;
      case '/wifi':
        return <WifiDashboardPage onNavigate={navigateToPath} />;
      case '/wifi/users':
        return <WifiUsersPage />;
      case '/wifi/profiles':
        return <WifiProfilesPage />;
      case '/wifi/sessions':
        return <WifiSessionsPage />;
      case '/wifi/static-ip':
        return <WifiStaticIpPage />;
      case '/wifi/ip-plan':
        return <WifiIpamPage />;
      case '/wifi/proxmox':
        return <WifiProxmoxPage onNavigate={navigateToPath} />;
      case '/wifi/proxmox/vms':
        return <WifiProxmoxGuestsPage kind="vm" />;
      case '/wifi/proxmox/lxcs':
        return <WifiProxmoxGuestsPage kind="lxc" />;
      case '/wifi/hass':
        return <WifiHassPage onNavigate={navigateToPath} />;
      case '/wifi/hass/smart-home':
        return <WifiSmartHomePage />;
      case '/wifi/settings':
        return <WifiSettingsPage />;
      default:
        return <WifiSystemPerformancePage />;
    }
  };

  const renderMainContent = () => {
    if (route.appId === 'task') {
      return <StatusProvider>{renderTaskContent()}</StatusProvider>;
    }
    if (route.appId === 'wifi') {
      return renderWifiContent();
    }
    if (route.path.startsWith('/settings')) {
      return <SettingsPage />;
    }
    if (route.path === '/storage') {
      return <Storage />;
    }
    if (route.path === '/ip-manager') {
      return <IpManagerPage />;
    }
    if (route.path === '/components') {
      return <ComponentUI />;
    }
    if (route.path === '/overview') {
      return (
        <div className="flex flex-col gap-5">
          <PageHeader
            title="Tổng quan MTDD Workspace"
            description="Chọn nhanh phân hệ làm việc trong cùng một nền tảng thống nhất."
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="hover:border-primary/50 transition-colors">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FolderKanban className="size-5 text-primary" />
                  Quản lý Task
                </CardTitle>
                <CardDescription>
                  Theo dõi tiến độ, checklist, vấn đề QnA/Process, báo cáo cuối ngày và chấm công.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button type="button" onClick={() => navigateToPath('/task')}>
                  Mở Quản lý Task
                </Button>
              </CardContent>
            </Card>

            <Card className="hover:border-primary/50 transition-colors">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wifi className="size-5 text-primary" />
                  Hạ tầng & WiFi
                </CardTitle>
                <CardDescription>
                  MikroTik Hotspot, DHCP Static IP, IPAM, Proxmox VE và Home Assistant.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button type="button" variant="secondary" onClick={() => navigateToPath('/wifi/performance')}>
                  Mở Hạ tầng & WiFi
                </Button>
              </CardContent>
            </Card>

            <Card className="hover:border-primary/50 transition-colors">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HardDrive className="size-5 text-primary" />
                  Lưu trữ NAS
                </CardTitle>
                <CardDescription>
                  Quản lý tệp tin và thư mục Google Drive tập trung theo phân quyền tài khoản.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button type="button" variant="secondary" onClick={() => navigateToPath('/storage')}>
                  Mở Lưu trữ
                </Button>
              </CardContent>
            </Card>

            <Card className="hover:border-primary/50 transition-colors">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="size-5 text-primary" />
                  Cài đặt & Tài khoản
                </CardTitle>
                <CardDescription>
                  Cập nhật hồ sơ cá nhân, quản lý người dùng, hạn mức dung lượng và giao diện.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button type="button" variant="secondary" onClick={() => navigateToPath('/settings/accounts')}>
                  Mở Cài đặt
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          title={activeNavLabel}
          description="Không gian làm việc MTDD xây dựng trên MTDD Design System."
        />
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-fg-muted">
              Phân hệ <strong className="text-fg">{activeNavLabel}</strong> đang sẵn sàng để phát triển tiếp.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <AppShell
      collapsed={collapsed}
      wide={route.appId === 'task'}
      brand={
        <button
          type="button"
          onClick={() => navigateToPath('/overview')}
          aria-label="Về trang chủ"
          className="flex w-full items-center justify-center cursor-pointer"
        >
          <Logo height={30} collapsed={collapsed} />
        </button>
      }
      sidebarHeader={
        <AppSwitcher activeAppId={route.appId} collapsed={collapsed} onSelectApp={handleSelectApp} />
      }
      navItems={navItems}
      mobileTabItems={mobileTabItems}
      sidebarFooter={
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => window.location.assign(EXPORT_URL)}
            title={collapsed ? 'Xuất dữ liệu CSV' : undefined}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium text-fg-muted hover:bg-surface-2 hover:text-fg transition-colors cursor-pointer overflow-hidden whitespace-nowrap"
          >
            <Download className="size-4 shrink-0" />
            <span className={`truncate transition-opacity duration-150 ${collapsed ? 'opacity-0 w-0' : 'opacity-100'}`}>
              Xuất dữ liệu
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigateToPath('/settings/accounts')}
            title={collapsed ? 'Cài đặt' : undefined}
            aria-current={route.path.startsWith('/settings') ? 'page' : undefined}
            className={`flex w-full items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer overflow-hidden whitespace-nowrap ${
              route.path.startsWith('/settings')
                ? 'bg-primary/[0.08] text-primary'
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
            onClick={() =>
              setCollapsed((c) => {
                const next = !c;
                updateUserSettings({ sidebarCollapsed: next }).catch(() => {});
                return next;
              })
            }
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
          {activeNavLabel}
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
      {renderMainContent()}

      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={currentApp.name}
        description="Chọn nhanh phân hệ hoặc trang làm việc"
      >
        <div className="flex flex-col gap-5 pb-4">
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
              Phân hệ
            </div>
            <div className="grid grid-cols-3 gap-2">
              {APPS.map((appItem) => {
                const AppIcon = appItem.icon;
                const active = appItem.id === route.appId;
                return (
                  <button
                    key={appItem.id}
                    type="button"
                    onClick={() => handleSelectApp(appItem.id)}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-primary/40 bg-primary/[0.08] text-primary'
                        : 'border-border bg-surface-2/60 text-fg-muted hover:text-fg'
                    }`}
                  >
                    <AppIcon className="size-4 shrink-0" />
                    <span className="line-clamp-1">{appItem.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
              Trang trong {currentApp.name}
            </div>
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    item.active
                      ? 'bg-primary/[0.08] text-primary'
                      : 'text-fg hover:bg-surface-2'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="size-4 shrink-0 flex items-center justify-center">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <Badge tone="danger">{item.badge}</Badge>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-border pt-3 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                window.location.assign(EXPORT_URL);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-fg-muted hover:bg-surface-2 hover:text-fg transition-colors cursor-pointer"
            >
              <Download className="size-4 shrink-0" />
              <span>Xuất dữ liệu</span>
            </button>
            <button
              type="button"
              onClick={() => navigateToPath('/settings/accounts')}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                route.path.startsWith('/settings')
                  ? 'bg-primary/[0.08] text-primary'
                  : 'text-fg-muted hover:bg-surface-2 hover:text-fg'
              }`}
            >
              <Settings className="size-4 shrink-0" />
              <span>Cài đặt</span>
            </button>
          </div>
        </div>
      </Drawer>
    </AppShell>
  );
}
