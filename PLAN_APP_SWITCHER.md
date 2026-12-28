# Kế hoạch triển khai: Kiến trúc App Switcher & Contextual Sidebar (1 Domain duy nhất)

> Tài liệu kế hoạch để hợp nhất nhiều web/phân hệ (như Task, Lưu trữ, Trợ lý AI...) về chung một giao diện **MTDD Design System** trên **1 domain duy nhất** (dùng URL path, **không cần tạo subdomain**).

---

## 1. Mục tiêu & Nguyên tắc thiết kế

- **1 Giao diện thống nhất:** Toàn bộ phân hệ dùng chung `AppShell`, `tokens.css` và các component trong `Web/frontend/src/components/ui/` (MTDD Design System).
- **1 Domain duy nhất (Path-based Routing):** Điều hướng qua đường dẫn URL (`/overview`, `/task/*`, `/storage/*`, `/ai/*`, `/settings/*`), hoạt động bình thường trên `localhost` / `127.0.0.1` hoặc 1 domain chính duy nhất.
- **Không lồng 2 Sidebar:** Sử dụng **Contextual Sidebar + App Switcher**:
  - Ở màn hình chung: Sidebar hiện danh sách các phân hệ chính.
  - Khi bước vào một phân hệ có nhiều trang con (như **Task / Dự án**): Sidebar tự chuyển sang bộ menu con của phân hệ đó, kèm nút **App Switcher** ở đầu sidebar để chuyển nhanh sang phân hệ khác hoặc quay về trang chủ MTDD.
- **Giữ nguyên trải nghiệm thu gọn (`collapsed`):** Hỗ trợ thu gọn `72px` / mở rộng `252px` mượt mà cho cả App Switcher lẫn menu con của từng phân hệ.

---

## 2. Cấu trúc điều hướng & URL Path đề xuất

| Phân hệ (`appId`) | Đường dẫn gốc | Menu trên Sidebar khi đang ở phân hệ này |
| :--- | :--- | :--- |
| `home` (MTDD Tổng quan) | `/overview` | Tổng quan, Dự án / Task, Lưu trữ, Trợ lý AI, Component UI |
| `task` (Quản lý Task) | `/task/*` | Tổng quan Task (`/task/overview`), Việc của tôi (`/task/my-tasks`), Bảng Kanban (`/task/kanban`), Lịch (`/task/calendar`), Báo cáo (`/task/reports`) |
| `storage` (Lưu trữ) | `/storage` | Kho lưu trữ (`/storage`), Gần đây / Đã chia sẻ *(mở rộng sau)* |
| `ai` (Trợ lý AI) | `/ai` | Trò chuyện AI (`/ai`), Lịch sử / Tài liệu *(mở rộng sau)* |
| `settings` (Cài đặt) | `/settings/*` | Thông tin cá nhân (`/settings/profile`), Quản lý tài khoản (`/settings/accounts`), Giao diện (`/settings/appearance`) |

> **Lưu ý:** Khi bấm `F5` (refresh) hoặc nút Back/Forward của trình duyệt, `App.tsx` đọc `window.location.pathname` để khôi phục đúng `appId` và trang con hiện tại.

---

## 3. Cấu trúc mã nguồn đề xuất (`Web/frontend/src/`)

```text
Web/frontend/src/
├── config/
│   └── apps.tsx                 # Khai báo tập trung các phân hệ, icon, basePath, menu con & quyền
├── components/
│   ├── ui/
│   │   ├── AppShell.tsx         # Bổ sung slot `sidebarHeader` (đặt App Switcher dưới logo)
│   │   └── ...                  # Toàn bộ component MTDD Design System hiện có
│   └── AppSwitcher.tsx          # Component chọn/chuyển phân hệ ở đầu Sidebar
├── pages/
│   ├── task/                    # Module Task (chuyển giao diện từ web Task cũ sang MTDD UI)
│   │   ├── TaskOverview.tsx
│   │   ├── TaskList.tsx
│   │   ├── TaskKanban.tsx
│   │   └── TaskReports.tsx
│   ├── Storage.tsx              # Đã có
│   ├── Settings.tsx             # Đã có
│   ├── Accounts.tsx             # Đã có
│   └── ComponentUI.tsx          # Đã có
└── App.tsx                      # Xác định `activeApp` + `activePage` từ pathname, truyền vào AppShell
```

---

## 4. Chi tiết các bước thực hiện (Checklist)

