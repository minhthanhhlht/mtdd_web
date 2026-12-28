import * as React from "react";
import { cn } from "./cn";

export interface ChatMessageProps {
  role: "user" | "assistant";
  content: React.ReactNode;
  timestamp?: string;
  highlight?: boolean;
  className?: string;
}

export function ChatMessage({
  role,
  content,
  timestamp,
  highlight = false,
  className,
}: ChatMessageProps) {
  const isUser = role === "user";
  return (
    <div
      className={cn(
        "anim-chat-in flex flex-col gap-1",
        isUser ? "items-end" : "items-start",
        className
      )}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
          isUser
            ? "bg-primary text-primary-fg rounded-br-md"
            : "border border-border bg-surface text-fg rounded-bl-md shadow-sm",
          highlight && "anim-chat-flash"
        )}
      >
        {content}
      </div>
      {timestamp && (
        <span className="px-1 text-[11px] text-fg-subtle tabular-nums">
          {timestamp}
        </span>
      )}
    </div>
  );
}

export function ChatTypingIndicator({
  label = "AI đang suy nghĩ...",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2 rounded-2xl border border-border bg-surface px-3.5 py-2.5 text-xs text-fg-muted shadow-sm"
    >
      <span className="flex items-center gap-1" aria-hidden="true">
        <span className="chat-typing-dot size-1.5 rounded-full bg-primary" />
        <span className="chat-typing-dot size-1.5 rounded-full bg-primary [animation-delay:150ms]" />
        <span className="chat-typing-dot size-1.5 rounded-full bg-primary [animation-delay:300ms]" />
      </span>
      <span>{label}</span>
    </div>
  );
}

export interface AiStepIndicatorProps {
  label: string;
  active?: boolean;
  done?: boolean;
  className?: string;
}

export function AiStepIndicator({
  label,
  active = false,
  done = false,
  className,
}: AiStepIndicatorProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
        active
          ? "ai-step-sheen border-primary/40 bg-primary-soft text-primary-soft-fg"
          : done
            ? "border-success/30 bg-success-soft text-success-fg"
            : "border-border bg-surface-2 text-fg-muted",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-2 rounded-full",
          active
            ? "ai-step-pulse bg-primary"
            : done
              ? "bg-success"
              : "bg-fg-subtle"
        )}
      />
      <span>{label}</span>
    </div>
  );
}

export interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

export function ChatComposer({
  value,
  onChange,
  onSend,
  placeholder = "Nhập yêu cầu cho trợ lý AI... (Enter để gửi)",
  disabled = false,
  loading = false,
  className,
}: ChatComposerProps) {
  const canSend = !disabled && !loading && value.trim().length > 0;

  return (
    <div
      className={cn(
        "flex items-end gap-2 rounded-2xl border border-border bg-surface p-2 shadow-sm transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-ring",
        className
      )}
    >
      <textarea
        rows={1}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && canSend) {
            e.preventDefault();
            onSend();
          }
        }}
        placeholder={placeholder}
        className="max-h-32 min-h-[36px] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-fg placeholder:text-fg-subtle focus:outline-none"
      />
      <button
        type="button"
        disabled={!canSend}
        onClick={onSend}
        aria-label="Gửi tin nhắn"
        className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-fg transition-colors hover:bg-primary-hover disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
      >
        {loading ? "..." : "Gửi ↑"}
      </button>
    </div>
  );
}
