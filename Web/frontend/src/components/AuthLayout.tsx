import type { ReactNode } from 'react';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { Layers, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react';
import whiteLogo from '../assets/logo/wordmark/mtdd-wordmark-mono-white.svg';
import Logo from './Logo';

const FEATURES = [
  { icon: Layers, text: 'Giao diện đồng bộ chuẩn Astryx Design System' },
  { icon: Sparkles, text: 'Sẵn sàng tích hợp các module AI & Web' },
  { icon: ShieldCheck, text: 'Phân quyền rõ ràng cho quản trị viên và thành viên' },
];

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  children: ReactNode;
}

export default function AuthLayout({ title, subtitle, icon, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen bg-(--color-background-body) lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-(--color-accent) text-(--color-on-accent) lg:flex lg:flex-col lg:p-12">
        <span
          aria-hidden
          className="absolute -right-32 -top-32 size-96 rounded-full bg-[color-mix(in_srgb,var(--color-on-accent)_10%,transparent)]"
        />
        <span
          aria-hidden
          className="absolute -bottom-40 -left-24 size-[28rem] rounded-full bg-[color-mix(in_srgb,var(--color-on-accent)_8%,transparent)]"
        />
        <img src={whiteLogo} alt="MTDD" className="relative -ml-6 h-24 w-auto self-start" />
        <div className="relative my-auto flex flex-col gap-6">
          <h2 className="text-4xl font-semibold leading-tight text-(--color-on-accent)">
            Không gian làm việc MTDD
          </h2>
          <ul className="flex flex-col gap-4">
            {FEATURES.map(({ icon: FeatureIcon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--color-on-accent)_16%,transparent)]">
                  <Icon icon={FeatureIcon} />
                </span>
                <span className="text-base text-(--color-on-accent)">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main className="flex items-center justify-center bg-(--color-background-surface) p-6">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <div className="lg:hidden">
            <Logo height={44} />
          </div>
          <div className="flex flex-col gap-2">
            {icon && (
              <span className="flex size-12 items-center justify-center rounded-[14px] bg-[color-mix(in_srgb,var(--color-accent)_12%,transparent)] text-(--color-accent)">
                <Icon icon={icon} size="lg" />
              </span>
            )}
            <Heading level={1}>{title}</Heading>
            {subtitle && <Text color="secondary">{subtitle}</Text>}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
