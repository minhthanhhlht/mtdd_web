import * as React from "react";
import { Badge, type BadgeTone } from "./Badge";
import { cn } from "./cn";

export interface KanbanCardItem {
  id: string;
  title: string;
  subtitle?: string;
  tag?: { label: string; tone?: BadgeTone };
  meta?: React.ReactNode;
}

export interface KanbanColumn {
  id: string;
  title: string;
  tone?: BadgeTone;
  items: KanbanCardItem[];
}

export interface KanbanBoardProps {
  columns: KanbanColumn[];
  onMoveCard?: (cardId: string, fromColumnId: string, toColumnId: string) => void;
  onCardClick?: (card: KanbanCardItem, columnId: string) => void;
  onAddCard?: (columnId: string) => void;
  className?: string;
}

/**
 * Zero-dependency Drag & Drop KanbanBoard using native HTML5 Drag events.
 */
export function KanbanBoard({
  columns,
  onMoveCard,
  onCardClick,
  onAddCard,
  className,
}: KanbanBoardProps) {
  const [dragInfo, setDragInfo] = React.useState<{
    cardId: string;
    fromColId: string;
  } | null>(null);
  const [overColId, setOverColId] = React.useState<string | null>(null);

  return (
    <div
      className={cn(
        "flex gap-4 overflow-x-auto pb-3 items-start",
        className
      )}
    >
      {columns.map((col) => {
        const isOver = overColId === col.id;
        return (
          <section
            key={col.id}
            aria-label={col.title}
            onDragOver={(e) => {
              e.preventDefault();
              if (overColId !== col.id) setOverColId(col.id);
            }}
            onDragLeave={() => {
              if (overColId === col.id) setOverColId(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setOverColId(null);
              if (dragInfo && dragInfo.fromColId !== col.id) {
                onMoveCard?.(dragInfo.cardId, dragInfo.fromColId, col.id);
              }
              setDragInfo(null);
            }}
            className={cn(
              "flex w-72 shrink-0 flex-col rounded-2xl border p-3 transition-colors",
              isOver
                ? "border-primary bg-primary-soft/40"
                : "border-border bg-surface-2/50"
            )}
          >
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="truncate text-xs font-semibold uppercase tracking-wide text-fg">
                  {col.title}
                </h3>
                <Badge tone={col.tone || "slate"} className="tabular-nums">
                  {col.items.length}
                </Badge>
              </div>
              {onAddCard && (
                <button
                  type="button"
                  onClick={() => onAddCard(col.id)}
                  aria-label={`Thêm thẻ vào ${col.title}`}
                  className="inline-flex size-6 items-center justify-center rounded-md text-fg-muted hover:bg-surface hover:text-fg cursor-pointer"
                >
                  +
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2.5 min-h-[60px]">
              {col.items.map((card) => (
                <article
                  key={card.id}
                  draggable={Boolean(onMoveCard)}
                  onDragStart={() =>
                    setDragInfo({ cardId: card.id, fromColId: col.id })
                  }
                  onDragEnd={() => {
                    setDragInfo(null);
                    setOverColId(null);
                  }}
                  onClick={() => onCardClick?.(card, col.id)}
                  className={cn(
                    "rounded-xl border border-border bg-surface p-3 shadow-sm transition-all",
                    onMoveCard && "cursor-grab active:cursor-grabbing",
                    onCardClick && "hover:border-border-strong hover:shadow-md",
                    dragInfo?.cardId === card.id && "opacity-50"
                  )}
                >
                  {card.tag && (
                    <div className="mb-2">
                      <Badge tone={card.tag.tone || "slate"}>
                        {card.tag.label}
                      </Badge>
                    </div>
                  )}
                  <h4 className="text-sm font-medium text-fg leading-snug">
                    {card.title}
                  </h4>
                  {card.subtitle && (
                    <p className="mt-1 text-xs text-fg-muted line-clamp-2">
                      {card.subtitle}
                    </p>
                  )}
                  {card.meta && (
                    <div className="mt-2.5 flex items-center justify-between text-xs text-fg-subtle">
                      {card.meta}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
