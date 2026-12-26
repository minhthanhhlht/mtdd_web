import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Spinner } from '@astryxdesign/core/Spinner';

export function Loading({ fullPage = false }: { fullPage?: boolean }) {
  return (
    <div className={`flex items-center justify-center ${fullPage ? 'min-h-[calc(100dvh-2rem)]' : 'py-4'}`}>
      <Spinner size="md" label="Đang tải..." />
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  if (!message) return null;
  return (
    <Banner
      status="error"
      title={message}
      endContent={onRetry ? <Button label="Thử lại" onClick={onRetry} /> : undefined}
    />
  );
}
