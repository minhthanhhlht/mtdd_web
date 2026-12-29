import type { ReactNode } from 'react';
import { Layers, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react';
import whiteLogo from '../assets/logo/wordmark/mtdd-wordmark-mono-white.svg';
import Logo from './Logo';
import { ThemeToggle } from './ui';

const FEATURES = [
  { icon: Layers, text: 'Giao diện MTDD Design System đồng bộ & siêu nhẹ' },
  { icon: Sparkles, text: 'Lưu trữ Google Drive NAS & sẵn sàng tích hợp AI' },
  { icon: ShieldCheck, text: 'Phân quyền rõ ràng cho quản trị viên và thành viên' },
];

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  children: ReactNode;
}

export default function AuthLayout({ title, subtitle, icon: HeaderIcon, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen bg-bg text-fg lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside
        style={{ background: 'var(--brand-gradient)' }}
        className="relative hidden overflow-hidden text-white lg:flex lg:flex-col lg:p-12"
      >
        <span
          aria-hidden="true"
          className="absolute -right-32 -top-32 size-96 rounded-full bg-white/10"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-40 -left-24 size-[28rem] rounded-full bg-white/10"
        />
        <img src={whiteLogo} alt="MTDD" className="relative -ml-6 h-24 w-auto self-start" />
        <div className="relative my-auto flex flex-col gap-6">
          <h2 className="text-4xl font-semibold leading-tight text-white">
            Không gian làm việc MTDD
          </h2>
          <ul className="flex flex-col gap-4">
            {FEATURES.map(({ icon: FeatureIcon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <FeatureIcon className="size-4" />
                </span>
                <span className="text-base text-white/95">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main className="relative flex items-center justify-center bg-surface p-6">
        <ThemeToggle className="absolute right-4 top-4 sm:right-6 sm:top-6" />
        <div className="flex w-full max-w-sm flex-col gap-6">
          <div className="lg:hidden">
            <Logo height={38} />
          </div>
          <div className="flex flex-col gap-2">
            {HeaderIcon && (
              <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <HeaderIcon className="size-6" />
              </span>
            )}
            <h1 className="text-2xl font-bold tracking-tight text-fg">{title}</h1>
            {subtitle && <p className="text-sm text-fg-muted">{subtitle}</p>}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
