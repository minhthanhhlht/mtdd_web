import { ExternalLink } from 'lucide-react';
import { isHttpUrl } from '../constants';

export default function PwireLink({ url }: { url?: string | null }) {
  if (!url || !isHttpUrl(url)) return <span className="text-fg-muted">—</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-primary hover:underline text-sm font-medium max-w-[200px] truncate"
      title={url}
    >
      <span className="truncate">{url.replace(/^https?:\/\//i, '')}</span>
      <ExternalLink className="size-3.5 shrink-0" />
    </a>
  );
}
