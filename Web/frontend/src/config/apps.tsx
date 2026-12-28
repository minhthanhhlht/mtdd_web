import type { ComponentType } from 'react';
import {
  Archive,
  Blocks,
  Bot,
  ChartColumn,
  CircleCheck,
  Clock,
  Database,
  FolderKanban,
  HardDrive,
  LayoutDashboard,
  ListTodo,
  Plus,
  Settings,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';

export type AppId = 'home' | 'task';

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
      { id: 'storage', label: 'Lưu trữ', path: '/storage', icon: HardDrive },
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
  if (clean === '/settings' || clean.startsWith('/settings/')) {
    return { appId: 'home', path: clean };
  }
  const homeMatch = APPS[0].navItems.find((item) => item.path === clean && item.id !== 'task-entry');
  if (homeMatch) {
    return { appId: 'home', path: clean };
  }
  return { appId: 'home', path: '/storage' };
}
