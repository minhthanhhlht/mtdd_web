// Utilities, Theme & Resilience
export { cn } from "./cn";
export { ThemeToggle, useTheme, type ThemeMode } from "./ThemeToggle";
export { ErrorBoundary, type ErrorBoundaryProps } from "./ErrorBoundary";
export { NetworkBanner, useOnlineStatus } from "./NetworkBanner";
export { CopyButton, type CopyButtonProps } from "./CopyButton";
export { Kbd } from "./Kbd";

// Layout & Navigation
export { AppShell, NavTree, PageHeader, type AppShellProps, type NavItem } from "./AppShell";
export { Breadcrumb, type BreadcrumbProps, type BreadcrumbItem } from "./Breadcrumb";
export { Pagination, type PaginationProps } from "./Pagination";
export { usePagination } from "./usePagination";
export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "./Card";
export { Separator, type SeparatorProps } from "./Separator";

// Form Controls
export { Button, buttonVariants, type ButtonProps, type ButtonVariant, type ButtonSize } from "./Button";
export {
  Input,
  Textarea,
  Field,
  type InputProps,
  type TextareaProps,
  type FieldProps,
} from "./Input";
export { SearchInput, type SearchInputProps } from "./SearchInput";
export { Select, type SelectProps, type SelectOption } from "./Select";
export { DatePicker, type DatePickerProps } from "./DatePicker";
export { FileUpload, type FileUploadProps } from "./FileUpload";
export { FilterBar, type FilterBarProps, type FilterChipOption } from "./FilterBar";
export { Switch, type SwitchProps } from "./Switch";
export { Checkbox, type CheckboxProps } from "./Checkbox";
export { RadioGroup, type RadioGroupProps, type RadioOption } from "./RadioGroup";

// Data Display & Feedback
export { Badge, type BadgeProps, type BadgeTone } from "./Badge";
export { Avatar, AvatarGroup, type AvatarProps, type AvatarSize } from "./Avatar";
export { Progress, type ProgressProps, type ProgressTone } from "./Progress";
export { Skeleton, SkeletonText, SkeletonCard } from "./Skeleton";
export { EmptyState, type EmptyStateProps } from "./EmptyState";
export { Alert, SystemBanner, type AlertProps, type AlertTone } from "./Alert";
export {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableTh,
  TableTd,
  TableEmpty,
} from "./Table";
export { StatCard, type StatCardProps } from "./StatCard";
export { Tabs, type TabsProps, type TabItem } from "./Tabs";
export { Accordion, type AccordionProps, type AccordionItem } from "./Accordion";

// Overlays (covering all 10 z-index layers)
export { Overlay, type OverlayProps } from "./Overlay";
export { Spotlight, type SpotlightProps, type SpotlightStep } from "./Spotlight";
export {
  FloatingAssistant,
  type FloatingAssistantProps,
} from "./FloatingAssistant";
export { Drawer, type DrawerProps, type DrawerSize } from "./Drawer";
export { Dialog, type DialogProps, type DialogSize } from "./Dialog";
export { ConfirmDialog, type ConfirmDialogProps } from "./ConfirmDialog";
export { MediaViewer, type MediaViewerProps, type MediaItem } from "./MediaViewer";
export { Dropdown, type DropdownProps, type DropdownItem } from "./Dropdown";
export { Popover, type PopoverProps } from "./Popover";
export { Tooltip, type TooltipProps } from "./Tooltip";
export {
  ToastProvider,
  useToast,
  type ToastTone,
  type ToastMessage,
} from "./Toast";
export {
  CommandPalette,
  type CommandPaletteProps,
  type CommandItem,
} from "./CommandPalette";

// Workspace Feature Widgets (zero dependency)
export {
  ChatMessage,
  ChatTypingIndicator,
  AiStepIndicator,
  ChatComposer,
  type ChatMessageProps,
  type AiStepIndicatorProps,
  type ChatComposerProps,
} from "./ChatUI";
export {
  KanbanBoard,
  type KanbanBoardProps,
  type KanbanColumn,
  type KanbanCardItem,
} from "./KanbanBoard";
export {
  CalendarView,
  type CalendarViewProps,
  type CalendarEvent,
} from "./CalendarView";
