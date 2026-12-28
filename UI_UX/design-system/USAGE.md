# Hướng dẫn sử dụng Clean SaaS Design System (`USAGE.md`)

Tài liệu này hướng dẫn từng bước cách cài đặt, tùy biến màu thương hiệu và sử dụng toàn bộ **45 module UI** trong bộ `design-system/`.

---

## 1. Cài đặt vào dự án của bạn

### 1.1. Dự án React + Vite + Tailwind CSS v4 (Khuyên dùng)

**Bước 1:** Cài Tailwind CSS v4 (nếu dự án chưa có):
```bash
npm install tailwindcss @tailwindcss/vite
```

Thêm plugin vào `vite.config.ts`:
```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

**Bước 2:** Copy file từ `design-system/` vào dự án của bạn:
- `design-system/styles/` → `src/styles/`
- `design-system/components/ui/` → `src/components/ui/`
- `design-system/DESIGN.md` → thư mục gốc dự án (dùng cho team & AI coding agent)

**Bước 3:** Nạp font **Be Vietnam Pro** + script chống chớp Dark Mode (FOUC) trong `index.html`:
```html
<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>My Web App</title>

    <!-- Chống chớp trắng khi mở ở Dark Mode -->
    <script>
      (function () {
        try {
          var m = localStorage.getItem("ds-theme");
          var dark =
            m === "dark" ||
            ((!m || m === "system") &&
              window.matchMedia("(prefers-color-scheme: dark)").matches);
          if (dark) document.documentElement.classList.add("dark");
        } catch (e) {}
      })();
    </script>

    <!-- Font Be Vietnam Pro tối ưu tiếng Việt -->
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

**Bước 4:** Import CSS và bọc `<ToastProvider>` tại `src/main.tsx`:
```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import { ToastProvider } from "./components/ui";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </StrictMode>
);
```

---

### 1.2. Dự án Next.js (App Router + Tailwind CSS v4)

1. Copy `styles/tokens.css` và `styles/animations.css` vào `src/styles/`, rồi import trong `src/app/globals.css`:
   ```css
   @import "tailwindcss";
   @import "../styles/tokens.css";
   @import "../styles/animations.css";
   ```
2. Nạp font bằng `next/font/google` (`Be_Vietnam_Pro`) trong `src/app/layout.tsx`.
3. Thêm `"use client";` ở đầu các file component có dùng state/Portal nếu import trực tiếp vào Server Component (hoặc tạo một `src/components/Providers.tsx` có `"use client"` để bọc `<ToastProvider>`).

---

### 1.3. Dự án HTML / CSS / Vanilla JS thuần (Không dùng React)

1. Lấy 2 file `styles/tokens.css` (xóa 2 block `@custom-variant` và `@theme inline`) và `styles/animations.css`.
2. Nhúng vào `<head>` của trang HTML và gọi trực tiếp biến CSS:
   ```css
   body { background: var(--bg); color: var(--fg); font-family: var(--font-sans); }
   .card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; box-shadow: var(--shadow-sm); }
   .btn-primary { background: var(--primary); color: var(--primary-fg); }
   .btn-primary:hover { background: var(--primary-hover); }
   ```
3. Bật/tắt Dark mode chỉ bằng 1 dòng JS:
   ```js
   document.documentElement.classList.toggle("dark");
   ```

---

## 2. Cách tùy biến màu thương hiệu (Brand Customization)

Mở `styles/tokens.css` và chỉ cần sửa 6 biến `--primary*` ở cả `:root` (Light) và `.dark` (Dark). Toàn bộ nút, link, active tab, focus ring, switch, checkbox và radio sẽ tự đổi theo:

```css
/* Ví dụ đổi sang thương hiệu màu Xanh Ngọc (Emerald) */
:root {
  --primary: #059669;
  --primary-hover: #047857;
  --primary-fg: #ffffff;
  --primary-soft: #d1fae5;
  --primary-soft-fg: #065f46;
  --ring: #05966973;
}

.dark {
  --primary: #34d399;
  --primary-hover: #6ee7b7;
  --primary-fg: #022c22;
  --primary-soft: #34d39926;
  --primary-soft-fg: #a7f3d0;
  --ring: #34d3998c;
}
```

