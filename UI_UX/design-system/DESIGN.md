# DESIGN.md — Clean SaaS Design System

> Bộ quy chuẩn thiết kế giao diện web app theo phong cách **Clean Cool-Slate SaaS** (tối giản dependency, ưu tiên tốc độ tải, tương phản cao cho tiếng Việt, hỗ trợ Light & Dark mode đồng nhất và thích ứng mượt giữa Mobile ↔ Desktop).
>
> Bạn có thể đặt file `DESIGN.md` này ở thư mục gốc của dự án để dùng làm tài liệu chuẩn cho team hoặc làm nguồn tham chiếu trực tiếp cho AI coding assistant khi xây dựng giao diện.

---

## 1. Triết lý thiết kế (Design Principles)

1. **Neutral-Blue Precision (Nền lạnh sạch, điểm nhấn sắc nét)**
   - Nền chính dùng sắc xanh xám rất nhẹ (`#f4f7fc` ở Light, `#060d1e` ở Dark) thay vì trắng tinh hoặc đen thuần, giúp giảm mỏi mắt khi làm việc lâu trên dashboard.
   - Độ phân cấp độ sâu (elevation) dựa vào **4 lớp surface** + **viền mảnh 1px**, hạn chế lạm dụng đổ bóng nặng.
2. **Zero UI-Kit Bloat (Tối giản thư viện, tối ưu hiệu năng)**
   - Dùng **Tailwind CSS v4** kết hợp **CSS Custom Properties** làm nền tảng.
   - Mọi overlay (Modal, Drawer, Dropdown, Toast) đều tự xây nhẹ trên `ReactDOM.createPortal` + CSS keyframe animation, không phụ thuộc các bộ UI kit nặng.
3. **Vietnamese-First Typography**
   - Ưu tiên **Be Vietnam Pro** (hỗ trợ dấu tiếng Việt sắc nét, chiều cao ký tự cân đối) kết hợp `tabular-nums` cho toàn bộ số liệu, bảng biểu, tiền tệ và KPI.
4. **Adaptive Mobile ↔ Desktop Overlays**
   - Trên Desktop (`md:` trở lên): Dialog bật giữa màn hình (`anim-pop`), Drawer trượt từ cạnh phải (`anim-slide`).
   - Trên Mobile (`< 768px`): Dialog và Drawer tự chuyển thành **Bottom Sheet** trượt từ đáy lên (`anim-sheet rounded-t-2xl`) có thanh kéo (handle) để thao tác bằng một tay.
5. **Accessible by Default**
   - Mọi tương tác bàn phím (`Escape`, `Tab`, phím mũi tên trong menu/tabs) và thuộc tính ARIA (`role="dialog"`, `aria-modal`, `role="menu"`, `aria-live="polite"`) đều là yêu cầu mặc định.

---

## 2. Hệ thống Màu sắc (Color Tokens)

Toàn bộ màu được khai báo trong [`styles/tokens.css`](./styles/tokens.css) dưới dạng biến CSS và ánh xạ vào Tailwind v4 `@theme`. **Không hardcode mã hex trực tiếp trong component** — luôn gọi qua semantic class (`bg-surface`, `text-fg-muted`, `border-border`, `bg-primary`, …).

### 2.1. Surfaces, Borders & Text

| Token | Tailwind class gợi ý | Light Mode | Dark Mode (`.dark`) | Mục đích sử dụng |
| :--- | :--- | :--- | :--- | :--- |
| `--bg` | `bg-bg` | `#f4f7fc` | `#060d1e` | Nền trang chính (App canvas) |
| `--surface` | `bg-surface` | `#ffffff` | `#0c1830` | Card, Modal, Sidebar, Topbar |
| `--surface-2` | `bg-surface-2` | `#eaf0f9` | `#13213d` | Input fill, hover state, tab bar background |
| `--surface-3` | `bg-surface-3` | `#dde7f5` | `#1b2c4d` | Active state, pressed state, divider đậm |
| `--border` | `border-border` | `#dfe7f2` | `#1e3057` | Viền card, bảng, input mặc định |
| `--border-strong` | `border-border-strong` | `#c3cfe2` | `#2c4473` | Viền khi hover/focus, ngăn cách nhóm lớn |
| `--fg` | `text-fg` | `#061a43` | `#e9f0ff` | Tiêu đề, văn bản chính (high contrast) |
| `--fg-muted` | `text-fg-muted` | `#4a5c80` | `#9fb2d6` | Mô tả phụ, nhãn cột, metadata |
| `--fg-subtle` | `text-fg-subtle` | `#5a6b8c` | `#8c9fc6` | Placeholder, timestamp, icon phụ |
| `--overlay` | `bg-overlay` | `#061a4373` | `#00000099` | Backdrop mờ phía sau Modal / Drawer |
| `--ring` | `ring-ring` | `#1b49ff73` | `#6e93ff8c` | Focus ring bàn phím (`focus-visible`) |

