import lightLogo from '../assets/logo/wordmark/mtdd-wordmark-blue-light.svg';
import darkLogo from '../assets/logo/wordmark/mtdd-wordmark-blue-dark.svg';
import iconMBlue from '../assets/logo/icon/mtdd-icon-M-blue.svg';
import iconMDark from '../assets/logo/icon/mtdd-icon-M-dark.svg';
import { useTheme } from './ui';

export default function Logo({
  height = 30,
  collapsed = false,
}: {
  height?: number;
  collapsed?: boolean;
}) {
  const { mode } = useTheme();
  const isDark =
    mode === 'dark' ||
    (mode === 'system' &&
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark'));

  if (collapsed) {
    return (
      <img
        src={isDark ? iconMDark : iconMBlue}
        alt="MTDD"
        style={{ height: 28, width: 28, objectFit: 'contain' }}
      />
    );
  }

  return <img src={isDark ? darkLogo : lightLogo} alt="MTDD" style={{ height, width: 'auto' }} />;
}
