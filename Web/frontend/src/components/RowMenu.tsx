import { Icon } from '@astryxdesign/core/Icon';
import { MoreMenu } from '@astryxdesign/core/MoreMenu';
import { KeyRound, Pencil, Trash2 } from 'lucide-react';

const ICONS = { edit: Pencil, trash: Trash2, key: KeyRound };

export interface RowMenuItem {
  label: string;
  icon?: keyof typeof ICONS;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export default function RowMenu({ items }: { items: RowMenuItem[] }) {
  return (
    <MoreMenu
      label="Thao tác"
      size="sm"
      placement="below"
      alignment="end"
      items={items.map((item) => ({
        label: item.label,
        icon: item.icon && ICONS[item.icon] ? <Icon icon={ICONS[item.icon]} /> : undefined,
        variant: item.danger ? 'destructive' : 'default',
        isDisabled: item.disabled,
        onClick: item.onClick,
      }))}
    />
  );
}
