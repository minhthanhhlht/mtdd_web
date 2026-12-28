import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Button, ConfirmDialog, Dialog, Field, Input } from './ui';
import PasswordField from './PasswordField';

interface ConfirmOptions {
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface PromptOptions {
  title?: string;
  message?: string;
  inputLabel?: string;
  inputType?: 'text' | 'password';
  initialValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  validate?: (value: string) => string;
}

type DialogState =
  | ({ kind: 'confirm'; title: string; resolve: (value: boolean) => void } & ConfirmOptions)
  | ({ kind: 'prompt'; title: string; resolve: (value: string | null) => void } & PromptOptions);

interface DialogContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  prompt: (options: PromptOptions) => Promise<string | null>;
}

const DialogContext = createContext<DialogContextValue>({
  confirm: async () => false,
  prompt: async () => null,
});

function PromptDialogModal({
  dialog,
  onClose,
}: {
  dialog: Extract<DialogState, { kind: 'prompt' }>;
  onClose: (value: string | null) => void;
}) {
  const [value, setValue] = useState(dialog.initialValue ?? '');
  const [error, setError] = useState('');

  const submit = () => {
    const message = dialog.validate?.(value);
    if (message) {
      setError(message);
      return;
    }
    onClose(value);
  };

  return (
    <Dialog
      open
      onClose={() => onClose(null)}
      title={dialog.title}
      description={dialog.message}
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={() => onClose(null)}>
            {dialog.cancelLabel ?? 'Hủy'}
          </Button>
          <Button variant="primary" size="sm" onClick={submit}>
            {dialog.confirmLabel ?? 'Đồng ý'}
          </Button>
        </>
      }
    >
      {dialog.inputType === 'password' ? (
        <PasswordField
          label={dialog.inputLabel ?? 'Giá trị'}
          value={value}
          placeholder={dialog.placeholder}
          autoFocus
          onChange={(next) => {
            setValue(next);
            setError('');
          }}
          onEnter={submit}
          error={error || undefined}
        />
      ) : (
        <Field label={dialog.inputLabel ?? 'Giá trị'} error={error || undefined}>
          <Input
            value={value}
            placeholder={dialog.placeholder}
            autoFocus
            invalid={Boolean(error)}
            onChange={(e) => {
              setValue(e.target.value);
              setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submit();
              }
            }}
          />
        </Field>
      )}
    </Dialog>
  );
}

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => setDialog({ kind: 'confirm', title: 'Xác nhận', ...options, resolve })),
    [],
  );

  const prompt = useCallback(
    (options: PromptOptions) =>
      new Promise<string | null>((resolve) =>
        setDialog({ kind: 'prompt', title: 'Nhập thông tin', ...options, resolve }),
      ),
    [],
  );

  const api = useMemo(() => ({ confirm, prompt }), [confirm, prompt]);

  return (
    <DialogContext.Provider value={api}>
      {children}
      {dialog?.kind === 'confirm' && (
        <ConfirmDialog
          open
          onClose={() => {
            dialog.resolve(false);
            setDialog(null);
          }}
          onConfirm={() => {
            dialog.resolve(true);
            setDialog(null);
          }}
          title={dialog.title}
          description={dialog.message}
          confirmLabel={dialog.confirmLabel ?? 'Đồng ý'}
          cancelLabel={dialog.cancelLabel ?? 'Hủy'}
          tone={dialog.danger ? 'danger' : 'primary'}
        />
      )}
      {dialog?.kind === 'prompt' && (
        <PromptDialogModal
          key={dialog.title}
          dialog={dialog}
          onClose={(val) => {
            dialog.resolve(val);
            setDialog(null);
          }}
        />
      )}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  return useContext(DialogContext);
}
