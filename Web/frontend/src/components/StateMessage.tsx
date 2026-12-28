import { Alert, Button, SkeletonCard } from './ui';

export function Loading({ fullPage = false }: { fullPage?: boolean }) {
  if (fullPage) {
    return (
      <div className="flex min-h-[calc(100dvh-2rem)] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-fg-muted">
          <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span>Đang tải...</span>
        </div>
      </div>
    );
  }
  return <SkeletonCard />;
}

export function ErrorBox({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  if (!message) return null;
  return (
    <Alert
      tone="danger"
      title="Có lỗi xảy ra"
      action={
        onRetry ? (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Thử lại
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  );
}
