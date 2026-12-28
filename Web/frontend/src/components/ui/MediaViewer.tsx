import * as React from "react";
import { Overlay } from "./Overlay";
import { cn } from "./cn";

export interface MediaItem {
  url: string;
  title?: string;
  type?: "image" | "video";
  caption?: string;
}

export interface MediaViewerProps {
  open: boolean;
  items: MediaItem[];
  index?: number;
  onIndexChange?: (index: number) => void;
  onClose: () => void;
}

/**
 * Fullscreen Lightbox / MediaViewer rendered on --z-viewer (65).
 * Supports ArrowLeft/ArrowRight navigation, Zoom toggle, Escape close, and download link.
 */
export function MediaViewer({
  open,
  items,
  index = 0,
  onIndexChange,
  onClose,
}: MediaViewerProps) {
  const [internalIdx, setInternalIdx] = React.useState(index);
  const [zoomed, setZoomed] = React.useState(false);

  const currentIdx = onIndexChange ? index : internalIdx;
  const setIdx = (next: number) => {
    const wrapped = (next + items.length) % items.length;
    setZoomed(false);
    if (onIndexChange) onIndexChange(wrapped);
    else setInternalIdx(wrapped);
  };

  React.useEffect(() => {
    setInternalIdx(index);
    setZoomed(false);
  }, [index, open]);

  React.useEffect(() => {
    if (!open || items.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setIdx(currentIdx + 1);
      else if (e.key === "ArrowLeft") setIdx(currentIdx - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, currentIdx, items.length]);

  const item = items[currentIdx];
  if (!item) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      zIndexVar="var(--z-viewer)"
      backdropClassName="bg-black/85 backdrop-blur-sm"
      containerClassName="flex-col items-center justify-between p-4"
    >
      {/* Top toolbar */}
      <div className="relative z-10 flex w-full max-w-5xl items-center justify-between gap-3 text-white">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {item.title || `Tệp ${currentIdx + 1} / ${items.length}`}
          </p>
          {items.length > 1 && (
            <p className="text-xs text-white/65 tabular-nums">
              {currentIdx + 1} / {items.length}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {item.type !== "video" && (
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              className="h-8 rounded-lg bg-white/10 px-2.5 text-xs font-medium text-white hover:bg-white/20 cursor-pointer"
            >
              {zoomed ? "Thu nhỏ" : "Phóng to"}
            </button>
          )}
          <a
            href={item.url}
            download
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center rounded-lg bg-white/10 px-2.5 text-xs font-medium text-white hover:bg-white/20"
          >
            Tải xuống
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trình xem"
            className="inline-flex size-8 items-center justify-center rounded-lg bg-white/10 text-sm text-white hover:bg-white/20 cursor-pointer"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Stage */}
      <div className="relative z-10 flex flex-1 w-full items-center justify-center overflow-auto py-4">
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => setIdx(currentIdx - 1)}
            aria-label="Ảnh trước"
            className="fixed left-3 top-1/2 -translate-y-1/2 z-20 inline-flex size-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            ←
          </button>
        )}

        {item.type === "video" ? (
          <video
            src={item.url}
            controls
            autoPlay
            className="anim-pop max-h-[80dvh] max-w-[92vw] rounded-xl shadow-pop"
          />
        ) : (
          <img
            src={item.url}
            alt={item.title || "Media preview"}
            onClick={() => setZoomed((z) => !z)}
            className={cn(
              "anim-pop rounded-xl object-contain transition-transform duration-200 select-none",
              zoomed
                ? "max-h-none max-w-none scale-150 cursor-zoom-out"
                : "max-h-[80dvh] max-w-[92vw] cursor-zoom-in"
            )}
          />
        )}

        {items.length > 1 && (
          <button
            type="button"
            onClick={() => setIdx(currentIdx + 1)}
            aria-label="Ảnh tiếp theo"
            className="fixed right-3 top-1/2 -translate-y-1/2 z-20 inline-flex size-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            →
          </button>
        )}
      </div>

      {item.caption ? (
        <p className="relative z-10 max-w-2xl text-center text-xs text-white/80">
          {item.caption}
        </p>
      ) : (
        <div />
      )}
    </Overlay>
  );
}
