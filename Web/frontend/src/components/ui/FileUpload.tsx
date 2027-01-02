import * as React from "react";
import { cn } from "./cn";

export interface FileUploadProps {
  files: File[];
  onChange: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxSizeMb?: number;
  disabled?: boolean;
  label?: string;
  hint?: string;
  className?: string;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Zero-dependency Drag & Drop FileUpload using native HTML5 drag events.
 */
export function FileUpload({
  files,
  onChange,
  accept,
  multiple = true,
  maxSizeMb = 20,
  disabled = false,
  label = "Kéo thả tệp vào đây hoặc bấm để chọn",
  hint,
  className,
}: FileUploadProps) {
  const [dragging, setDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const addFiles = (incoming: FileList | null) => {
    if (!incoming?.length) return;
    setError(null);
    const maxBytes = maxSizeMb * 1024 * 1024;
    const valid: File[] = [];

    for (const f of Array.from(incoming)) {
      if (f.size > maxBytes) {
        setError(`Tệp "${f.name}" vượt quá giới hạn ${maxSizeMb} MB.`);
        continue;
      }
      valid.push(f);
    }

    if (!valid.length) return;
    onChange(multiple ? [...files, ...valid] : [valid[0]]);
  };

  const removeAt = (idx: number) => {
    onChange(files.filter((_, i) => i !== idx));
  };

  return (
    <div className={cn("space-y-2.5", className)}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center transition-colors",
          disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
          dragging
            ? "border-primary bg-primary-soft/50"
            : "border-border-strong bg-surface hover:bg-surface-2/50"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
        />
        <span className="mb-2 inline-flex size-10 items-center justify-center rounded-xl bg-surface-2 text-base">
          📎
        </span>
        <p className="text-sm font-medium text-fg">{label}</p>
        <p className="mt-1 text-xs text-fg-muted">
          {hint || `Tối đa ${maxSizeMb} MB mỗi tệp${accept ? ` (${accept})` : ""}`}
        </p>
      </div>

      {error && (
        <p role="alert" className="text-xs text-danger-fg">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-fg">{file.name}</p>
                <p className="text-fg-subtle tabular-nums">
                  {formatSize(file.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeAt(idx)}
                aria-label={`Xóa ${file.name}`}
                className="inline-flex size-6 shrink-0 items-center justify-center rounded text-fg-subtle hover:bg-surface-2 hover:text-danger-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
