import { KeyRound, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { Dropdown } from './ui';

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
    <Dropdown
      align="right"
      trigger={(props) => (
        <button
          ref={props.ref}
          type="button"
          onClick={props.onClick}
          aria-expanded={props['aria-expanded']}
          aria-haspopup={props['aria-haspopup']}
          aria-label="Thao tác"
          className="inline-flex size-8 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-2 hover:text-fg transition-colors cursor-pointer"
        >
          <MoreHorizontal className="size-4" />
        </button>
      )}
      items={items.map((item, idx) => {
        const IconComp = item.icon ? ICONS[item.icon] : undefined;
        return {
          id: `${idx}-${item.label}`,
          label: item.label,
          icon: IconComp ? <IconComp className="size-4" /> : undefined,
          danger: item.danger,
          disabled: item.disabled,
          onSelect: item.onClick,
        };
      })}
    />
  );
}