### 2.2. Brand & Accent

| Token | Light Mode | Dark Mode | Mục đích |
| :--- | :--- | :--- | :--- |
| `--primary` | `#1b49ff` | `#6e93ff` | CTA chính, active tab, link nổi bật |
| `--primary-hover` | `#1038cc` | `#89a7ff` | Trạng thái hover của nút primary |
| `--primary-fg` | `#ffffff` | `#04102b` | Chữ/icon trên nền `--primary` |
| `--primary-soft` | `#e7edff` | `#6e93ff26` | Nền nút phụ, active nav item, badge thương hiệu |
| `--primary-soft-fg` | `#10327a` | `#b9ccff` | Chữ trên nền `--primary-soft` |
| `--accent` | `#f97316` | `#fb923c` | Điểm nhấn phụ (notification dot, highlight) |
| `--accent-soft` | `#fff1e6` | `#fb923c21` | Nền badge accent |
| `--accent-soft-fg` | `#9a3c06` | `#fdba74` | Chữ trên nền `--accent-soft` |
| `--brand-gradient` | `135deg, #10327a → #1b49ff → #22d3ee` | `135deg, #1b49ff → #3a6bff → #22d3ee` | Banner AI, nút nổi bật đặc biệt, avatar/logo mark |

### 2.3. Semantic Status (Trạng thái hệ thống)

Mỗi trạng thái gồm đủ 3 token: **solid** (chấm/icon/viền đậm), **soft** (nền alert/badge), và **fg** (chữ đọc rõ trên nền soft):

| Trạng thái | Solid (Light / Dark) | Soft (Light / Dark) | Text `*-fg` (Light / Dark) |
| :--- | :--- | :--- | :--- |
| **Success** | `#0f9f6e` / `#34d399` | `#eafaf3` / `#34d3991f` | `#047857` / `#34d399` |
| **Warning** | `#e0901a` / `#f5b544` | `#fdf4e4` / `#f5b5441f` | `#9a5b06` / `#f5b544` |
| **Danger** | `#dc2f3c` / `#f87171` | `#fef1f2` / `#f871711f` | `#c42430` / `#f87171` |
| **Info** | `#0e9bc4` / `#22d3ee` | `#e7f8fd` / `#22d3ee1f` | `#0d6f8c` / `#22d3ee` |

### 2.4. Bộ 7 Tag Màu (Category / Kanban / Label Badges)

Mỗi màu tag có bộ 3 biến `--tag-{name}-bg`, `--tag-{name}-fg`, `--tag-{name}-border` giúp badge có độ tương phản đạt chuẩn ở cả Light và Dark mode:
- `amber` — Chờ duyệt / Tạm dừng
- `orange` — Ưu tiên cao / Chiến dịch nóng
- `violet` — AI / Tự động hóa / Nhóm chuyên môn
- `sky` — Đang lên lịch / Thông tin
- `emerald` — Đã xuất bản / Hoàn thành
- `rose` — Quá hạn / Lỗi / Cần xử lý gấp
- `slate` — Nháp / Lưu trữ / Trung tính

### 2.5. Chart Series Palette (9 màu biểu đồ)

Dùng theo đúng thứ tự `--series-1` → `--series-9` (kèm `--chart-grid` và `--chart-axis`) cho biểu đồ cột, đường, tròn (Recharts / Chart.js / SVG):
- Light: `#2a78d6`, `#eb6834`, `#1baf7a`, `#eda100`, `#e87ba4`, `#008300`, `#4a3aa7`, `#e34948`, `#0f9fb0`
- Dark: `#3987e5`, `#d95926`, `#199e70`, `#c98500`, `#d55181`, `#008300`, `#9085e9`, `#f26b6b`, `#22b8cf`

---

## 3. Typography (Chữ & Cấp bậc)

