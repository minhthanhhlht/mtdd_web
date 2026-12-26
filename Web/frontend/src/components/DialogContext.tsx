import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Layout, LayoutContent, LayoutFooter, LayoutHeader } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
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

function PromptDialog({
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

  const Input = dialog.inputType === 'password' ? PasswordField : TextInput;

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose(null);
      }}
      purpose="form"
    >
      <Layout
        header={
          <LayoutHeader>
            <DialogHeader
              title={dialog.title}
              onOpenChange={(open) => {
                if (!open) onClose(null);
              }}
            />
          </LayoutHeader>
        }
        content={
          <LayoutContent>
            {dialog.message && <Text display="block">{dialog.message}</Text>}
            <Input
              label={dialog.inputLabel ?? 'Giá trị'}
              value={value}
              placeholder={dialog.placeholder}
              hasAutoFocus
              onChange={(next) => {
                setValue(next);
                setError('');
              }}
              onEnter={submit}
              status={error ? { type: 'error', message: error } : undefined}
            />
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <div className="flex justify-end gap-2">
              <Button label={dialog.cancelLabel ?? 'Hủy'} onClick={() => onClose(null)} />
              <Button label={dialog.confirmLabel ?? 'Đồng ý'} variant="primary" onClick={submit} />
            </div>
          </LayoutFooter>
        }
      />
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
        <AlertDialog
          isOpen
          onOpenChange={(isOpen) => {
            if (!isOpen) {
              dialog.resolve(false);
              setDialog(null);
            }
          }}
          title={dialog.title}
          description={dialog.message ?? ''}
          actionLabel={dialog.confirmLabel ?? 'Đồng ý'}
          cancelLabel={dialog.cancelLabel ?? 'Hủy'}
          actionVariant={dialog.danger ? 'destructive' : 'primary'}
          onAction={() => {
            dialog.resolve(true);
            setDialog(null);
          }}
        />
      )}
      {dialog?.kind === 'prompt' && (
        <PromptDialog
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
