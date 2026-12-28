# Clean SaaS Design System Kit

Bộ file DESIGN hoàn chỉnh sẵn sàng copy vào bất kỳ dự án web nào (**React + Vite + Tailwind CSS v4**, **Next.js**, hoặc lấy riêng `styles/tokens.css` & `styles/animations.css` cho dự án HTML/CSS thuần).

## Cấu trúc thư mục

```text
design-system/
├── DESIGN.md                  # Tài liệu quy chuẩn đầy đủ (dùng cho team & AI coding agent)
├── USAGE.md                   # Hướng dẫn sử dụng chi tiết + code mẫu cho từng component
├── README.md                  # Giới thiệu & cài đặt nhanh
├── styles/
│   ├── index.css              # Entry import: Tailwind v4 + tokens + animations
│   ├── tokens.css             # Biến màu Light/Dark, layout, shadows, z-index, Recharts, @theme
│   └── animations.css         # Keyframes (overlay, chat, AI, focus-ring), .compact & @media print
└── components/
    └── ui/                    # 45 module UI tự viết (0 dependency UI-kit)
        ├── cn.ts              # Gộp class siêu nhẹ
        ├── ThemeToggle.tsx    # useTheme() hook + nút chuyển Light/Dark
        ├── ErrorBoundary.tsx  # Bắt lỗi React kèm giao diện phục hồi
        ├── NetworkBanner.tsx  # useOnlineStatus() + tự báo mất mạng (--z-banner)
        ├── CopyButton.tsx     # Nút sao chép clipboard có phản hồi
        ├── Kbd.tsx            # Badge phím tắt bàn phím
        ├── AppShell.tsx       # Sidebar (252px) + Sticky Topbar (56px) + Mobile Tabbar (60px) + PageHeader
        ├── Breadcrumb.tsx     # Đường dẫn phân cấp
        ├── Pagination.tsx     # Phân trang tabular-nums
        ├── Card.tsx           # Card layout primitives
        ├── Separator.tsx      # Đường ngăn cách ngang/dọc
        ├── Button.tsx         # 5 variants, 4 sizes, loading state
        ├── Input.tsx          # Input, Textarea, Field wrapper
        ├── SearchInput.tsx    # Ô tìm kiếm + nút xóa + phím tắt
        ├── Select.tsx         # Portal listbox có tìm kiếm & phím mũi tên
        ├── DatePicker.tsx     # Lịch chọn ngày tiếng Việt (T2-CN) qua Portal
        ├── FileUpload.tsx     # Kéo-thả tải tệp + kiểm tra dung lượng
        ├── FilterBar.tsx      # Thanh chip lọc + đếm số + nút xóa bộ lọc
        ├── Switch.tsx         # Toggle switch (role="switch")
        ├── Checkbox.tsx       # Checkbox tùy biến có mô tả
        ├── RadioGroup.tsx     # Radio group (dạng list & dạng card)
        ├── Badge.tsx          # 7 màu tag + 5 màu semantic status
        ├── Avatar.tsx         # Avatar chữ viết tắt tự động + AvatarGroup
        ├── Progress.tsx       # Thanh tiến độ (role="progressbar")
        ├── Skeleton.tsx       # Skeleton, SkeletonText, SkeletonCard
        ├── EmptyState.tsx     # Màn hình trạng thái trống
        ├── Alert.tsx          # Alert nội tuyến + SystemBanner (--z-banner)
        ├── Table.tsx          # Bảng dữ liệu SaaS responsive + tabular-nums
        ├── StatCard.tsx       # Thẻ KPI thống kê + badge biến động
        ├── Tabs.tsx           # Pill & Underline tabs
        ├── Accordion.tsx      # Danh sách đóng/mở (.anim-reveal)
        ├── Overlay.tsx        # Portal base + scroll lock + Escape + focus restore
        ├── Spotlight.tsx      # Coachmark onboarding (--z-focus: 45)
        ├── FloatingAssistant.tsx # Trợ lý nổi FAB + panel (--z-greeter: 50)
        ├── Drawer.tsx         # Mobile Bottom Sheet <-> Desktop Slide-Over (--z-drawer: 55)
        ├── Dialog.tsx         # Mobile Bottom Sheet <-> Desktop Modal (--z-modal: 60)
        ├── ConfirmDialog.tsx  # Hộp thoại xác nhận bất đồng bộ (--z-modal: 60)
        ├── MediaViewer.tsx    # Lightbox xem ảnh/video toàn màn hình (--z-viewer: 65)
        ├── Dropdown.tsx       # Portal menu tự tránh tràn viewport (--z-dropdown: 70)
        ├── Popover.tsx        # Portal popover (--z-popover: 75)
        ├── Tooltip.tsx        # Tooltip hover/focus (--z-popover: 75)
        ├── Toast.tsx          # ToastProvider + useToast() (--z-toast: 80)
        ├── CommandPalette.tsx # Hộp lệnh nhanh Cmd+K / Ctrl+K (--z-palette: 90)
        ├── ChatUI.tsx         # ChatMessage, ChatTypingIndicator, AiStepIndicator, ChatComposer
        ├── KanbanBoard.tsx    # Bảng Kanban kéo-thả thuần HTML5
        ├── CalendarView.tsx   # Lịch nội dung tháng (T2-CN) với 7 màu tag
        └── index.ts           # Barrel export tất cả component
```

## Tích hợp nhanh (React + Vite + Tailwind CSS v4)

1. Copy thư mục `styles/` và `components/ui/` vào `src/` của dự án, đặt `DESIGN.md` ở thư mục gốc.
2. Nạp font **Be Vietnam Pro** trong `index.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap"
  rel="stylesheet"
/>
```

3. Import `styles/index.css` trong `src/main.tsx` và bọc app bằng `<ToastProvider>`:

```tsx
import "./styles/index.css";
import { ToastProvider } from "./components/ui";

root.render(
  <ToastProvider>
    <App />
  </ToastProvider>
);
```

4. Bật/tắt Dark Mode bằng cách toggle class `dark` trên `document.documentElement`:

```ts
document.documentElement.classList.toggle("dark");
```