---

## 3. Ví dụ sử dụng từng nhóm Component

### 3.1. AppShell, PageHeader & ThemeToggle
```tsx
import { AppShell, PageHeader, ThemeToggle, Button } from "./components/ui";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      brand={<span className="font-bold text-sm">My SaaS</span>}
      navItems={[
        { id: "overview", label: "Tổng quan", active: true },
        { id: "campaigns", label: "Chiến dịch", badge: 4 },
        { id: "reports", label: "Báo cáo" },
      ]}
      topbarRight={<ThemeToggle />}
      wide={false} // đổi true cho màn hình Kanban/Bảng rộng (--page-max-wide)
    >
      <PageHeader
        title="Tổng quan"
        description="Theo dõi hiệu quả vận hành trong 30 ngày gần nhất."
        actions={<Button variant="primary">+ Tạo chiến dịch</Button>}
      />
      {children}
    </AppShell>
  );
}
```

### 3.2. Form Controls (`Field`, `Input`, `Textarea`, `SearchInput`, `Select`, `Switch`, `Checkbox`, `RadioGroup`)
```tsx
import { useState } from "react";
import {
  Field, Input, Textarea, SearchInput, Select,
  Switch, Checkbox, RadioGroup, Button,
} from "./components/ui";

export function CampaignForm() {
  const [name, setName] = useState("");
  const [channel, setChannel] = useState("fb");
  const [autoCheck, setAutoCheck] = useState(true);
  const [notify, setNotify] = useState(true);
  const [mode, setMode] = useState("auto");
  const [q, setQ] = useState("");

  return (
    <form className="space-y-4 max-w-lg">
      <SearchInput value={q} onChange={setQ} shortcut="⌘K" placeholder="Lọc nhanh..." />

      <Field label="Tên chiến dịch" required hint="Hiển thị trên lịch nội dung.">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Khuyến mãi tháng 5" />
      </Field>

      <Field label="Kênh triển khai">
        <Select
          value={channel}
          onChange={setChannel}
          searchable
          options={[
            { value: "fb", label: "Facebook & Instagram", description: "Meta Business Suite" },
            { value: "tt", label: "TikTok", description: "Video ngắn" },
            { value: "gg", label: "Google Ads", description: "Search & Display" },
          ]}
        />
      </Field>

      <Field label="Ghi chú">
        <Textarea placeholder="Nhập mục tiêu hoặc lưu ý kiểm duyệt..." />
      </Field>

      <Switch
        checked={autoCheck}
        onChange={setAutoCheck}
        label="Tự động kiểm tra chính sách"
        description="Cảnh báo từ ngữ vi phạm trước khi lên lịch."
      />

      <Checkbox
        checked={notify}
        onChange={setNotify}
        label="Gửi thông báo qua email khi hoàn tất"
      />

      <RadioGroup
        value={mode}
        onChange={setMode}
        variant="card"
        orientation="horizontal"
        options={[
          { value: "auto", label: "Đăng tự động", description: "Đúng giờ đã hẹn" },
          { value: "review", label: "Chờ duyệt", description: "Gửi link cho khách hàng" },
        ]}
      />

      <Button type="submit" variant="primary">Lưu chiến dịch</Button>
    </form>
  );
}
```

