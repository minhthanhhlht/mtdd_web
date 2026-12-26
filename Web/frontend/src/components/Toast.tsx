import { useMemo, useRef, type ReactNode } from 'react';
import { Icon } from '@astryxdesign/core/Icon';
import { LayerProvider } from '@astryxdesign/core/Layer';
import { useToast as useAstryxToast } from '@astryxdesign/core/Toast';
import { CircleAlert, CircleCheck, Info, type LucideIcon } from 'lucide-react';

export function ToastProvider({ children }: { children: ReactNode }) {
  return <LayerProvider toast={{ position: 'topEnd' }}>{children}</LayerProvider>;
}

function body(kind: 'success' | 'info' | 'error', icon: LucideIcon, message: string) {
  return (
    <span className="inline-flex items-center gap-2" data-toast-kind={kind}>
      <Icon icon={icon} size="sm" />
      {message}
    </span>
  );
}

export function useToast() {
  const show = useAstryxToast();
  const showRef = useRef(show);
  showRef.current = show;

  return useMemo(
    () => ({
      success: (message: string) =>
        showRef.current({ body: body('success', CircleCheck, message), autoHideDuration: 3500 }),
      info: (message: string) =>
        showRef.current({ body: body('info', Info, message), autoHideDuration: 3500 }),
      error: (message: string) =>
        showRef.current({
          body: body('error', CircleAlert, message),
          type: 'error',
          isAutoHide: true,
          autoHideDuration: 6000,
        }),
    }),
    [],
  );
}
