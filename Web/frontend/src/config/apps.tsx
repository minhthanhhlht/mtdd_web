import type { ComponentType } from 'react';
import {
  Activity,
  Archive,
  Blocks,
  Bot,
  Box,
  ChartColumn,
  CircleCheck,
  Clock,
  Cpu,
  Database,
  FolderKanban,
  Gauge,
  HardDrive,
  Home,
  LayoutDashboard,
  Layers,
  ListTodo,
  Network,
  Plus,
  Radio,
  Router,
  Server,
  Settings,
  Tag,
  Trash2,
  Users,
  Wifi,
} from 'lucide-react';

export type AppId = 'home' | 'task' | 'wifi';

export interface AppNavConfig {
  id: string;
  label: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
  adminOnly?: boolean;
  badgeKey?: 'eod';
}

export interface AppModuleConfig {
  id: AppId;
  name: string;
  description: string;
  basePath: string;
  defaultPath: string;
  icon: ComponentType<{ className?: string }>;
  navItems: AppNavConfig[];
}

export const APPS: AppModuleConfig[] = [
  {
    id: 'home',
    name: 'MTDD Workspace',
    description: 'Cổng trung tâm & lưu trữ',
    basePath: '/',
    defaultPath: '/storage',
    icon: LayoutDashboard,
    navItems: [
      { id: 'overview', label: 'Tổng quan', path: '/overview', icon: LayoutDashboard },
      { id: 'task-entry', label: 'Quản lý Task', path: '/task', icon: FolderKanban },
      { id: 'wifi-entry', label: 'Hạ tầng & WiFi', path: '/wifi', icon: Wifi },
      { id: 'storage', label: 'Lưu trữ', path: '/storage', icon: HardDrive },
      { id: 'ip-manager', label: 'Quản lý IP', path: '/ip-manager', icon: Network },
      { id: 'ai', label: 'Trợ lý AI', path: '/ai', icon: Bot },
      { id: 'components', label: 'Component UI', path: '/components', icon: Blocks },
    ],
  },
  {
    id: 'task',
    name: 'Quản lý Task',
    description: 'Công việc, checklist & chấm công',
    basePath: '/task',
    defaultPath: '/task',
    icon: FolderKanban,
    navItems: [
      { id: 'task-list', label: 'Đang xử lý', path: '/task', icon: ListTodo },
      { id: 'task-new', label: 'Thêm task', path: '/task/new', icon: Plus },
      { id: 'task-eod', label: 'Cập nhật tiến độ', path: '/task/eod', icon: ChartColumn, badgeKey: 'eod' },
      { id: 'task-checklist', label: 'Checklist', path: '/task/checklist', icon: CircleCheck },
      { id: 'task-archive', label: 'Đã hoàn thành', path: '/task/archive', icon: Archive },
      { id: 'task-attendance', label: 'Chấm công', path: '/task/attendance', icon: Clock },
      { id: 'task-statuses', label: 'Quản lý trạng thái', path: '/task/statuses', icon: Tag, adminOnly: true },
      { id: 'task-data', label: 'Quản lý data', path: '/task/data', icon: Database, adminOnly: true },
      { id: 'task-deleted', label: 'Task đã xóa', path: '/task/deleted', icon: Trash2, adminOnly: true },
      { id: 'task-settings', label: 'Sao lưu & Mẫu', path: '/task/settings', icon: Settings },
      { id: 'task-accounts', label: 'Tài khoản Task', path: '/task/accounts', icon: Users },
    ],
  },
  {
    id: 'wifi',
    name: 'Hạ tầng & WiFi',
    description: 'MikroTik, Proxmox VE, HASS & IPAM',
    basePath: '/wifi',
    defaultPath: '/wifi/performance',
    icon: Wifi,
    navItems: [
      { id: 'wifi-perf', label: 'Hiệu năng tổng hợp', path: '/wifi/performance', icon: Activity },
      { id: 'wifi-dash', label: 'Tổng quan Hotspot', path: '/wifi', icon: Gauge },
      { id: 'wifi-users', label: 'Người dùng WiFi', path: '/wifi/users', icon: Users },
      { id: 'wifi-profiles', label: 'Gói cước (Profile)', path: '/wifi/profiles', icon: Layers },
      { id: 'wifi-sessions', label: 'Phiên & Thiết bị', path: '/wifi/sessions', icon: Radio },
      { id: 'wifi-static', label: 'DHCP Static IP', path: '/wifi/static-ip', icon: Router },
      { id: 'wifi-ipam', label: 'Quy hoạch IP (IPAM)', path: '/wifi/ip-plan', icon: Network },
      { id: 'wifi-proxmox', label: 'Proxmox VE', path: '/wifi/proxmox', icon: Server },
      { id: 'wifi-vms', label: 'Máy ảo (VM)', path: '/wifi/proxmox/vms', icon: Cpu },
      { id: 'wifi-lxcs', label: 'Container (LXC)', path: '/wifi/proxmox/lxcs', icon: Box },
      { id: 'wifi-hass', label: 'Home Assistant', path: '/wifi/hass', icon: Home },
      { id: 'wifi-smarthome', label: 'Smart Home', path: '/wifi/hass/smart-home', icon: Home },
      { id: 'wifi-settings', label: 'Cấu hình Router & Backup', path: '/wifi/settings', icon: Settings },
    ],
  },
];

export interface ResolvedRoute {
  appId: AppId;
  path: string;
}

export function resolveRoute(pathname: string): ResolvedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/task' || clean.startsWith('/task/')) {
    return { appId: 'task', path: clean };
  }
  if (clean === '/wifi' || clean.startsWith('/wifi/')) {
    return { appId: 'wifi', path: clean };
  }
  if (clean === '/settings' || clean.startsWith('/settings/')) {
    return { appId: 'home', path: clean };
  }
  const homeMatch = APPS[0].navItems.find(
    (item) => item.path === clean && item.id !== 'task-entry' && item.id !== 'wifi-entry',
  );
  if (homeMatch) {
    return { appId: 'home', path: clean };
  }
  return { appId: 'home', path: '/storage' };
}