### Phase 1: Nâng cấp khung điều hướng (`AppShell` + `AppSwitcher`)
1. **Cập nhật `Web/frontend/src/components/ui/AppShell.tsx`:**
   - Thêm prop tùy chọn `sidebarHeader?: React.ReactNode` vào `AppShellProps`.
   - Render `sidebarHeader` ngay phía trên `<nav>` trong `<aside>` (có `border-b border-border` hoặc padding gọn `px-3 pt-3 pb-1`).
   - Đảm bảo tương thích trạng thái `collapsed` (`72px`).
2. **Tạo `Web/frontend/src/components/AppSwitcher.tsx`:**
   - Sử dụng `Dropdown` / `Popover` sẵn có của MTDD Design System.
   - Khi mở rộng (`252px`): Hiển thị `[Icon phân hệ] + Tên phân hệ + ChevronDown`. Bấm vào hiện danh sách các phân hệ để chuyển nhanh.
   - Khi thu gọn (`72px`): Chỉ hiện `[Icon phân hệ]` căn giữa kèm tooltip `title`.
   - Khi đang ở phân hệ con (ví dụ `task`), có thể thêm dòng `← Về MTDD Tổng quan` ở đầu danh sách.
3. **Tạo `Web/frontend/src/config/apps.tsx`:**
   - Định nghĩa mảng `APPS` với đầy đủ `id`, `label`, `basePath`, `icon`, `navItems[]`, `roles`/`permissions`.
4. **Cập nhật `Web/frontend/src/App.tsx`:**
   - Viết hàm `resolveRoute(pathname)` trả về `{ appId, pageId }`.
   - Truyền `navItems` động của `activeApp` vào `AppShell`.
   - Truyền `mobileTabItems` (tối đa 5 mục quan trọng nhất của phân hệ đang mở) cho thanh điều hướng dưới cùng trên mobile.

### Phase 2: Chuyển giao diện Web Task cũ vào MTDD
1. **Phân tích các màn hình của Web Task cũ** (`D:\AI\web_task_mtdd` hoặc source Task hiện tại):
   - Liệt kê toàn bộ page hiện có, các API mà từng page đang gọi.
2. **Kết nối Backend API:**
   - *Phương án nhanh (giữ nguyên backend Task cũ):* Cấu hình proxy `/api/task/*` sang cổng backend Task cũ (qua Vite proxy khi dev và Nginx/Express proxy khi chạy production), dùng chung cơ chế xác thực user.
   - *Phương án gộp (khuyên dùng về lâu dài):* Đưa các route API của Task vào `Web/backend/routes/task.js`, dùng chung database (PostgreSQL chia schema `auth`, `storage`, `task`... hoặc SQLite trong giai đoạn đầu).
3. **Dựng lại giao diện các page trong `src/pages/task/`:**
   - Bắt buộc dùng component của **MTDD Design System** (`Card`, `DataTable`, `Badge`, `Button`, `Dialog`, `Tabs`, `Input`, `Select`...) và biến màu trong `src/styles/tokens.css`.
   - Không mang CSS/component cũ (AntD, Astryx cũ...) sang để giữ giao diện đồng bộ 100%.

### Phase 3: Phân quyền & Hoàn thiện
1. **Phân quyền theo phân hệ (tùy chọn):**
   - Bổ sung trường danh sách phân hệ được phép truy cập cho từng user (admin luôn thấy tất cả).
   - Lọc `APPS` và `navItems` theo quyền của `user` đang đăng nhập.
2. **Kiểm tra & Đóng gói:**
   - Kiểm tra cả chế độ **Sáng / Tối**, chế độ **Thu gọn / Mở rộng Sidebar**, và màn hình **Mobile**.
   - Chạy `npm run build` (`tsc && vite build`) trong `Web/frontend` đảm bảo **0 lỗi**.
   - Cập nhật `README.md` và đẩy code mới nhất lên GitHub (`https://github.com/minhthanhhlht/mtdd_web.git`).

---

## 5. Lưu ý tuân thủ quy chuẩn dự án (`GEMINI.md`)
- Mọi giao diện mới phải tuân thủ **MTDD Design System** (tham khảo trực tiếp trang **Component UI** trong web).
- Mọi thay đổi ở `AppShell.tsx` phải giữ tương thích ngược với các trang hiện có (`Storage`, `Settings`, `ComponentUI`).
- Không tạo file rác, không hardcode màu ngoài `tokens.css`.
