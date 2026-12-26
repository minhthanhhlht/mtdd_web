import lightLogo from '../assets/logo/wordmark/mtdd-wordmark-blue-light.svg';
import darkLogo from '../assets/logo/wordmark/mtdd-wordmark-blue-dark.svg';
import iconMBlue from '../assets/logo/icon/mtdd-icon-M-blue.svg';
import iconMDark from '../assets/logo/icon/mtdd-icon-M-dark.svg';
import { useThemeMode } from './ThemeModeContext';

export default function Logo({
  height = 34,
  collapsed = false,
}: {
  height?: number;
  collapsed?: boolean;
}) {
  const { mode } = useThemeMode();
  const isDark =
    mode === 'dark' ||
    (mode === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  if (collapsed) {
    return (
      <img
        src={isDark ? iconMDark : iconMBlue}
        alt="MTDD"
        style={{ height: 30, width: 30, objectFit: 'contain' }}
      />
    );
  }

  return <img src={isDark ? darkLogo : lightLogo} alt="MTDD" style={{ height, width: 'auto' }} />;
}