### 3.3. Data Display & Feedback (`StatCard`, `Table`, `Badge`, `Avatar`, `Progress`, `Alert`, `SystemBanner`, `Skeleton`, `EmptyState`, `Tabs`)
```tsx
import {
  StatCard, Table, TableHead, TableBody, TableRow, TableTh, TableTd,
  Badge, AvatarGroup, Progress, Alert, EmptyState, Button,
} from "./components/ui";

export function AnalyticsSection() {
  return (
    <div className="space-y-5">
      <Alert tone="info" title="Đồng bộ tự động">
        Số liệu được cập nhật mỗi 15 phút từ tài khoản quảng cáo.
      </Alert>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Lượt tiếp cận" value="1,248,920" delta="+18.4%" deltaTone="positive" />
        <StatCard label="Chi phí / đơn" value="42,500 đ" delta="-6.1%" deltaTone="positive" />
        <StatCard label="Bài chờ duyệt" value="7" delta="2 bài gấp" deltaTone="neutral" />
      </div>

      <Progress value={78} label="Tiến độ KPI tháng" showValue tone="primary" />

      <Table>
        <TableHead>
          <TableRow>
            <TableTh>Chiến dịch</TableTh>
            <TableTh>Nhóm phụ trách</TableTh>
            <TableTh>Trạng thái</TableTh>
            <TableTh numeric>Ngân sách</TableTh>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow clickable>
            <TableTd className="font-medium">Ra mắt BST Xuân</TableTd>
            <TableTd>
              <AvatarGroup items={[{ name: "Nguyễn An" }, { name: "Trần Minh" }, { name: "Lê Hà" }]} />
            </TableTd>
            <TableTd><Badge tone="emerald" dot>Đang chạy</Badge></TableTd>
            <TableTd numeric>45,000,000 đ</TableTd>
          </TableRow>
        </TableBody>
      </Table>

      <EmptyState
        title="Chưa có ghi chú nào"
        description="Thêm ghi chú đầu tiên để đội ngũ phối hợp nhanh hơn."
        action={<Button variant="soft" size="sm">+ Thêm ghi chú</Button>}
      />
    </div>
  );
}
```

### 3.4. Overlays (`Dialog`, `ConfirmDialog`, `Drawer`, `Dropdown`, `Popover`, `Tooltip`, `CommandPalette`, `useToast`)
```tsx
import { useState } from "react";
import {
  Button, Dialog, ConfirmDialog, Drawer, Dropdown,
  Popover, Tooltip, CommandPalette, useToast,
} from "./components/ui";

export function OverlaysExample() {
  const toast = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" onClick={() => setPaletteOpen(true)}>⌘K Lệnh nhanh</Button>
      <Button onClick={() => setDialogOpen(true)}>Mở Dialog</Button>
      <Button onClick={() => setDrawerOpen(true)}>Mở Drawer</Button>
      <Button variant="danger" onClick={() => setConfirmOpen(true)}>Xóa mục</Button>

      <Dropdown
        trigger={(props) => <Button {...props}>Thao tác ▾</Button>}
        items={[
          { id: "edit", label: "Chỉnh sửa", shortcut: "⌘E", onSelect: () => toast.info("Đang sửa") },
          { id: "del", label: "Xóa", danger: true, onSelect: () => setConfirmOpen(true) },
        ]}
      />

      <Popover trigger={(props) => <Button variant="soft" {...props}>Bộ lọc</Button>}>
        {(close) => (
          <div className="space-y-3">
            <div className="text-xs font-semibold">Lọc theo trạng thái</div>
            <Button size="sm" variant="primary" onClick={close}>Áp dụng</Button>
          </div>
        )}
      </Popover>

      <Tooltip content="Tự động lưu mỗi 30 giây">
        <Button variant="ghost">Di chuột vào đây</Button>
      </Tooltip>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="Tạo mới">
        <p className="text-sm text-fg-muted">Mobile tự chuyển sang Bottom Sheet, Desktop hiện Modal giữa màn hình.</p>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        tone="danger"
        title="Xác nhận xóa?"
        description="Hành động này sẽ chuyển mục vào thùng rác."
        confirmLabel="Xóa ngay"
        onConfirm={async () => {
          toast.success("Đã xóa thành công");
        }}
      />

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Chi tiết công việc">
        <p className="text-sm text-fg-muted">Nội dung chi tiết trượt từ cạnh phải.</p>
      </Drawer>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        items={[
          { id: "new", group: "Hành động", label: "Tạo chiến dịch mới", shortcut: "C", onSelect: () => setDialogOpen(true) },
          { id: "drawer", group: "Điều hướng", label: "Mở chi tiết", onSelect: () => setDrawerOpen(true) },
        ]}
      />
    </div>
  );
}
```

