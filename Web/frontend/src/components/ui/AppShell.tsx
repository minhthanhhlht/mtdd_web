import * as React from "react";
import { cn } from "./cn";

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export interface AppShellProps {
  brand: React.ReactNode;
  sidebarHeader?: React.ReactNode;
  navItems: NavItem[];
  mobileTabItems?: NavItem[];
  sidebarFooter?: React.ReactNode;
  topbarLeft?: React.ReactNode;
  topbarRight?: React.ReactNode;
  wide?: boolean;
  collapsed?: boolean;
  children: React.ReactNode;
}

/**
 * Standard SaaS AppShell implementing the design tokens:
 * --sidebar-w (252px), --topbar-h (56px), --tabbar-h (60px), --page-max / --page-max-wide.
 */
export function AppShell({
  brand,
  sidebarHeader,
  navItems,
  mobileTabItems,
  sidebarFooter,
  topbarLeft,
  topbarRight,
  wide = false,
  collapsed = false,
  children,
}: AppShellProps) {
  const bottomTabs = mobileTabItems || navItems.slice(0, 5);

  return (
    <div className="min-h-screen bg-bg text-fg flex">
      {/* Desktop Sticky Sidebar */}
      <aside
        style={{ width: collapsed ? "72px" : "var(--sidebar-w)" }}
        className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:z-30 shrink-0 flex-col border-r border-border bg-surface overflow-hidden transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width]"
      >
        <div
          style={{ height: "var(--topbar-h)" }}
          className="flex items-center px-3 border-b border-border shrink-0 overflow-hidden"
        >
          {brand}
        </div>

        {sidebarHeader && (
          <div className="px-3 pt-3 pb-1 shrink-0 overflow-hidden">{sidebarHeader}</div>
        )}

        <nav aria-label="Điều hướng chính" className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-1">
          {navItems.map((item) => {
            const Comp = item.href ? "a" : "button";
            return (
              <Comp
                key={item.id}
                href={item.href}
                type={item.href ? undefined : "button"}
                onClick={item.onClick}
                title={collapsed ? item.label : undefined}
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer overflow-hidden whitespace-nowrap",
                  item.active
                    ? "bg-[var(--info-soft)] text-[var(--info-fg)]"
                    : "text-fg-muted hover:bg-surface-2 hover:text-fg"
                )}
              >
                <span className="flex items-center gap-3 min-w-0">
                  {item.icon && (
                    <span className="size-4 shrink-0 flex items-center justify-center">
                      {item.icon}
                    </span>
                  )}
                  <span
                    className={cn(
                      "truncate transition-opacity duration-150",
                      collapsed ? "opacity-0 w-0" : "opacity-100"
                    )}
                  >
                    {item.label}
                  </span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={cn(
                      "rounded-full bg-surface-3 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-fg-muted transition-opacity duration-150",
                      collapsed ? "opacity-0 w-0 px-0 overflow-hidden" : "opacity-100"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Comp>
            );
          })}
        </nav>

        {sidebarFooter && (
          <div className="border-t border-border p-3 overflow-hidden">{sidebarFooter}</div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Topbar */}
        <header
          style={{ height: "var(--topbar-h)" }}
          className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-surface/90 backdrop-blur px-4 md:px-6"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">{brand}</div>
            {topbarLeft}
          </div>
          <div className="flex items-center gap-2 shrink-0">{topbarRight}</div>
        </header>

        {/* Page Content */}
        <main
          style={{
            maxWidth: wide ? "var(--page-max-wide)" : "var(--page-max)",
          }}
          className="w-full mx-auto flex-1 px-4 py-5 md:px-6 md:py-6 pb-[calc(var(--tabbar-h)+20px)] lg:pb-8"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tabbar */}
      <nav
        aria-label="Điều hướng di động"
        style={{ height: "var(--tabbar-h)" }}
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-border bg-surface/95 backdrop-blur px-2 lg:hidden"
      >
        {bottomTabs.map((item) => {
          const Comp = item.href ? "a" : "button";
          return (
            <Comp
              key={item.id}
              href={item.href}
              type={item.href ? undefined : "button"}
              onClick={item.onClick}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                item.active ? "text-primary" : "text-fg-muted"
              )}
            >
              {item.icon && (
                <span className="size-5 flex items-center justify-center">
                  {item.icon}
                </span>
              )}
              <span className="truncate max-w-[72px]">{item.label}</span>
            </Comp>
          );
        })}
      </nav>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <h1 className="text-xl md:text-2xl font-bold tracking-tight text-fg">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-fg-muted">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
