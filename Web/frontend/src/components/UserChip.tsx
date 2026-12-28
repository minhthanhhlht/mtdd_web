import { Avatar } from './ui';

export default function UserChip({
  name,
  src,
  showName = true,
  className = '',
}: {
  name: string;
  src?: string;
  showName?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-2 ${className}`}>
      <Avatar name={String(name ?? '')} src={src || undefined} size="xs" />
      {showName && <span className="truncate text-sm font-medium text-fg">{name}</span>}
    </span>
  );
}