### 3.1. Font Family
- **UI & Headings (`--font-sans`):** `"Be Vietnam Pro", "Inter", ui-sans-serif, system-ui, -apple-system, sans-serif`
- **Code & Metrics (`--font-mono`):** `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- **Weights khuyến nghị:** `400` (Regular), `500` (Medium), `600` (SemiBold), `700`/`800` (Bold/ExtraBold cho tiêu đề hero/KPI).
- Khuyến nghị self-host `.woff2` (tách subset `vietnamese` + `latin`) và `rel="preload"` hoặc nạp qua Google Fonts với `display=swap`.

### 3.2. Type Scale

| Cấp bậc | Class Tailwind | Kích thước / Line-height | Weight | Ứng dụng |
| :--- | :--- | :--- | :--- | :--- |
| **Page Title** | `text-2xl font-bold tracking-tight` | `24px / 32px` | `700` | Tiêu đề trang dashboard |
| **Section Heading** | `text-lg font-semibold tracking-tight` | `18px / 26px` | `600` | Tiêu đề nhóm, tiêu đề Modal |
| **Card Title** | `text-base font-semibold` | `16px / 24px` | `600` | Tiêu đề card, tên widget |
| **Body Default** | `text-sm` | `14px / 20px` | `400` | Nội dung chuẩn của web app |
| **Body Strong / Label** | `text-sm font-medium` | `14px / 20px` | `500` | Label form, nút bấm, mục menu |
| **Caption / Meta** | `text-xs text-fg-muted` | `12px / 16px` | `400–500` | Timestamp, badge, gợi ý input |
| **KPI Number** | `text-2xl font-bold tabular-nums` | `24–32px` | `700` | Số liệu thống kê, bảng giá |

> **Quy tắc tiếng Việt:** Tránh đặt `line-height` quá chặt (`leading-none`) cho chữ có dấu nhiều tầng (`ệ`, `ở`, `ẫ`) ở size nhỏ (`<= 14px`); dùng tối thiểu `leading-snug` (`1.375`) cho heading và `leading-relaxed` (`1.5–1.6`) cho đoạn văn.

---

## 4. Layout, Spacing, Radius & Elevation

### 4.1. App Shell Dimensions

| Token | Giá trị mặc định | Ghi chú |
| :--- | :--- | :--- |
| `--sidebar-w` | `252px` | Sidebar cố định bên trái trên Desktop (`lg:`) |
| `--topbar-h` | `56px` | Thanh điều hướng trên cùng (sticky) |
| `--tabbar-h` | `60px` | Thanh điều hướng đáy trên Mobile |
| `--page-max` | `1360px` (tự mở rộng lên `1680px` / `2040px` trên màn hình ultrawide) | Khung chứa nội dung tiêu chuẩn |
| `--page-max-wide` | `1600px` (tự mở rộng cho màn hình lớn) | Dành cho Kanban, Lịch, Bảng dữ liệu rộng |

### 4.2. Border Radius
- **Control nhỏ (Button, Input, Select, Menu item):** `rounded-lg` (`8px`) hoặc `rounded-xl` (`12px`)
- **Card, Dropdown, Toast:** `rounded-xl` (`12px`)
- **Modal / Dialog / Bottom Sheet:** `rounded-2xl` (`16px`; trên mobile bottom sheet là `rounded-t-2xl`)
- **Badge / Pill / Avatar / Switch:** `rounded-full`

### 4.3. Elevation (Shadows)
- `--shadow-sm`: Card nhẹ, button phụ (`0 1px 2px`)
- `--shadow-md`: Card nổi khi hover, sticky panel
- `--shadow-lg` (`shadow-pop`): Modal, Drawer, Dropdown, Popover, Toast

### 4.4. Z-Index Layering Scale

Luôn dùng đúng token z-index thay vì gõ số ngẫu nhiên như `z-[9999]`:

| Token | Giá trị | Tầng giao diện |
| :--- | :--- | :--- |
| `--z-focus` | `45` | Highlight / spotlight hướng dẫn |
| `--z-greeter` | `50` | Floating action button / trợ lý nổi |
| `--z-drawer` | `55` | Slide-over Drawer / Mobile Sidebar |
| `--z-modal` | `60` | Modal / Confirm Dialog |
| `--z-viewer` | `65` | Lightbox xem ảnh / tài liệu toàn màn hình |
| `--z-dropdown` | `70` | Dropdown / Context Menu / Select list |
| `--z-popover` | `75` | Popover / Date picker / Tooltip tương tác |
| `--z-toast` | `80` | Toast notifications |
| `--z-banner` | `85` | Thanh cảnh báo hệ thống (mất mạng, bảo trì) |
| `--z-palette` | `90` | Command Palette (`Cmd+K`) |

---

## 5. Motion & Micro-interactions

Đường cong chuẩn: **`cubic-bezier(0.2, 0.8, 0.2, 1)`** (khởi đầu nhanh, dừng êm, cảm giác phản hồi tức thì cho công cụ làm việc).

| Class | Thời lượng | Hiệu ứng | Dùng cho |
| :--- | :--- | :--- | :--- |
| `.anim-fade` | `150ms ease-out` | Opacity `0 → 1` | Backdrop overlay |
| `.anim-pop` | `180ms` | `translateY(6px) scale(0.98) → 1` | Modal desktop, Dropdown, Popover |
| `.anim-toast` | `200ms ease-out` | `translateY(8px) opacity 0 → 1` | Toast notification |
| `.anim-sheet` | `240ms` | `translateY(100%) → 0` | Bottom Sheet trên Mobile |
| `.anim-slide` | `240ms` | `translateX(100%) → 0` | Side Drawer trượt từ cạnh phải |
| `.skeleton` | `1.4s infinite` | Shimmer quét ngang | Trạng thái đang tải dữ liệu |

> Tất cả animation tự động tắt khi người dùng bật `@media (prefers-reduced-motion: reduce)`.

---

## 6. Quy chuẩn Component cốt lõi

Toàn bộ **45 module UI tự viết** (0 dependency UI-kit) đã có sẵn trong [`components/ui/`](./components/ui/):

### 6.1. Layout, Navigation & Theme
- **`AppShell.tsx` & `PageHeader`:** Bộ khung SaaS gồm Desktop Sidebar (`--sidebar-w: 252px`), Sticky Topbar (`--topbar-h: 56px`), Mobile Bottom Tabbar (`--tabbar-h: 60px`) và khung nội dung co giãn theo `--page-max` / `--page-max-wide`.
- **`Breadcrumb.tsx` & `Pagination.tsx`:** Đường dẫn phân cấp (`aria-current="page"`) và phân trang `tabular-nums`.
- **`Card.tsx` & `Separator.tsx`:** Card 6 phần (`Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`) và đường ngăn cách ngang/dọc.
- **`ThemeToggle.tsx`:** Hook `useTheme()` (`light` / `dark` / `system`) đồng bộ `localStorage` + `prefers-color-scheme`.
- **Chế độ hiển thị đặc biệt (`styles/animations.css`):** Gắn class `.compact` để thu gọn mật độ bảng/input, và dùng `.deck-print` / `.no-print` khi in báo cáo (`@media print`).

### 6.2. Form Controls & Filtering
- **`Button.tsx`, `Input.tsx` (`Input`, `Textarea`, `Field`), `SearchInput.tsx`:** Nút 5 variants/4 sizes, form input có hint/error, ô tìm kiếm kèm phím tắt.
- **`Select.tsx`:** Portal listbox có tìm kiếm (`searchable`) và điều hướng bàn phím.
- **`DatePicker.tsx`:** Lịch chọn ngày tiếng Việt (T2–CN) qua Portal, không cần thư viện ngoài.
- **`FileUpload.tsx`:** Kéo-thả tải tệp (HTML5 Drag & Drop), kiểm tra dung lượng & danh sách tệp.
- **`FilterBar.tsx`:** Thanh chip bộ lọc (`aria-pressed`), đếm số lượng & nút `Xóa bộ lọc`.
- **`Switch.tsx`, `Checkbox.tsx`, `RadioGroup.tsx`:** Công tắc `role="switch"`, checkbox tùy biến và radio group (dạng `list` & dạng `card`).

### 6.3. Data Display, Feedback & Resilience
- **`Badge.tsx`, `Avatar.tsx` (`Avatar`, `AvatarGroup`), `Progress.tsx`, `Kbd.tsx`, `CopyButton.tsx`:** 7 màu tag + 5 semantic, avatar tự sinh chữ viết tắt tiếng Việt, progress bar, phím tắt và nút copy clipboard.
- **`Table.tsx`, `StatCard.tsx`, `Tabs.tsx`, `Accordion.tsx`:** Bảng responsive `tabular-nums`, thẻ KPI, tabs (`pill`/`underline`) và accordion đóng/mở (`.anim-reveal`).
- **`Skeleton.tsx`, `EmptyState.tsx`, `Alert.tsx` (`Alert`, `SystemBanner`):** Shimmer loading, trạng thái trống, callout nội tuyến & banner toàn cục.
- **`ErrorBoundary.tsx` & `NetworkBanner.tsx` (`useOnlineStatus`):** Bắt lỗi React có nút phục hồi và tự hiện cảnh báo khi mất mạng.

### 6.4. Overlays (phủ đủ 10 tầng `z-index`)
- **`Spotlight.tsx` (`--z-focus: 45`):** Coachmark hướng dẫn người dùng mới với `.anim-focus-ring`.
- **`FloatingAssistant.tsx` (`--z-greeter: 50`):** Nút trợ lý nổi góc dưới phải + hộp thoại bật lên.
- **`Drawer.tsx` (`--z-drawer: 55`):** Mobile Bottom Sheet ↔ Desktop Slide-over cạnh phải.
- **`Dialog.tsx` & `ConfirmDialog.tsx` (`--z-modal: 60`):** Mobile Bottom Sheet ↔ Desktop Centered Modal, hỗ trợ xác nhận bất đồng bộ.
- **`MediaViewer.tsx` (`--z-viewer: 65`):** Lightbox xem ảnh/video toàn màn hình có phóng to, chuyển ảnh trái/phải và tải xuống.
- **`Dropdown.tsx` (`--z-dropdown: 70`):** Menu Portal tự tránh tràn viewport & điều hướng bàn phím.
- **`Popover.tsx` & `Tooltip.tsx` (`--z-popover: 75`):** Hiển thị nổi bám theo neo.
- **`Toast.tsx` (`--z-toast: 80`):** `ToastProvider` + `useToast()` (`aria-live="polite"`).
- **`SystemBanner` / `NetworkBanner` (`--z-banner: 85`):** Cảnh báo hệ thống toàn cục.
- **`CommandPalette.tsx` (`--z-palette: 90`):** Hộp lệnh nhanh mở bằng `⌘K` / `Ctrl+K`.

### 6.5. Workspace Feature Widgets (0 dependency)
- **`ChatUI.tsx`:** `ChatMessage`, `ChatTypingIndicator` (`.chat-typing-dot`), `AiStepIndicator` (`.ai-step-pulse` / `.ai-step-sheen`), `ChatComposer`.
- **`KanbanBoard.tsx`:** Bảng Kanban kéo-thả thuần bằng HTML5 Drag & Drop API.
- **`CalendarView.tsx`:** Lịch nội dung theo tháng (T2–CN) với event pill theo 7 màu tag.

---

## 7. Quy chuẩn Icons (`lucide-react`) & Biểu đồ (`Recharts`)

### 7.1. Icons — Bộ chuẩn `lucide-react`
- **Thư viện khuyên dùng:** `lucide-react` (nét mảnh đều, đồng nhất toàn hệ thống, hỗ trợ tree-shaking). Không trộn nhiều bộ icon khác nhau (như FontAwesome + Material + Lucide) trên cùng màn hình.
- **Kích thước chuẩn:**
  - Trong Button `sm` / Badge / inline meta: `size-3.5` (`14px`)
  - Trong Button `md` / Sidebar nav / Dropdown / Input: `size-4` (`16px`)
  - Trong Mobile Tabbar / StatCard / Header: `size-5` (`20px`)
  - Trong EmptyState: `size-6` (`24px`)
- **Độ dày nét (`strokeWidth`):** Mặc định `1.75` (hoặc `2` ở kích thước `14px` để không bị mờ).
- **Màu sắc:** Kế thừa `currentColor`; icon trang trí đi kèm chữ dùng `text-fg-muted` hoặc `text-fg-subtle` kèm `aria-hidden="true"`.

### 7.2. Biểu đồ — Bộ chuẩn `Recharts`
- **Thư viện khuyên dùng:** `recharts` (nhẹ, chuẩn React declarative, dễ gắn CSS variables).
- **Màu sắc:** Luôn dùng theo thứ tự `var(--series-1)` → `var(--series-9)`, lưới `var(--chart-grid)`, trục `var(--chart-axis)`.
- **Light/Dark tự động:** `styles/tokens.css` đã cài sẵn style cho `.recharts-cartesian-grid`, `.recharts-text`, `.recharts-legend-item-text` và `.recharts-default-tooltip` để biểu đồ tự đổi màu theo Light/Dark mode.
- **Định dạng số:** Luôn dùng `tabular-nums`, format gọn đơn vị (`1.2M`, `45tr`, `4.2x`) trên trục để tránh tràn chữ trên mobile.

---

## 8. Checklist áp dụng cho dự án mới

- [ ] Import `styles/tokens.css` và `styles/animations.css` vào file CSS gốc (sau `@import "tailwindcss";`).
- [ ] Nạp font **Be Vietnam Pro** (weights `400, 500, 600, 700`).
- [ ] Gắn class `dark` lên `<html>` để bật Dark Mode (lưu lựa chọn vào `localStorage` và fallback theo `prefers-color-scheme`).
- [ ] Bọc ứng dụng trong `<ToastProvider>` nếu dùng hệ thống thông báo.
- [ ] Cài `lucide-react` khi cần icon và `recharts` khi cần biểu đồ.
- [ ] Kiểm tra độ tương phản cả Light và Dark mode trước khi hoàn thiện mỗi màn hình.
