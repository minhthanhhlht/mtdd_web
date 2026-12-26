import { Avatar } from '@astryxdesign/core/Avatar';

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
      <Avatar name={String(name ?? '')} src={src || undefined} size="xsm" tooltip={false} />
      {showName && <span className="truncate">{name}</span>}
    </span>
  );
}
