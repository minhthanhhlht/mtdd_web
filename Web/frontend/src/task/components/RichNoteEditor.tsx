import { useEffect, useRef, useState } from 'react';
import { Bold, ImagePlus, Italic, Link2, List, ListOrdered, Strikethrough, Underline } from 'lucide-react';
import { Button, Dialog, Field, Input } from '../../components/ui';
import { imageFileToDataUrl, noteToHtml, sanitizeFragment } from '../noteHtml';

export interface RichNoteEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export default function RichNoteEditor({ value, onChange, placeholder }: RichNoteEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lastHtmlRef = useRef('');
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    const html = noteToHtml(value);
    if (editorRef.current && html !== lastHtmlRef.current) {
      editorRef.current.innerHTML = html;
      lastHtmlRef.current = html;
    }
  }, [value]);

  const emitChange = () => {
    const html = editorRef.current?.innerHTML ?? '';
    lastHtmlRef.current = html;
    onChange(html);
  };

  const exec = (cmd: string, val?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, val);
    emitChange();
  };

  const insertImageFile = async (file: File) => {
    setErr('');
    try {
      const url = await imageFileToDataUrl(file);
      exec('insertImage', url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Không chèn được ảnh');
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = Array.from(e.clipboardData.items);
    const imgItem = items.find((item) => item.type.startsWith('image/'));
    if (imgItem) {
      e.preventDefault();
      const file = imgItem.getAsFile();
      if (file) await insertImageFile(file);
      return;
    }
    const html = e.clipboardData.getData('text/html');
    if (html) {
      e.preventDefault();
      exec('insertHTML', sanitizeFragment(html));
    }
  };

  const handleInsertLink = () => {
    const url = linkUrl.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) {
      setErr('Địa chỉ liên kết phải bắt đầu bằng http:// hoặc https://');
      return;
    }
    setErr('');
    setLinkOpen(false);
    setLinkUrl('');
    exec('createLink', url);
  };

  return (
    <div className="rounded-lg border border-border bg-surface overflow-hidden">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-surface-2/60 px-2 py-1.5">
        <Button type="button" size="icon" variant="ghost" title="Đậm" onClick={() => exec('bold')}>
          <Bold className="size-3.5" />
        </Button>
        <Button type="button" size="icon" variant="ghost" title="Nghiêng" onClick={() => exec('italic')}>
          <Italic className="size-3.5" />
        </Button>
        <Button type="button" size="icon" variant="ghost" title="Gạch chân" onClick={() => exec('underline')}>
          <Underline className="size-3.5" />
        </Button>
        <Button type="button" size="icon" variant="ghost" title="Gạch ngang" onClick={() => exec('strikeThrough')}>
          <Strikethrough className="size-3.5" />
        </Button>
        <span className="h-4 w-px bg-border mx-0.5" />
        <Button type="button" size="icon" variant="ghost" title="Danh sách" onClick={() => exec('insertUnorderedList')}>
          <List className="size-3.5" />
        </Button>
        <Button type="button" size="icon" variant="ghost" title="Danh sách số" onClick={() => exec('insertOrderedList')}>
          <ListOrdered className="size-3.5" />
        </Button>
        <Button type="button" size="icon" variant="ghost" title="Chèn liên kết" onClick={() => setLinkOpen(true)}>
          <Link2 className="size-3.5" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          title="Chèn ảnh"
          onClick={() => fileRef.current?.click()}
        >
          <ImagePlus className="size-3.5" />
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) insertImageFile(file);
          }}
        />
      </div>
      <div
        ref={editorRef}
        contentEditable
        onInput={emitChange}
        onPaste={handlePaste}
        data-placeholder={placeholder}
        className="min-h-[140px] max-h-[380px] overflow-y-auto px-3 py-2.5 text-sm text-fg focus:outline-none [&_img]:max-w-full [&_img]:rounded-md [&_img]:my-2 [&_a]:text-primary [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
      />
      {err && <p className="px-3 pb-2 text-xs text-[var(--danger-fg)]">{err}</p>}

      <Dialog
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        title="Chèn liên kết"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setLinkOpen(false)}>
              Hủy
            </Button>
            <Button type="button" onClick={handleInsertLink}>
              Chèn
            </Button>
          </div>
        }
      >
        <Field label="Địa chỉ URL">
          <Input
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://..."
            autoFocus
          />
        </Field>
      </Dialog>
    </div>
  );
}