### 3.5. Icons (`lucide-react`) & Biểu đồ (`Recharts`)

Khi dự án cần icon hoặc biểu đồ, cài đặt hai gói nhẹ sau:
```bash
npm install lucide-react recharts
```

**Dùng Icon (`lucide-react`) kèm các component sẵn có:**
```tsx
import { Plus, Search, Trash2, TrendingUp } from "lucide-react";
import { Button, StatCard } from "./components/ui";

export function IconExample() {
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button variant="primary">
          <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />
          Tạo chiến dịch
        </Button>
        <Button variant="danger" size="icon" aria-label="Xóa">
          <Trash2 className="size-4" strokeWidth={1.75} />
        </Button>
      </div>

      <StatCard
        label="Tăng trưởng tuần"
        value="+24.8%"
        delta="Tốt"
        deltaTone="positive"
        icon={<TrendingUp className="size-4" strokeWidth={1.75} />}
      />
    </div>
  );
}
```

**Dùng Biểu đồ (`Recharts`) tự đồng bộ Light/Dark qua CSS variables:**
```tsx
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "./components/ui";

const DATA = [
  { month: "T1", reach: 420, leads: 120 },
  { month: "T2", reach: 580, leads: 165 },
  { month: "T3", reach: 690, leads: 210 },
];

export function RevenueChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Hiệu quả chiến dịch theo tháng</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={DATA}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} />
              <YAxis axisLine={false} tickLine={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="reach" name="Tiếp cận (K)" fill="var(--series-1)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="leads" name="Khách tiềm năng" fill="var(--series-3)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
```

### 3.6. Workspace Widgets & Tiện ích mở rộng (`KanbanBoard`, `CalendarView`, `ChatUI`, `FloatingAssistant`, `MediaViewer`, `DatePicker`, `FileUpload`, `FilterBar`, `Spotlight`, `ErrorBoundary`, `NetworkBanner`)

