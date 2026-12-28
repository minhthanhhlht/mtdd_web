import { Check, ChevronsUpDown } from 'lucide-react';
import { APPS, type AppId } from '../config/apps';
import { Dropdown, cn, type DropdownItem } from './ui';

export interface AppSwitcherProps {
  activeAppId: AppId;
  collapsed?: boolean;
  onSelectApp: (appId: AppId) => void;
}

export default function AppSwitcher({ activeAppId, collapsed = false, onSelectApp }: AppSwitcherProps) {
  const current = APPS.find((app) => app.id === activeAppId) ?? APPS[0];
  const CurrentIcon = current.icon;

  const items: DropdownItem[] = APPS.map((app) => {
    const IconComp = app.icon;
    const isActive = app.id === activeAppId;
    return {
      id: app.id,
      icon: <IconComp className="size-4" />,
      label: (
        <span className="flex items-center justify-between gap-2 w-full">
          <span className="min-w-0">
            <span className="block truncate font-medium text-fg">{app.name}</span>
            <span className="block truncate text-[11px] text-fg-muted">{app.description}</span>
          </span>
          {isActive && <Check className="size-4 text-primary shrink-0" />}
        </span>
      ),
      onSelect: () => onSelectApp(app.id),
    };
  });

  return (
    <Dropdown
      align="left"
      className="w-60"
      items={items}
      trigger={({ ref, onClick, ...aria }) => (
        <button
          ref={ref}
          type="button"
          onClick={onClick}
          {...aria}
          title={collapsed ? `Phân hệ: ${current.name}` : undefined}
          className={cn(
            'flex w-full items-center justify-between rounded-lg border border-border bg-surface-2/70 hover:bg-surface-2 px-4 py-2 text-left transition-colors cursor-pointer overflow-hidden whitespace-nowrap'
          )}
        >
          <span className="flex items-center gap-3 min-w-0">
            <CurrentIcon className="size-4 shrink-0 text-primary" />
            <span
              className={cn(
                'truncate text-sm font-semibold text-fg transition-opacity duration-150',
                collapsed ? 'opacity-0 w-0' : 'opacity-100'
              )}
            >
              {current.name}
            </span>
          </span>
          <ChevronsUpDown
            className={cn(
              'size-3.5 shrink-0 text-fg-muted transition-opacity duration-150',
              collapsed ? 'opacity-0 w-0' : 'opacity-100'
            )}
          />
        </button>
      )}
    />
  );
}
