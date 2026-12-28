import * as React from "react";
import { cn } from "./cn";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface AvatarProps {
  src?: string | null;
  name: string;
  size?: AvatarSize;
  status?: "online" | "busy" | "away" | "offline";
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: "size-6 text-[10px]",
  sm: "size-7 text-xs",
  md: "size-9 text-xs",
  lg: "size-11 text-sm",
  xl: "size-14 text-base",
};

const STATUS_DOT: Record<NonNullable<AvatarProps["status"]>, string> = {
  online: "bg-success",
  busy: "bg-danger",
  away: "bg-warning",
  offline: "bg-fg-subtle",
};

const TONE_VARS = [
  { bg: "var(--tag-violet-bg)", fg: "var(--tag-violet-fg)" },
  { bg: "var(--tag-sky-bg)", fg: "var(--tag-sky-fg)" },
  { bg: "var(--tag-emerald-bg)", fg: "var(--tag-emerald-fg)" },
  { bg: "var(--tag-amber-bg)", fg: "var(--tag-amber-fg)" },
  { bg: "var(--tag-orange-bg)", fg: "var(--tag-orange-fg)" },
  { bg: "var(--tag-rose-bg)", fg: "var(--tag-rose-fg)" },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function hashTone(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return TONE_VARS[Math.abs(h) % TONE_VARS.length];
}

export function Avatar({
  src,
  name,
  size = "md",
  status,
  className,
}: AvatarProps) {
  const [imgErr, setImgErr] = React.useState(false);
  const tone = hashTone(name);

  return (
    <span
      title={name}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none ring-1 ring-border",
        SIZE_CLASSES[size],
        className
      )}
      style={!src || imgErr ? { backgroundColor: tone.bg, color: tone.fg } : undefined}
    >
      {src && !imgErr ? (
        <img
          src={src}
          alt={name}
          onError={() => setImgErr(true)}
          className="size-full rounded-full object-cover"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}

      {status && (
        <span
          aria-label={status}
          className={cn(
            "absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-surface",
            STATUS_DOT[status]
          )}
        />
      )}
    </span>
  );
}

export function AvatarGroup({
  items,
  max = 4,
  size = "sm",
  className,
}: {
  items: Array<{ name: string; src?: string | null }>;
  max?: number;
  size?: AvatarSize;
  className?: string;
}) {
  const visible = items.slice(0, max);
  const extra = items.length - visible.length;

  return (
    <div className={cn("flex items-center -space-x-2", className)}>
      {visible.map((item, i) => (
        <Avatar
          key={`${item.name}-${i}`}
          name={item.name}
          src={item.src}
          size={size}
          className="ring-2 ring-surface"
        />
      ))}
      {extra > 0 && (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-full bg-surface-2 font-semibold text-fg-muted ring-2 ring-surface tabular-nums",
            SIZE_CLASSES[size]
          )}
        >
          +{extra}
        </span>
      )}
    </div>
  );
}