```tsx
import { useState } from "react";
import {
  ErrorBoundary, NetworkBanner, DatePicker, FileUpload, FilterBar,
  KanbanBoard, CalendarView, FloatingAssistant, ChatMessage,
  ChatTypingIndicator, AiStepIndicator, ChatComposer, MediaViewer,
  Spotlight, Accordion, Breadcrumb, Pagination, CopyButton, useToast,
} from "./components/ui";

export function WorkspaceExample() {
  const toast = useToast();
  const [date, setDate] = useState("2026-12-28");
  const [files, setFiles] = useState<File[]>([]);
  const [filters, setFilters] = useState<string[]>(["active"]);
  const [page, setPage] = useState(1);
  const [prompt, setPrompt] = useState("");
  const [viewerOpen, setViewerOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  return (
    <ErrorBoundary>
      <NetworkBanner onReconnect={() => toast.success("Đã có mạng trở lại")} />

      <div className="space-y-6">
        <Breadcrumb items={[{ label: "Trang chủ", href: "/" }, { label: "Chiến dịch" }]} />

        <FilterBar
          selected={filters}
          onChange={setFilters}
          options={[
            { value: "active", label: "Đang chạy", count: 12 },
            { value: "review", label: "Chờ duyệt", count: 4 },
            { value: "draft", label: "Bản nháp", count: 7 },
          ]}
          right={<CopyButton value="https://example.com/share/123" />}
        />

        <div className="grid md:grid-cols-2 gap-4">
          <DatePicker value={date} onChange={setDate} />
          <FileUpload files={files} onChange={setFiles} accept="image/*,.pdf" />
        </div>

        <KanbanBoard
          columns={[
            { id: "todo", title: "Cần làm", tone: "slate", items: [{ id: "1", title: "Viết bài ra mắt", tag: { label: "AI Auto", tone: "violet" } }] },
            { id: "doing", title: "Đang làm", tone: "sky", items: [{ id: "2", title: "Thiết kế banner", tag: { label: "Ưu tiên", tone: "orange" } }] },
            { id: "done", title: "Hoàn thành", tone: "emerald", items: [] },
          ]}
          onMoveCard={(cardId, from, to) => toast.info(`Đã chuyển #${cardId}: ${from} → ${to}`)}
        />

        <CalendarView
          year={2026}
          month={11}
          onMonthChange={() => {}}
          events={[
            { id: "e1", date: "2026-12-28", time: "09:00", title: "Đăng bài Facebook", tone: "sky" },
            { id: "e2", date: "2026-12-28", time: "19:30", title: "Livestream TikTok", tone: "violet" },
          ]}
        />

        <Accordion
          defaultOpenIds={["q1"]}
          items={[
            { id: "q1", title: "Làm sao bật chế độ mật độ gọn (.compact)?", content: "Thêm class 'compact' vào thẻ <html> hoặc khối chứa bảng." },
          ]}
        />

        <Pagination page={page} totalPages={8} totalItems={76} pageSize={10} onChange={setPage} />

        <FloatingAssistant title="Trợ lý AI" unreadCount={1}>
          <div className="space-y-3">
            <AiStepIndicator label="Đang phân tích dữ liệu chiến dịch..." active />
            <ChatMessage role="assistant" content="Tôi đã kiểm tra xong 5 bài đăng tuần này." timestamp="09:41" />
            <ChatTypingIndicator />
            <ChatComposer value={prompt} onChange={setPrompt} onSend={() => setPrompt("")} />
          </div>
        </FloatingAssistant>

        <MediaViewer
          open={viewerOpen}
          onClose={() => setViewerOpen(false)}
          items={[{ url: "https://picsum.photos/1200/800", title: "Banner chiến dịch" }]}
        />

        <Spotlight
          open={tourOpen}
          onClose={() => setTourOpen(false)}
          steps={[{ targetSelector: "main", title: "Chào mừng!", description: "Đây là khu vực làm việc chính của bạn." }]}
        />
      </div>
    </ErrorBoundary>
  );
}
```

---

## 4. Dùng với AI Coding Agent (Antigravity, Cursor, Windsurf, Claude Code…)

Khi bắt đầu tính năng mới trong repo đã gắn bộ `design-system/`, bạn chỉ cần dán đoạn hướng dẫn ngắn sau vào prompt (hoặc đưa vào file rules của dự án):

> **Quy tắc UI:** Luôn tuân thủ `DESIGN.md`. Dùng semantic tokens từ `src/styles/tokens.css` (`bg-bg`, `bg-surface`, `bg-surface-2`, `border-border`, `text-fg`, `text-fg-muted`, `bg-primary`, …), không hardcode mã hex trong JSX. Ưu tiên dùng lại các primitive có sẵn trong `src/components/ui/` (Button, Card, Input, Select, Switch, Dialog, Drawer, Dropdown, Table, StatCard, Badge, Toast…) thay vì cài thêm thư viện UI bên ngoài. Mọi số liệu dùng `tabular-nums` và phải đảm bảo tương phản tốt ở cả Light & Dark mode.

---

## 5. Khắc phục lỗi thường gặp

- **Màu Tailwind không ăn (`bg-surface`, `text-fg` không hiện):** Kiểm tra dự án đang dùng **Tailwind CSS v4** (`@import "tailwindcss";`) và `styles/tokens.css` đã được import sau `@import "tailwindcss";`.
- **Dark mode không đổi khi bấm `ThemeToggle`:** Kiểm tra file CSS có dòng `@custom-variant dark (&:where(.dark, .dark *));` trong `styles/tokens.css` và không ghi đè background bằng mã hex cứng.
- **Toast báo lỗi `useToast must be used within a <ToastProvider>`:** Đảm bảo đã bọc `<ToastProvider>` ở component cha (thường là `src/main.tsx`).
- **Chữ tiếng Việt bị mất dấu ở nút/tiêu đề nhỏ:** Không dùng `leading-none` cho chữ tiếng Việt kích thước nhỏ (`12px–14px`), hãy giữ `leading-snug` hoặc `leading-normal`.
