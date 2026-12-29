# MTDD Project

Không gian làm việc chính của dự án **MTDD**, gồm giao diện Web (`Web/`), module AI (`AI/`), tài nguyên thiết kế (`UI_UX/`, `FONT/`) và bộ quy tắc tự động nạp cho AI Agent (`GEMINI.md`).

## Cấu trúc thư mục

- `Web/` — Ứng dụng web React 19 + TypeScript + Vite + Astryx Design System + Tailwind CSS v4.
- `AI/` — Thư mục dành cho các module AI (đang chờ triển khai).
- `UI_UX/` — Tài nguyên thiết kế UI/UX và font.
- `FONT/Be_Vietnam_Pro/` — Bộ font chữ `Be Vietnam Pro` đầy đủ 18 weight/style.
- `GEMINI.md` — File Rule tự động nạp cho Antigravity khi làm việc trong `D:\AI\MTDD`.
- `README.md` — Tài liệu tổng quan và nhật ký chi tiết các phiên chỉnh sửa.

## Chạy dự án Web (`D:\AI\MTDD\Web`)

```powershell
cd D:\AI\MTDD\Web
npm install
npm run dev      # Chạy môi trường phát triển
npm run build    # Kiểm tra TypeScript (tsc) và đóng gói production (vite build)
npm run preview  # Xem trước bản production đã build
```

---

## Lịch sử các phiên chỉnh sửa

### Phiên 1 — 2026-12-26 (00:11 – 00:43)
**Mục tiêu:** Khảo sát workspace, khởi tạo khung web với bộ logo MTDD, chuyển đổi sang giao diện Astryx chuẩn theo `D:\AI\web_task_mtdd`, và thiết lập Rule + README lưu lịch sử.

1. **Khảo sát dự án & tài nguyên:**
   - Đọc cấu trúc `D:\AI\MTDD` (`AI`, `Web`, `UI_UX`, `FONT`, `MTDD.code-workspace`, `UI_UX.code-workspace`).
   - Kiểm tra bộ logo `D:\logo\mtdd-logo-set` (wordmark SVG/PNG, icon M/T, favicon, bảng màu `#05070A`, `#00E5FF`, `#00B8D4`, `#2563EB`) và font `Be Vietnam Pro`.
2. **Khởi tạo Web ban đầu (Ant Design):**
   - Khởi tạo Vite + React 19 + TypeScript trong `D:\AI\MTDD\Web`.
   - Copy favicon vào `Web/public/`, copy logo SVG vào `Web/src/assets/logo/`, copy font `Be Vietnam Pro` vào `Web/src/assets/fonts/Be_Vietnam_Pro/`.
   - Dựng khung sidebar ban đầu bằng `antd` và kiểm tra `npm run build` pass.
3. **Thử nghiệm Astryx source-build & xử lý hiệu năng:**
   - Cài đặt `@astryxdesign/core`, `@astryxdesign/theme-neutral`, `@stylexjs/stylex`, `lucide-react`.
   - Phát hiện `astryxStylex()` ở chế độ `vite dev` biên dịch 3.491 module gây chậm/timeout lần tải đầu; chuyển sang `vite preview --port 5173 --host` để phục vụ bản `dist` tức thì (`HTTP 200`).
4. **Đồng bộ đúng giao diện UI từ `D:\AI\web_task_mtdd` (chỉ lấy UI, không lấy backend/API):**
   - Cài đặt `tailwindcss` và `@tailwindcss/vite`, cập nhật `Web/vite.config.ts` dùng `[react(), tailwindcss()]` (bỏ `astryxStylex()`).
   - Tạo/cập nhật:
     - `Web/src/astryx-themes.ts`: nạp `@astryxdesign/theme-neutral/built`, `theme.css`, `fonts.css`.
     - `Web/src/index.css`: khai báo `@layer` chuẩn Astryx + Tailwind v4, bo góc menu sidebar (`height: 40px`, `border-radius: 12px`), accent xanh dương (`#0064e0` / `#2694fe`), font `Be Vietnam Pro`.
     - `Web/src/components/ThemeModeContext.tsx`: quản lý chế độ Sáng/Tối/Hệ thống với `localStorage`.
     - `Web/src/components/Logo.tsx`: hiển thị `mtdd-wordmark-blue-light.svg` / `mtdd-wordmark-blue-dark.svg` theo theme.
     - `Web/src/components/UserChip.tsx`: chip người dùng với `Avatar`.
     - `Web/src/App.tsx`: khung `AppShell` + `SideNav` (11 mục menu, footer có `Xuất CSV`, `UserChip`, `Badge`, nút đổi Sáng/Tối, `Đăng xuất`) và card nội dung thuần UI.
     - `Web/src/main.tsx`: bọc `ThemeModeProvider` và `InternationalizationProvider` (`vi-VN`).
   - Dọn bỏ các file khung cũ (`src/layouts/MainLayout.tsx`, `src/components/BrandLogo.tsx`, `src/styles/global.css`).
   - **Kiểm tra:** `npm run build` (`tsc && vite build`) pass trong `1.82s`; `http://localhost:5173/` trả về `HTTP 200`.
5. **Thiết lập Rule tự động nạp & tài liệu:**
   - Tạo `D:\AI\MTDD\GEMINI.md` chứa bộ quy tắc lập trình React 19 + TypeScript + Vite + Tailwind v4 + Astryx + quy chuẩn logo MTDD + quy định bắt buộc cập nhật `README.md` sau mỗi phiên.
   - Tạo `D:\AI\MTDD\README.md` để lưu tổng quan và lịch sử các phiên chỉnh sửa.

### Phiên 2 — 2026-12-26 (00:45)
**Mục tiêu:** Bỏ toàn bộ nhãn và menu thuộc nghiệp vụ "Quản lý task", giữ khung giao diện MTDD trung lập.

1. **Chỉnh sửa `Web/src/App.tsx`:**
   - Gỡ bỏ chữ `Quản lý task` cạnh logo ở header của `SideNav` (chỉ giữ logo MTDD).
   - Thay thế các mục menu quản lý task (`Đang xử lý`, `Thêm task`, `Cập nhật tiến độ`, `Checklist`, `Quản lý trạng thái`, `Quản lý data`, `Đã hoàn thành`, `Chấm công`, `Task đã xóa`) bằng các mục khung chung: `Tổng quan`, `Dự án`, `Trợ lý AI`, `Cài đặt`, `Tài khoản`.
2. **Kiểm tra:**
   - Chạy `npm run build` (`tsc && vite build`): pass trong `2.00s` (exit code `0`).
   - Preview server tại `http://localhost:5173/` tự động phục vụ bản build mới.

### Phiên 3 — 2026-12-26 (00:49)
**Mục tiêu:** Tạo Backend API chuẩn theo kiến trúc `D:\AI\web_task_mtdd` tại `D:\AI\MTDD\Backend`, chỉ tập trung vào phần tài khoản (Account & Auth).

1. **Khởi tạo & cấu hình `D:\AI\MTDD\Backend`:**
   - `Backend/package.json`: Node.js ESM (`"type": "module"`), cài đặt `express@^5.1.0` và `better-sqlite3@^13.0.0`.
   - `Backend/.env.example`: mẫu biến môi trường (`ADMIN_USERNAME`, `ADMIN_PASSWORD`, `PORT`, `DB_PATH`, `TRUST_PROXY`).
   - `Backend/schema.sql` & `Backend/db.js`: SQLite (`mtdd.db`, chế độ WAL, `foreign_keys = ON`) với 2 bảng `users` và `sessions`.
   - `Backend/auth.js`:
     - Băm mật khẩu bằng `crypto.scryptSync` + `timingSafeEqual`, chống timing attack bằng `DUMMY_HASH`.
     - Phiên đăng nhập qua cookie `HttpOnly; SameSite=Lax` (`phien_dang_nhap`), lưu token băm SHA-256 trong SQLite.
     - Giới hạn đăng nhập sai (rate limit theo IP + username và theo IP).
     - Endpoint xác thực (`/api/auth`): `GET /me`, `POST /setup`, `POST /login`, `POST /logout`, `POST /password`.
     - Endpoint quản lý tài khoản chỉ dành cho admin (`/api/users`): `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`.
   - `Backend/server.js`: Express 5 chạy cổng `6021`, khởi tạo tài khoản admin mặc định (`admin` / `admin@123`, ép đổi mật khẩu lần đầu) và endpoint `GET /api/health`.
2. **Kiểm tra:**
   - Cài đặt dependencies thành công (0 vulnerabilities).
   - Khởi chạy server tại `http://127.0.0.1:6021` và kiểm tra thực tế:
     - `GET /api/health` → `{"ok":true}`
     - `GET /api/auth/me` → `{"user":null,"needs_setup":false,"can_setup":false}`
     - `POST /api/auth/login` (tài khoản mặc định) → `200 OK` trả về thông tin user `admin` (`bat_buoc_doi_mat_khau: true`).

### Phiên 4 — 2026-12-26 (00:52)
**Mục tiêu:** Chạy gộp cả Backend API và Frontend (`Web/dist`) trên cùng một cổng `608` (`0608`) giống kiến trúc `D:\AI\web_task_mtdd`.

1. **Chỉnh sửa & Tạo mới:**
   - `Backend/server.js`: đổi cổng mặc định sang `608`, thêm fallback `404` cho `/api/*`, và cấu hình `express.static` + SPA fallback để phục vụ trực tiếp `Web/dist`.
   - `Backend/.env.example`: cập nhật `PORT=608`.
   - `Web/vite.config.ts`: thêm cấu hình `server.proxy` cho `/api` trỏ về `http://127.0.0.1:608` khi chạy dev.
   - `D:\AI\MTDD\start.bat`: script khởi động nhanh trên Windows (dừng tiến trình cũ cổng `608`, cài dependencies nếu thiếu, build `Web`, mở trình duyệt và chạy `node server.js`).
2. **Kiểm tra:**
   - Dừng 2 server rời cũ (cổng `5173` và `6021`).
   - Chạy `npm run build` trong `Web/`: pass trong `2.90s` (exit code `0`).
   - Khởi chạy server gộp tại `http://127.0.0.1:608` và kiểm tra thực tế:
     - `GET /` → `HTTP 200` (trả về giao diện `Web/dist/index.html`)
     - `GET /api/health` → `{"ok":true}`
     - `GET /api/auth/me` → `{"user":null,"needs_setup":false,"can_setup":false}`

### Phiên 5 — 2026-12-26 (00:54)
**Mục tiêu:** Đưa toàn bộ giao diện và luồng xử lý **Tài khoản & Xác thực** từ `D:\AI\web_task_mtdd` sang `D:\AI\MTDD\Web` (viết bằng TypeScript) và kết nối với Backend API trên cổng `608`.

1. **Tạo mới trong `D:\AI\MTDD\Web\src`:**
   - `api.ts`: tầng gọi `/api/auth/*` và `/api/users/*` (xử lý `401` `auth-expired` và `403` `password-required`).
   - `components/AuthContext.tsx` & `components/AuthGate.tsx`: kiểm tra phiên đăng nhập `/api/auth/me`, điều hướng tự động sang `Login`, `ForceChangePassword` hoặc giao diện chính.
   - `components/AuthLayout.tsx` & `components/PasswordField.tsx`: bố cục 2 cột cho màn hình đăng nhập/đổi mật khẩu (dùng `mtdd-wordmark-mono-white.svg`) và ô mật khẩu có nút ẩn/hiện.
   - `components/Toast.tsx` & `components/DialogContext.tsx`: thông báo toast và hộp thoại xác nhận/nhập liệu (`confirm` / `prompt`) của Astryx.
   - `components/DataTable.tsx`, `components/RowMenu.tsx`, `components/StateMessage.tsx`: bảng dữ liệu, menu thao tác dòng, trạng thái tải/lỗi.
   - `pages/Login.tsx`: màn hình đăng nhập & khởi tạo tài khoản admin đầu tiên.
   - `pages/ForceChangePassword.tsx`: màn hình ép đổi mật khẩu khi dùng mật khẩu mặc định hoặc vừa được reset.
   - `pages/Accounts.tsx`: trang **Tài khoản** gồm đổi mật khẩu cá nhân và bảng **Quản lý tài khoản** (chỉ `admin`: thêm tài khoản, đổi vai trò `user`/`admin`, đặt lại mật khẩu, xóa tài khoản).
2. **Cập nhật:**
   - `Web/src/main.tsx`: bọc ứng dụng bằng `ToastProvider`, `DialogProvider`, `AuthGate`.
   - `Web/src/App.tsx`: gắn `useAuth()` cho thông tin user, badge `admin`, nút `Đăng xuất`, và hiển thị `<Accounts />` ở mục **Tài khoản**.
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass trong `2.26s` (exit code `0`).
   - `GET http://127.0.0.1:608/` trả về `HTTP 200` với bundle mới `index-MSUvTuNu.js`.

### Phiên 6 — 2026-12-26 (00:56)
**Mục tiêu:** Tổ chức lại thư mục `D:\AI\MTDD\Web` theo đúng cấu trúc `backend/` + `frontend/` giống dự án `D:\AI\web_task_mtdd`.

1. **Di chuyển & Sắp xếp lại thư mục:**
   - Đưa toàn bộ mã nguồn frontend vào `D:\AI\MTDD\Web\frontend\`.
   - Di chuyển `D:\AI\MTDD\Backend` vào `D:\AI\MTDD\Web\backend\`.
2. **Cập nhật đường dẫn:**
   - `Web/backend/server.js`: cập nhật `DIST_DIR` trỏ tới `../frontend/dist`.
   - `D:\AI\MTDD\start.bat`: cập nhật đường dẫn `Web\backend` và `..\frontend`.
   - `D:\AI\MTDD\GEMINI.md`: cập nhật tài liệu kiến trúc theo cấu trúc `Web/frontend/` và `Web/backend/`.
3. **Kiểm tra:**
   - `npm run build` trong `Web/frontend/`: pass trong `2.56s` (exit code `0`).
   - Khởi chạy lại server tại `http://127.0.0.1:608`: `GET /` trả về `HTTP 200`, `GET /api/health` trả về `{"ok":true}`.

### Phiên 7 — 2026-12-26 (01:00)
**Mục tiêu:** Bổ sung quy định đổi mật khẩu yêu cầu ít nhất **1 ký tự viết hoa** và **1 ký tự đặc biệt** ở cả Backend và Frontend.

1. **Chỉnh sửa & Tạo mới:**
   - `Web/backend/auth.js`: cập nhật `validatePassword` (với `minLength >= 8`) kiểm tra `/[A-Z]/` và `/[^A-Za-z0-9]/`; cập nhật mật khẩu mặc định fallback trong `ensureDefaultAdmin` thành `Admin@123`.
   - `Web/backend/.env.example`: cập nhật `ADMIN_PASSWORD=Admin@123`.
   - `Web/frontend/src/utils/password-policy.ts`: tách helper dùng chung `getPasswordRules()` và `validateNewPassword()`.
   - `Web/frontend/src/pages/ForceChangePassword.tsx` & `Web/frontend/src/pages/Accounts.tsx`: tích hợp helper kiểm tra và hiển thị danh sách 5 điều kiện mật khẩu trực quan theo thời gian thực.
2. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass trong `2.10s` (exit code `0`).
   - Kiểm tra trực tiếp hàm `validatePassword` trong `Web/backend/auth.js`:
     - `abcdefgh` → `Mật khẩu phải có ít nhất 1 ký tự viết hoa`
     - `Abcdefgh` → `Mật khẩu phải có ít nhất 1 ký tự đặc biệt`
     - `Abcdefg@` → hợp lệ (`OK`)

### Phiên 8 — 2026-12-26 (01:02)
**Mục tiêu:** Thêm thanh header phía trên (`TopNav`) vào `AppShell`.

1. **Chỉnh sửa `Web/frontend/src/App.tsx`:**
   - Bổ sung `@astryxdesign/core/TopNav` truyền vào `topNav` của `AppShell`.
   - `startContent` hiển thị tên mục đang chọn; `endContent` hiển thị `UserChip`, badge `admin`, nút đổi giao diện Sáng/Tối và nút `Đăng xuất`.
2. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass trong `1.9s`–`3s` (exit code `0`).
   - Server tại `http://127.0.0.1:608` phục vụ ngay bản build mới.

### Phiên 9 — 2026-12-26 (01:05)
**Mục tiêu:** Căn giữa logo ở sidebar và sửa lỗi trùng/lệch vị trí trên thanh `TopNav`.

1. **Chỉnh sửa `Web/frontend/src/App.tsx`:**
   - Thêm `justify-center` cho nút chứa `<Logo />` trong `SideNav` `header` để logo MTDD nằm chính giữa thanh sidebar.
   - Bỏ tiêu đề trang bị trùng ở `TopNav` `startContent` (vốn nằm lệch phía trên sidebar thay vì vùng nội dung) và dời cụm `UserChip`, badge `admin`, nút Sáng/Tối, nút `Đăng xuất` lên `TopNav` `endContent` (bỏ phần bị lặp ở `SideNav` `footer`).
2. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 10 — 2026-12-26 (01:07)
**Mục tiêu:** Tách hẳn Sidebar (full chiều cao bên trái) và Header (chỉ nằm phía trên vùng nội dung bên phải), đồng thời bổ sung nút ẩn/hiện (thu gọn/mở rộng) sidebar.

1. **Chỉnh sửa `Web/frontend/src/components/Logo.tsx`:**
   - Thêm prop `collapsed`: khi sidebar thu gọn, tự động chuyển sang icon chữ M (`mtdd-icon-M-blue.svg` / `mtdd-icon-M-dark.svg`).
2. **Chỉnh sửa `Web/frontend/src/App.tsx`:**
   - Đổi `AppShell` sang `variant="section"` và không dùng `topNav` trùm toàn màn hình nữa để sidebar đứng độc lập từ trên xuống dưới.
   - Đặt thanh `<header>` sticky riêng ở cột nội dung bên phải với đường viền phân tách rõ ràng, bên trái có nút thu gọn/mở rộng sidebar (`PanelLeftClose` / `PanelLeftOpen`), bên phải có `UserChip`, badge `admin`, nút đổi Sáng/Tối và nút `Đăng xuất`.
   - Bật `collapsible` trên `SideNav` liên kết với state `isCollapsed`.
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 11 — 2026-12-26 (23:27)
**Mục tiêu:** Tạo trang **Lưu trữ** (Google Drive NAS theo Cách 1 — Google Drive API proxy qua Backend).

1. **Backend (`D:\AI\MTDD\Web\backend`):**
   - Cài đặt `googleapis` và `multer`.
   - Tạo `Web/backend/drive.js`:
     - `GET /api/drive/status` — kiểm tra cấu hình `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`.
     - `GET /api/drive/files` — liệt kê thư mục/tệp (hỗ trợ duyệt theo `folderId` và tìm kiếm `q`).
     - `POST /api/drive/folder` — tạo thư mục mới.
     - `POST /api/drive/upload` — nhận tệp qua `multer` và stream lên Google Drive.
     - `GET /api/drive/download/:id` — stream tệp về trình duyệt (hỗ trợ `?inline=1` để xem trước).
     - `PATCH /api/drive/files/:id` — đổi tên tệp/thư mục.
     - `DELETE /api/drive/files/:id` — chuyển tệp/thư mục vào thùng rác (`trashed: true`).
   - Gắn `driveRouter` vào `/api/drive` trong `Web/backend/server.js` (yêu cầu đăng nhập `requireLogin` và `enforcePasswordChange`).
   - Cập nhật `Web/backend/.env.example` với các biến môi trường Google Drive.
2. **Frontend (`D:\AI\MTDD\Web\frontend`):**
   - `src/api.ts`: bổ sung các hàm gọi `/api/drive/*` và `uploadDriveFile`.
   - `src/pages/Storage.tsx`: trang **Lưu trữ** gồm bảng tệp/thư mục (`DataTable`), thanh điều hướng breadcrumb, tìm kiếm, tạo thư mục, upload nhiều tệp, tải xuống/xem trước, đổi tên, xóa và màn hình hướng dẫn cấu hình khi chưa điền `.env`.
   - `src/App.tsx`: thêm mục **Lưu trữ** (`HardDrive`) vào `SideNav`.
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass trong `3.26s` (exit code `0`).
   - Server chạy tại `http://127.0.0.1:608`.

### Phiên 12 — 2026-12-27 (00:05)
**Mục tiêu:** Thêm nút chuyển đổi các kiểu hiển thị danh sách trong trang **Lưu trữ** (`Storage.tsx`).

1. **Chỉnh sửa `Web/frontend/src/pages/Storage.tsx`:**
   - Thêm cụm nút chuyển đổi 3 chế độ hiển thị ngay cạnh ô tìm kiếm:
     - **Dạng bảng (`table`):** bảng chi tiết đầy đủ cột (`DataTable`).
     - **Danh sách gọn (`compact`):** hiển thị 1 dòng gọn nhẹ kèm kích thước, nút tải xuống và menu thao tác.
     - **Dạng lưới (`grid`):** hiển thị dạng thẻ lưới responsive (2–5 cột) giống Google Drive / Finder.
   - Lưu lựa chọn kiểu hiển thị vào `localStorage` (`storageViewMode`).
2. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass trong `2.13s` (exit code `0`).
   - Server cổng `608` tự động phục vụ bản build mới.

### Phiên 13 — 2026-12-27 (00:08)
**Mục tiêu:** Bổ sung tính năng tự động tính tổng dung lượng của từng thư mục trong trang **Lưu trữ** (`Web/backend/drive.js`).

1. **Chỉnh sửa `Web/backend/drive.js`:**
   - Thêm hàm `computeFolderSize()` duyệt đệ quy các tệp & thư mục con để cộng tổng dung lượng (`size`) cho từng thư mục trong `GET /api/drive/files`.
   - Thêm bộ nhớ đệm `folderSizeCache` (TTL 2 phút) và tự động xóa cache (`invalidateFolderSizeCache`) khi tạo thư mục, tải tệp lên hoặc xóa tệp/thư mục.
2. **Kiểm tra:**
   - Khởi động lại server trên cổng `608` và kiểm tra `/api/health`.

### Phiên 14 — 2026-12-27 (00:10)
**Mục tiêu:** Bổ sung tính năng chọn và **tải lên cả thư mục** (giữ nguyên cấu trúc thư mục con) trong trang **Lưu trữ**.

1. **Backend (`Web/backend/drive.js`):**
   - Thêm hàm `ensureDriveFolder()` tìm hoặc tạo thư mục con theo từng cấp từ `relativePath` khi `POST /api/drive/upload`.
2. **Frontend (`Web/frontend/src/api.ts`, `Web/frontend/src/pages/Storage.tsx`):**
   - Thêm tham số `relativePath` trong `uploadDriveFile()`.
   - Thêm nút **Tải thư mục** (`FolderUp`) gắn với `<input type="file" webkitdirectory directory />` để chọn nguyên thư mục từ máy và giữ nguyên cây thư mục con khi đẩy lên Google Drive.
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass trong `2.87s` (exit code `0`).
   - Khởi động lại server trên cổng `608`.

### Phiên 15 — 2026-12-27 (00:12)
**Mục tiêu:** Thêm hiển thị tiến trình tải lên theo thời gian thực khi upload tệp/thư mục trong trang **Lưu trữ**.

1. **Chỉnh sửa `Web/frontend/src/api.ts`:**
   - Chuyển `uploadDriveFile()` sang `XMLHttpRequest` để lắng nghe sự kiện `xhr.upload.onprogress` và gọi callback `onProgress(loaded, total)`.
2. **Chỉnh sửa `Web/frontend/src/pages/Storage.tsx`:**
   - Theo dõi tiến độ tổng thể (`currentIndex / totalCount`, tên tệp đang tải, `loadedBytes / totalBytes`) và hiển thị thanh `ProgressBar` của Astryx theo phần trăm thời gian thực.
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 16 — 2026-12-27 (00:16)
**Mục tiêu:** Hiển thị dung lượng lưu trữ tổng của Google Drive trong trang **Lưu trữ**.

1. **Backend (`Web/backend/drive.js`):**
   - Thêm endpoint `GET /api/drive/quota` gọi `drive.about.get({ fields: 'storageQuota, user' })` trả về `limit`, `usage`, `usageInDrive`, `usageInDriveTrash`, `email`.
2. **Frontend (`Web/frontend/src/api.ts`, `Web/frontend/src/pages/Storage.tsx`):**
   - Thêm `getDriveQuota()` và type `DriveQuota`.
   - Hiển thị thẻ **Dung lượng Google Drive** (email tài khoản, `Đã dùng X / Y`, và thanh `ProgressBar` phần trăm) phía trên danh sách tệp; tự cập nhật sau khi tải lên hoặc xóa tệp.
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass trong `2.97s` (exit code `0`).
   - Khởi động lại server trên cổng `608`.

### Phiên 17 — 2026-12-27 (00:22)
**Mục tiêu:** Thêm **Kéo-thả (Drag & Drop)** tệp và nguyên thư mục kèm hộp thoại xác nhận `AlertDialog` của Astryx trong trang **Lưu trữ** (tránh hộp thoại bảo mật của Chrome khi tải thư mục).

1. **Tạo mới `Web/frontend/src/utils/drop-files.ts`:**
   - Đọc đệ quy `webkitGetAsEntry()` (tệp & toàn bộ cây thư mục con) thành danh sách `{ file, relativePath }`.
2. **Chỉnh sửa `Web/frontend/src/pages/Storage.tsx`:**
   - Tách hàm `uploadItems()` dùng chung cho cả chọn tệp/thư mục và kéo-thả.
   - Thêm vùng nhận kéo-thả (`onDragOver`, `onDragLeave`, `onDrop`) kèm lớp phủ trực quan khi kéo vào.
   - Khi thả tệp/thư mục, hiển thị `AlertDialog` xác nhận số lượng tệp & tổng dung lượng trước khi upload.
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 18 — 2026-12-27 (00:24)
**Mục tiêu:** Sửa lỗi kéo-thả thư mục không nhận khi thả ở khoảng trống ngoài bảng trong trang **Lưu trữ**.

1. **Chỉnh sửa `Web/frontend/src/pages/Storage.tsx`:**
   - Gắn các sự kiện `dragenter`, `dragover` (kèm `dropEffect = 'copy'`), `dragleave`, `drop` lên toàn bộ `window` với bộ đếm `dragDepthRef` để nhận kéo-thả ở bất kỳ vị trí nào trên cửa sổ trình duyệt và không bị nhấp nháy overlay.
2. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 19 — 2026-12-27 (00:27)
**Mục tiêu:** Thêm nút **Hủy** trong lúc đang tải tệp/thư mục lên Google Drive.

1. **Chỉnh sửa `Web/frontend/src/api.ts`:**
   - Thêm tham số `signal?: AbortSignal` vào `uploadDriveFile()` để gọi `xhr.abort()` ngay lập tức khi người dùng hủy.
2. **Chỉnh sửa `Web/frontend/src/pages/Storage.tsx`:**
   - Dùng `AbortController` (`uploadAbortRef`) quản lý phiên tải lên đang chạy.
   - Thêm nút **Hủy** ngay cạnh thông tin dung lượng trên thẻ tiến trình, xử lý `AbortError` nhẹ nhàng bằng thông báo toast và cập nhật lại danh sách nếu trước đó đã tải xong một số tệp.
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 20 — 2026-12-27 (00:30)
**Mục tiêu:** Đưa nút **Cài đặt** xuống dưới **Xuất dữ liệu** ở cuối sidebar và đưa trang **Tài khoản** vào làm một tab trong **Cài đặt**.

1. **Tạo mới `Web/frontend/src/pages/Settings.tsx`:**
   - Dùng `TabList` và `Tab` của Astryx với 2 tab: **Tài khoản** (`<Accounts embedded />`) và **Giao diện** (chọn chế độ Sáng / Tối / Theo hệ thống).
2. **Chỉnh sửa `Web/frontend/src/pages/Accounts.tsx`:**
   - Thêm prop `embedded?: boolean` để ẩn tiêu đề `<h1>Tài khoản</h1>` khi nhúng trong tab của `Settings`.
3. **Chỉnh sửa `Web/frontend/src/App.tsx`:**
   - Bỏ `Cài đặt` và `Tài khoản` khỏi danh sách menu chính; đưa `Cài đặt` xuống dưới `Xuất dữ liệu` trong `SideNav` `footer`.
4. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 21 — 2026-12-27 (00:32)
**Mục tiêu:** Sửa lỗi khoảng trắng hai bên thanh tiêu đề bảng trong `DataTable.tsx`.

1. **Chỉnh sửa `Web/frontend/src/components/DataTable.tsx`:**
   - Bỏ `px-4` ở lớp bọc cuộn ngang để tiêu đề bảng (`thead`) tràn khít sát 2 mép viền bo góc của bảng.
2. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 22 — 2026-12-27 (00:36)
**Mục tiêu:** Phân quyền trang **Lưu trữ** theo mô hình thư mục riêng cho từng user, riêng `admin` xem và quản lý được toàn bộ.

1. **Backend (`Web/backend/drive.js`):**
   - Thêm `getEffectiveRootId()`:
     - `admin`: giữ nguyên gốc `GOOGLE_DRIVE_ROOT_ID` (thấy tất cả thư mục của mọi user và toàn bộ kho chung).
     - `user` thường: tự động tạo/lấy thư mục riêng theo `ten_dang_nhap` bên trong `GOOGLE_DRIVE_ROOT_ID`.
   - Thêm `isInsideRoot()` & `assertAccess()` kiểm tra cây thư mục cha trên mọi API (`files`, `folder`, `upload`, `download`, `rename`, `delete`), chặn `user` truy cập hoặc tìm kiếm tệp ngoài thư mục cá nhân (`403 Forbidden`), đồng thời không cho xóa/đổi tên chính thư mục gốc của mình.
   - `GET /api/drive/quota`: `admin` xem toàn bộ dung lượng Google Drive + email; `user` xem tổng dung lượng đã dùng trong thư mục cá nhân (ẩn email Google chủ kho).
2. **Frontend (`Web/frontend/src/api.ts`, `Web/frontend/src/pages/Storage.tsx`):**
   - Cập nhật type `DriveQuota` (`isUserFolder`) và nhãn hiển thị *"Thư mục lưu trữ cá nhân"* cho tài khoản `user`.
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass trong `2.18s` (exit code `0`).
   - Khởi động lại server trên cổng `608`.

### Phiên 23 — 2026-12-27 (00:39)
**Mục tiêu:** Thêm tính năng cho `admin` **chia hạn mức dung lượng lưu trữ** cho từng `user`.

1. **Database & Backend (`Web/backend/schema.sql`, `db.js`, `auth.js`, `drive.js`):**
   - Thêm cột `han_muc_luu_tru INTEGER` (bytes; `NULL` = không giới hạn) vào bảng `users` kèm migration tự động trong `db.js`.
   - `auth.js`: hỗ trợ `han_muc_luu_tru` trong `GET /api/users`, `POST /api/users`, `PUT /api/users/:id` và `findUserBySession`.
   - `drive.js`:
     - `GET /api/drive/quota` trả về `limit: han_muc_luu_tru` cho tài khoản `user`.
     - `POST /api/drive/upload` kiểm tra `usage + file.size > limit` và chặn upload nếu vượt hạn mức.
2. **Frontend (`Web/frontend/src/api.ts`, `Accounts.tsx`):**
   - Thêm ô nhập **Hạn mức (GB)** khi tạo tài khoản mới.
   - Thêm cột **Hạn mức** trong bảng quản lý tài khoản và thao tác **Đặt hạn mức (GB)** qua `RowMenu` + `dialog.prompt` (để trống = không giới hạn).
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass trong `4.96s` (exit code `0`).
   - Khởi động lại server trên cổng `608`.

### Phiên 24 — 2026-12-27 (00:43)
**Mục tiêu:** Sửa thanh cuộn ngang thừa trong bảng **Quản lý tài khoản** (`Accounts.tsx`).

1. **Chỉnh sửa `Web/frontend/src/pages/Accounts.tsx`:**
   - Tinh gọn độ rộng các cột (`160 + 135 + 120 + 165 + 85 + 55 = 720px`) và giảm `minWidth` từ `900` xuống `720` để bảng vừa khít màn hình desktop mà không bị hiện thanh cuộn ngang ở dưới.
2. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 25 — 2026-12-27 (00:44)
**Mục tiêu:** Căn thẳng hàng chữ tiêu đề cột đầu tiên (`Tên đăng nhập` / `Tên`) với nội dung bên dưới trong bảng Astryx.

1. **Chỉnh sửa `Web/frontend/src/index.css`:**
   - Thêm `padding-inline-start: 16px` cho `:first-child` và `padding-inline-end: 16px` cho `:last-child` của `.astryx-table-header-cell` và `.astryx-table-cell` để tiêu đề cột không bị sát mép trái mà vẫn giữ nền xám tràn khít 2 bên viền.
2. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 26 — 2026-12-27 (00:46)
**Mục tiêu:** Sửa triệt để lỗi bảng bị lệch trái và dư thanh cuộn ngang do `containerBleed` (`margin-inline: -16px`) của Astryx `Table`.

1. **Chỉnh sửa `Web/frontend/src/index.css`:**
   - Thêm `.astryx-table-scroll-wrapper { margin-inline: 0; }` trong `@layer components` để bỏ phần tràn âm `-16px` hai bên của bảng, giúp chữ cột đầu tiên cách lề trái gọn gàng, tiêu đề xám khít 2 mép và hết thanh cuộn ngang thừa.
2. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 27 — 2026-12-27 (00:51)
**Mục tiêu:** Chặn và thông báo rõ ràng nếu `admin` cấp hạn mức lưu trữ vượt quá tổng dung lượng của tài khoản Google Drive.

1. **Chỉnh sửa `Web/backend/drive.js`:**
   - Xuất hàm `getDriveStorageLimit()` lấy tổng `storageQuota.limit` của Google Drive.
2. **Chỉnh sửa `Web/backend/auth.js`:**
   - Thêm hàm `assertQuotaWithinDriveLimit()` trong `POST /api/users` và `PUT /api/users/:id`:
     - Chặn nếu hạn mức của 1 user > tổng dung lượng Google Drive.
     - Chặn nếu **tổng hạn mức đã cấp cho tất cả user** > tổng dung lượng Google Drive, kèm thông báo rõ số GB vượt.
3. **Kiểm tra:**
   - Khởi động lại server trên cổng `608` và kiểm tra `/api/health`.

### Phiên 28 — 2026-12-27 (00:55)
**Mục tiêu:** Hiển thị thông tin **hạn mức đã cấp** và **hạn mức còn lại có thể cấp** trong phần Quản lý tài khoản.

1. **Backend (`Web/backend/auth.js`):**
   - Cập nhật `GET /api/users` trả thêm `storageSummary` (`totalLimit`, `allocatedTotal`, `remaining`).
2. **Frontend (`Web/frontend/src/api.ts`, `Accounts.tsx`):**
   - Hiển thị dòng tóm tắt `Đã cấp: ... · Còn lại: ... / ...` ngay góc phải tiêu đề **Quản lý tài khoản**.
   - Hiển thị thêm gợi ý *"Còn lại tối đa cho tài khoản này: ..."* trong hộp thoại **Đặt hạn mức (GB)**.
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass trong `2.52s` (exit code `0`).
   - Khởi động lại server trên cổng `608`.

### Phiên 29 — 2026-12-27 (00:58)
**Mục tiêu:** Giữ nguyên trang và tab đang mở khi refresh (`F5`) trình duyệt.

1. **Chỉnh sửa `Web/frontend/src/App.tsx` & `Web/frontend/src/pages/Settings.tsx`:**
   - Đồng bộ `activeId` (`/overview`, `/projects`, `/storage`, `/ai`, `/settings/*`) và tab trong Cài đặt (`/settings/accounts`, `/settings/general`) với `window.location.pathname` thông qua `window.history.pushState` và sự kiện `popstate`.
   - Khi nhấn `F5` hoặc nút Back/Forward của trình duyệt, giao diện giữ đúng trang và tab hiện tại.
2. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass (exit code `0`).

### Phiên 30 — 2026-12-27 (01:01)
**Mục tiêu:** Bổ sung phần **Thông tin cá nhân (Profile)** bao gồm ảnh đại diện vào trang **Tài khoản**.

1. **Database & Backend (`Web/backend/schema.sql`, `db.js`, `auth.js`, `server.js`):**
   - Bổ sung 6 cột mới cho bảng `users` (kèm migration tự động trong `db.js`): `ho_ten`, `email`, `so_dien_thoai`, `chuc_vu`, `gioi_thieu`, `anh_dai_dien`.
   - Thêm endpoint `PUT /api/auth/profile` kiểm tra hợp lệ dữ liệu & định dạng ảnh (`PNG/JPG/WebP/GIF`, tối đa 2MB) và cập nhật `publicUser()`.
   - Tăng `express.json` limit lên `3mb` trong `server.js`.
2. **Frontend (`Web/frontend/src/api.ts`, `UserChip.tsx`, `App.tsx`, `Accounts.tsx`):**
   - Tạo thẻ `ProfileCard` đặt song song 2 cột với `ChangeOwnPassword`:
     - Chọn/xóa ảnh đại diện (tự động resize gọn tối đa 256×256px trước khi lưu).
     - Các trường: **Họ và tên**, **Chức vụ / Bộ phận**, **Email**, **Số điện thoại**, **Giới thiệu**.
   - Cập nhật `UserChip` trên thanh Header để hiển thị ảnh đại diện và họ tên (nếu có) ngay sau khi lưu.
3. **Kiểm tra:**
   - `npm run build` (`tsc && vite build`): pass trong `2.70s` (exit code `0`).
   - Khởi động lại server trên cổng `608`.

### Phiên 31 — 2026-12-27 (01:06)
**Mục tiêu:** Thiết lập quy tắc tự động đẩy code lên GitHub (`https://github.com/minhthanhhlht/mtdd_web.git`) sau mỗi phiên và đồng bộ toàn bộ mã nguồn lên repo.

1. **Cập nhật `D:\AI\MTDD\GEMINI.md`:**
   - Thêm Mục 7: bắt buộc `git add` → `git commit` → `git push` lên `https://github.com/minhthanhhlht/mtdd_web.git` sau mỗi phiên, đồng thời bảo vệ `.env`, `*.db`, `node_modules/`, `dist/`.
2. **Tạo `D:\AI\MTDD\.gitignore`:**
   - Loại trừ `node_modules/`, `**/dist/`, `**/.env`, `**/*.db*`, `.DS_Store`, `Thumbs.db`.
3. **Khởi tạo Git & Đẩy code:**
   - `git init -b main`, thêm remote `origin`, commit toàn bộ mã nguồn và push lên `main`.

### Phiên 32 — 2026-12-28 (13:07)
**Mục tiêu:** Thay thế toàn bộ giao diện cũ (`@astryxdesign/core`) bằng bộ **Clean SaaS Design System** từ `D:\AI\MTDD\UI_UX\design-system` và cập nhật Rule bắt buộc dùng bộ UI mới.

1. **Nạp bộ Design System vào `Web/frontend/src/`:**
   - Copy toàn bộ `styles/` (`index.css`, `tokens.css`, `animations.css`, tích hợp font `Be Vietnam Pro` cục bộ) và `components/ui/` (47 module UI tự viết).
2. **Chuyển đổi toàn bộ giao diện sang `components/ui`:**
   - Cập nhật `main.tsx`, `App.tsx`, `AuthGate.tsx`, `AuthLayout.tsx`, `DialogContext.tsx`, `Logo.tsx`, `PasswordField.tsx`, `RowMenu.tsx`, `StateMessage.tsx`, `UserChip.tsx`, `Login.tsx`, `ForceChangePassword.tsx`, `Accounts.tsx`, `Settings.tsx`, `Storage.tsx`.
   - Gỡ bỏ `astryx-themes.ts`, `index.css` cũ, `DataTable.tsx`, `ThemeModeContext.tsx`, `Toast.tsx` cũ và gỡ toàn bộ package `@astryxdesign/*`, `@stylexjs/*`, `antd` (giảm 230 packages, bundle JS giảm từ `1.25 MB` xuống `314 kB`).
3. **Cập nhật Rule (`D:\AI\MTDD\GEMINI.md`):**
   - Thêm Mục 3 bắt buộc mọi thiết kế mới và chỉnh sửa UI đều phải dùng `Web/frontend/src/components/ui/` và `src/styles/tokens.css` theo chuẩn `UI_UX/design-system/DESIGN.md` & `USAGE.md`, cấm dùng lại `@astryxdesign/*` hoặc `antd`.
4. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass trong `1.18s` (0 lỗi, 0 cảnh báo).
   - Commit & push lên `origin/main` (`https://github.com/minhthanhhlht/mtdd_web.git`).

### Phiên 33 — 2026-12-28 (13:14)
**Mục tiêu:** Thêm trang **Component UI** để xem trước và kiểm thử trực tiếp toàn bộ bộ component của Clean SaaS Design System.

1. **Tạo mới `Web/frontend/src/pages/ComponentUI.tsx`:**
   - Chia 4 tab tương tác: **Cơ bản & Nhãn** (`Button`, `Badge`, `Avatar`, `AvatarGroup`, `Kbd`, `CopyButton`, `Tooltip`, `Alert`), **Form & Nhập liệu** (`Input`, `Textarea`, `SearchInput`, `Select`, `DatePicker`, `Switch`, `Checkbox`, `RadioGroup`, `FilterBar`, `FileUpload`), **Dữ liệu & Phản hồi** (`StatCard`, `Progress`, `Pagination`, `Accordion`, `Skeleton`, `Table`, `EmptyState`), **Overlay & Widget** (`Dialog`, `ConfirmDialog`, `Drawer`, `Toast`, `CommandPalette`, `ChatUI`, `CalendarView`, `KanbanBoard`).
2. **Chỉnh sửa `Web/frontend/src/App.tsx`:**
   - Thêm mục **Component UI** (`/components`) vào sidebar và định tuyến trang.
3. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): kiểm tra TypeScript & bundle.
   - Commit & push lên `origin/main` (`https://github.com/minhthanhhlht/mtdd_web.git`).

### Phiên 34 — 2026-12-28 (13:19)
**Mục tiêu:** Đặt tên chính thức bộ UI mới là **MTDD Design System**.

1. **Cập nhật tên gọi đồng bộ:**
   - `GEMINI.md`, `Web/frontend/src/styles/tokens.css`, `AuthLayout.tsx`, `App.tsx`, `ComponentUI.tsx`.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): kiểm tra TypeScript & bundle.
   - Commit & push lên `origin/main`.

### Phiên 35 — 2026-12-28 (13:25)
**Mục tiêu:** Đổi icon nút Sáng/Tối (`ThemeToggle`) từ emoji màu sang icon đơn sắc `Sun`/`Moon` của `lucide-react` giống trong trang Cài đặt.

1. **Chỉnh sửa `Web/frontend/src/components/ui/ThemeToggle.tsx`:**
   - Thay `"☀️"` / `"🌙"` bằng `<Sun className="size-3.5" />` và `<Moon className="size-3.5" />`.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.

### Phiên 36 — 2026-12-28 (13:26)
**Mục tiêu:** Đổi nút Sáng/Tối (`ThemeToggle`) thành nút chỉ có icon (bỏ chữ label).

1. **Chỉnh sửa `Web/frontend/src/components/ui/ThemeToggle.tsx`:**
   - Bỏ `<span>{isDark ? "Sáng" : "Tối"}</span>`, chỉnh nút thành `size-9` cân đối kèm `title` và icon `Sun`/`Moon` (`size-4`).
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.

### Phiên 37 — 2026-12-28 (13:30)
**Mục tiêu:** Đổi màu nền mục đang chọn ở sidebar sang màu xanh dương (`bg-primary text-primary-fg`).

1. **Chỉnh sửa `Web/frontend/src/components/ui/AppShell.tsx` & `Web/frontend/src/App.tsx`:**
   - Thay `bg-primary-soft text-primary-soft-fg` bằng `bg-primary text-primary-fg shadow-sm` cho mục đang active ở menu chính và nút `Cài đặt` ở footer sidebar.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.

### Phiên 38 — 2026-12-28 (13:32)
**Mục tiêu:** Đổi màu nền mục đang chọn trên sidebar sang xanh dương nhạt (`--info-soft` / `--info-fg`) giống thẻ `Alert tone="info"`.

1. **Chỉnh sửa `Web/frontend/src/components/ui/AppShell.tsx` & `Web/frontend/src/App.tsx`:**
   - Dùng `bg-[var(--info-soft)] text-[var(--info-fg)]` cho mục active trên sidebar và nút `Cài đặt`.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.

### Phiên 39 — 2026-12-28 (13:34)
**Mục tiêu:** Thêm nút thu gọn / mở rộng sidebar (`collapsed`) vào `AppShell` và `App.tsx`.

1. **Chỉnh sửa `Web/frontend/src/components/ui/AppShell.tsx`:**
   - Thêm prop `collapsed?: boolean` (chiều rộng `72px` khi thu gọn, `252px` khi mở rộng, transition mượt, ẩn chữ và giữ icon + tooltip `title`).
2. **Chỉnh sửa `Web/frontend/src/App.tsx`:**
   - Thêm nút `PanelLeftClose` / `PanelLeftOpen` ở góc trái thanh `topbarLeft` để ẩn/hiện chữ sidebar; khi thu gọn tự động chuyển `Logo` sang icon chữ `M`.
3. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.


### Phiên 40 — 2026-12-28 (13:37)
**Mục tiêu:** Tối ưu animation thu gọn/mở rộng sidebar hết giật và không bị độ trễ.

1. **Chỉnh sửa `Web/frontend/src/components/ui/AppShell.tsx` & `Web/frontend/src/App.tsx`:**
   - Chuyển desktop `<aside>` từ `lg:fixed` + `lg:pl-[...]` sang `lg:sticky lg:top-0 lg:h-screen shrink-0` trong flex container để bỏ `transition-[padding]` gây reflow toàn trang và đồng bộ 100% khung hình với vùng nội dung chính.
   - Dùng `ease-[cubic-bezier(0.22,1,0.36,1)]` (`duration-200`) + `will-change-[width]`, giữ cố định `px-4` để icon đứng yên tâm `72px` không nhảy vị trí và fade mượt chữ bằng `transition-opacity`.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.


### Phiên 41 — 2026-12-28 (13:39)
**Mục tiêu:** Chuyển nút thu gọn / mở rộng sidebar từ topbar vào trong sidebar.

1. **Chỉnh sửa `Web/frontend/src/App.tsx`:**
   - Gỡ nút toggle khỏi `topbarLeft` (chỉ giữ tiêu đề trang hiện tại).
   - Đặt nút thu gọn / mở rộng (`PanelLeftClose` / `PanelLeftOpen` + nhãn `"Thu gọn"`) vào `sidebarFooter` ngay dưới `Cài đặt`, giữ nguyên vị trí cố định khi đóng/mở.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.


### Phiên 42 — 2026-12-28 (14:06)
**Mục tiêu:** Lập tài liệu kế hoạch chi tiết triển khai kiến trúc **App Switcher + Contextual Sidebar** trên 1 domain duy nhất.

1. **Tạo mới `PLAN_APP_SWITCHER.md`:**
   - Mô tả chi tiết cấu trúc URL path (`/overview`, `/task/*`, `/storage`, `/ai`, `/settings/*`) không cần tạo subdomain.
   - Thiết kế `AppSwitcher` + slot `sidebarHeader` trong `AppShell.tsx`, cấu hình phân hệ `src/config/apps.tsx`, lộ trình chuyển giao diện web Task cũ sang MTDD Design System và phương án kết nối backend/phân quyền.
2. **Đẩy GitHub:**
   - Commit & push lên `origin/main`.


### Phiên 43 — 2026-12-28 (14:20)
**Mục tiêu:** Chuyển đổi toàn bộ giao diện từ `D:\AI\web_task_mtdd` sang **MTDD Design System** và tích hợp vào MTDD Web theo kiến trúc **App Switcher + Contextual Sidebar** (`PLAN_APP_SWITCHER.md`).

1. **Tích hợp Backend (`Web/backend/`):**
   - Bổ sung vào `schema.sql` toàn bộ bảng Task, Checklist, Vấn đề (`issues`), Tiến độ (`progress_log`), Trạng thái (`task_statuses`), Danh mục (`data_items`), Nhật ký (`task_history`), Chấm công (`cham_cong`, `ngay_nghi`, `api_keys`).
   - Thêm `taskStore.js`, `tasksRouter.js`, `attendance.js`, `backups.js`, `seed.js`, `noteHtml.js`; bổ sung `enforceTaskRoles`, `getOwnerScope`, `assertTaskAccess` trong `auth.js`; gộp vào `server.js` trên cổng `608`.
2. **Dựng App Switcher & Contextual Sidebar (`Web/frontend/`):**
   - Thêm slot `sidebarHeader` vào `src/components/ui/AppShell.tsx`.
   - Tạo `src/config/apps.tsx` và `src/components/AppSwitcher.tsx` (điều hướng theo URL path `/overview`, `/task/*`, `/storage`, `/ai`, `/components`, `/settings/*`, không cần tạo subdomain).
   - Cập nhật `src/App.tsx` hỗ trợ chuyển đổi mượt mà giữa **MTDD Workspace** và **Quản lý Task** (kèm badge nhắc cập nhật tiến độ cuối ngày).
3. **Chuyển đổi 100% UI Task sang MTDD Design System:**
   - Tạo bộ API/helpers TypeScript trong `src/api.ts` và `src/task/` (`constants.ts`, `noteHtml.ts`, `reportStatus.ts`, `useReportSummary.ts`, `useDataItems.ts`, `usePageSize.ts`).
   - Chuyển đổi toàn bộ components (`TaskForm`, `RichNoteEditor`, `ChecklistBox`, `IssueForm`, `IssueRow`, `TaskHistory`, `PicTransfer`, `StatusBadge`, `StatusContext`, `PwireLink`, `AttendanceCalendar`, `ApiKeysPanel`) và 9 trang Task (`TaskListPage`, `TaskNewPage`, `TaskDetailPage`, `EndOfDayPage`, `ChecklistPage`, `AttendancePage`, `StatusManagerPage`, `DataManagerPage`, `DeletedTasksPage`, `TaskSettingsPage`).
4. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi, 2342 modules).
   - `node --check` toàn bộ file backend: pass; test CRUD `taskStore` (18 trạng thái, 11 checklist mẫu, tạo/sửa/EOD/vấn đề/xóa mềm/khôi phục/xóa vĩnh viễn): pass.
   - Khởi động lại server trên cổng `608`; commit & push lên `origin/main`.


### Phiên 44 — 2026-12-28 (14:25)
**Mục tiêu:** Sửa lỗi trang Chấm công (`/task/attendance`) không khớp cấu trúc JSON từ `/api/attendance/summary` và `/api/api-keys/all`.

1. **Chỉnh sửa `Web/frontend/src/api.ts`, `AttendancePage.tsx`, `AttendanceCalendar.tsx`, `ApiKeysPanel.tsx`:**
   - Sửa `getAttendanceSummary` đọc `res.items` (thay vì `res.days`), dùng đúng các trường `tong_phut` và `nghi` từ backend `attendance.js`.
   - Sửa `ApiKeysPanel.tsx` hiển thị `item.chu_so_huu` từ `/api/api-keys/all`.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.


### Phiên 45 — 2026-12-28 (14:43)
**Mục tiêu:** Nâng cấp giao diện & tính năng trang Chấm công (`/task/attendance`) đầy đủ 100% như `web_task_mtdd` trên **MTDD Design System**.

1. **Chỉnh sửa `AttendanceCalendar.tsx`, `AttendancePage.tsx`, `api.ts`:**
   - Hiển thị đầy đủ 5 trạng thái màu trên lịch tháng (`Đủ 8 giờ`, `Vào muộn sau 08:30`, `Chưa đủ 8 giờ`, `Hôm nay đang bù giờ`, `Nghỉ cả ngày`), tổng kết tháng (`X ngày đạt quy định · Y ngày chưa đạt · Tổng Z giờ`), giờ vào đầu – ra cuối, số lần vào, dư/thiếu phút, dự kiến giờ ra về, cảnh báo vào muộn, tooltip chi tiết từng lượt vào/ra và thẻ tóm tắt ngày đang chọn.
   - Bổ sung lọc bảng lượt vào/ra tự động theo ngày đang chọn trên lịch + nút *Xem cả tháng* và confirm xóa ngày nghỉ.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.


### Phiên 46 — 2026-12-28 (14:52)
**Mục tiêu:** Căn đều 100% kích thước các ô ngày (có dữ liệu và ô trống) trên lịch Chấm công.

1. **Chỉnh sửa `Web/frontend/src/components/ui/Tooltip.tsx` & `Web/frontend/src/task/components/AttendanceCalendar.tsx`:**
   - Thêm prop `className` cho `Tooltip` để wrapper `DayCell` kéo giãn hết `w-full h-full` của ô Grid.
   - Tách hàng tiêu đề thứ riêng và áp dụng `md:auto-rows-fr` + `h-full` cho toàn bộ các ô ngày, giúp mọi ô có chiều cao và chiều rộng bằng nhau hoàn toàn.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Kiểm tra thực tế bằng Playwright trên tài khoản `admin`: 35/35 ô lịch đều nhau (`148px × 171px`).
   - Commit & push lên `origin/main`.


### Phiên 47 — 2026-12-28 (14:59)
**Mục tiêu:** Làm dịu tông màu các ô ngày trên lịch Chấm công cho nhẹ nhàng, dễ nhìn hơn.

1. **Chỉnh sửa `Web/frontend/src/task/components/AttendanceCalendar.tsx`:**
   - Chuyển phần đầu (`head`) và thân (`body`) của các ô ngày sang tông màu pastel/soft (`--success-soft`, `--danger-soft`, `--warning-soft`, `--info-soft`) dịu mắt hơn thay cho nền màu đặc đậm.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.


### Phiên 48 — 2026-12-28 (15:04)
**Mục tiêu:** Đồng bộ màu viền của từng ô ngày trên lịch Chấm công theo đúng tông màu của ô đó.

1. **Chỉnh sửa `Web/frontend/src/task/components/AttendanceCalendar.tsx`:**
   - Thêm thuộc tính `border` và `ring` cùng tông màu (`success`, `danger`, `warning`, `info`, `border-strong`) cho từng trạng thái trong `TONES`, thay cho viền xám/ring xanh dương cố định.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.


### Phiên 49 — 2026-12-28 (15:11)
**Mục tiêu:** Chỉ hiển thị thẻ chi tiết ngày đang chọn bên dưới lịch Chấm công trên màn hình điện thoại (`md:hidden`).

1. **Chỉnh sửa `Web/frontend/src/task/components/AttendanceCalendar.tsx`:**
   - Thêm `md:hidden` cho khối chi tiết ngày đang chọn bên dưới lịch để ẩn trên máy tính (nơi ô lịch đã hiển thị đầy đủ) và chỉ hiện khi màn hình hẹp.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.


### Phiên 50 — 2026-12-28 (15:18)
**Mục tiêu:** Rà soát và hoàn thiện 100% tính năng cho trang **Checklist** và **Cập nhật tiến độ cuối ngày (EOD)** giống `web_task_mtdd` trên **MTDD Design System**.

1. **Nâng cấp `Web/frontend/src/pages/task/ChecklistPage.tsx`:**
   - Bổ sung 2 tab chuẩn: **Mẫu checklist** (chỉ admin: thêm/sửa/xóa/di chuyển/hoàn tác/lưu mẫu + **Áp dụng mẫu ghi đè** cho `Tất cả task chưa hoàn thành` hoặc `Chọn task cụ thể`) và **Tổng hợp theo task** (lọc trạng thái, chuyển `Đang xử lý / Đã hoàn thành`, bố cục 2 cột `lg:grid-cols-2`, chọn số dòng/trang).
2. **Nâng cấp `Web/frontend/src/pages/task/EndOfDayPage.tsx`:**
   - Bổ sung lọc *Chỉ hiện task chưa cập nhật hôm nay*, nút **Không đổi tất cả** cho các task chưa cập nhật trên trang, tìm kiếm và phân trang.
3. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Kiểm tra trực tiếp bằng Playwright trên `/task/checklist` và `/task/eod`: 0 lỗi console, 0 lỗi API.
   - Commit & push lên `origin/main`.


### Phiên 51 — 2026-12-28 (22:50)
**Mục tiêu:** Đổi màu nền mục đang chọn trên sidebar sang xanh dương (blue) nhạt (`--primary-soft`).

1. **Chỉnh sửa `Web/frontend/src/components/ui/AppShell.tsx` & `Web/frontend/src/App.tsx`:**
   - Thay `bg-[var(--info-soft)] text-[var(--info-fg)]` bằng `bg-primary-soft text-primary-soft-fg` (`#e7edff` / `#10327a` ở chế độ sáng).
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.


### Phiên 52 — 2026-12-28 (22:58)
**Mục tiêu:** Làm nhạt hơn nữa màu nền mục đang chọn trên sidebar (`bg-primary/[0.08] text-primary`).

1. **Chỉnh sửa `Web/frontend/src/components/ui/AppShell.tsx` & `Web/frontend/src/App.tsx`:**
   - Chuyển trạng thái active từ `bg-primary-soft text-primary-soft-fg` sang `bg-primary/[0.08] text-primary` để nền xanh dương thật nhẹ, dịu mắt hơn.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Commit & push lên `origin/main`.


### Phiên 53 — 2026-12-28 (23:18)
**Mục tiêu:** Thêm rule kiểm tra Chrome DevTools MCP vào `GEMINI.md`, chuyển đổi 100% UI của `D:\AI\wifi_hostpost_web_new_ui` sang **MTDD Design System** và tích hợp vào MTDD Web theo kiến trúc **App Switcher**.

1. **Cập nhật Rule (`GEMINI.md`):**
   - Bổ sung quy tắc bắt buộc test giao diện qua **Chrome DevTools MCP** sau mỗi phiên chỉnh sửa.
2. **Tích hợp Backend (`Web/backend/wifi/` & `server.js`):**
   - Cài đặt `basic-ftp` và `dotenv`.
   - Chuyển đổi `wifi_hostpost_web_new_ui/backend/server.js` thành `wifi/wifiRouter.js` mount tại `/api/wifi/*`, dùng chung xác thực cookie & phân quyền của MTDD; copy `proxmox-client.js`, `hass-client.js`, `mock-proxmox.js`, `mock-hass.js` và `data/*.json`; nạp biến môi trường `MTIK_*`, `PROXMOX_*`, `HASS_*` vào `.env`.
3. **Chuyển đổi 100% UI sang MTDD Design System (`Web/frontend/src/`):**
   - Cập nhật `src/config/apps.tsx` & `src/App.tsx` thêm phân hệ **Hạ tầng & WiFi** (`/wifi/*`) trong `AppSwitcher`.
   - Tạo `src/wifi/api.ts`, `src/wifi/format.ts`, `src/wifi/useEventSource.ts` và 12 trang giao diện mới trong `src/pages/wifi/` (`WifiSystemPerformancePage`, `WifiDashboardPage`, `WifiUsersPage`, `WifiProfilesPage`, `WifiSessionsPage`, `WifiStaticIpPage`, `WifiIpamPage`, `WifiProxmoxPage`, `WifiProxmoxGuestsPage`, `WifiHassPage`, `WifiSmartHomePage`, `WifiSettingsPage`).
4. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi, 2357 modules).
   - Kiểm tra trên trình duyệt qua Playwright MCP (do `chrome-devtools` MCP bị `ECONNREFUSED 127.0.0.1:9222`): 13/13 trang WiFi + AppSwitcher hoạt động bình thường, `0` lỗi console, `0` lỗi API 500.
   - Commit & push lên `origin/main`.


### Phiên 54 — 2026-12-28 (23:20)
**Mục tiêu:** Sửa lỗi nạp `.env` muộn khiến phân hệ Hạ tầng & WiFi không kết nối được RouterOS/Proxmox khi khởi động.

1. **Tạo `Web/backend/loadEnv.js` & cập nhật `Web/backend/server.js`:**
   - Import `./loadEnv.js` ở dòng đầu tiên của `server.js` (trước mọi `import` khác) để `MTIK_*`, `PROXMOX_*`, `HASS_*` trong `.env` có hiệu lực ngay lúc `wifiRouter.js` khởi tạo.
2. **Kiểm tra & Đẩy GitHub:**
   - Khởi động lại server trên cổng `608` và kiểm tra thực tế trên trình duyệt: MikroTik `192.168.20.1` (`hEX`, 13 cổng mạng, CPU `8%`), Proxmox (`5` guests) kết nối thành công.
   - Commit & push lên `origin/main`.


### Phiên 55 — 2026-12-28 (23:25)
**Mục tiêu:** Chuyển các thẻ chỉ số hiệu năng (CPU, RAM, RX, TX) trên phân hệ Hạ tầng & WiFi sang dạng **card kèm biểu đồ đường real-time**.

1. **Tạo `Web/frontend/src/wifi/MetricChartCard.tsx`:**
   - Card hiển thị chỉ số + biểu đồ SVG Area/Line theo chuỗi 30 điểm real-time dùng biến màu chuẩn MTDD Design System (`--primary`, `--info`, `--success`, `--warning`).
2. **Cập nhật `WifiSystemPerformancePage.tsx`, `WifiProxmoxPage.tsx`, `WifiHassPage.tsx`:**
   - Lưu lịch sử 30 điểm từ SSE stream cho CPU, RAM, RX, TX và hiển thị bằng `MetricChartCard`.
3. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Kiểm tra trực tiếp trên trình duyệt: các biểu đồ SVG real-time hiển thị đầy đủ trên cả 3 trang, `0` lỗi console.
   - Commit & push lên `origin/main`.


### Phiên 56 — 2026-12-28 (23:28)
**Mục tiêu:** Sửa đọc đúng thông số `telemetry` của Home Assistant OS và bổ sung trạng thái kết nối cho cả MikroTik, Proxmox VE và HASS.

1. **Chỉnh sửa `WifiHassPage.tsx`:**
   - Đọc đúng `telemetry.cpu.usagePercent`, `telemetry.memory.percentage`, `telemetry.disk.percentage`, `telemetry.network.rxMbps`/`txMbps`, `host.coreVersion`, `host.uptimeSeconds` và hiển thị biểu đồ `MetricChartCard` real-time.
   - Thêm badge trạng thái kết nối HASS trên header.
2. **Chỉnh sửa `WifiProxmoxPage.tsx`, `WifiSystemPerformancePage.tsx`, `WifiSettingsPage.tsx`:**
   - Thêm badge trạng thái kết nối trên header của Proxmox & MikroTik.
   - Nâng cấp card trạng thái kết nối trong `WifiSettingsPage.tsx` hiển thị đồng thời cả **MikroTik RouterOS**, **Proxmox VE** và **Home Assistant OS**.
3. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Kiểm tra trực tiếp bằng Playwright: `Đã kết nối HASS`, `Đã kết nối Proxmox`, `Đã kết nối MikroTik` đều hiển thị và HASS trả đúng CPU/RAM/Disk/Network (`0` lỗi console).
   - Commit & push lên `origin/main`.


### Phiên 57 — 2026-12-28 (23:31)
**Mục tiêu:** Sửa khớp 100% tên trường dữ liệu Proxmox VE thực tế trên `WifiProxmoxPage.tsx`.

1. **Chỉnh sửa `Web/frontend/src/pages/wifi/WifiProxmoxPage.tsx`:**
   - Đọc đúng `node.node`, `node.uptimeSeconds`, `node.rootFs`, `node.swap`, `node.cpuModel`, `node.cores`/`threads`, `node.loadAverage`, `node.sensors` (nhiệt độ CPU, quạt) và `g.cpuUsage * 100` cho từng VM/LXC.
2. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Kiểm tra trực tiếp bằng Playwright trên `/wifi/proxmox`: hiển thị đầy đủ Node `mtdd`, Xeon E5-2696 v3, Rootfs `20.2%`, Swap `43.6%`, `0` lỗi console.
   - Commit & push lên `origin/main`.


### Phiên 58 — 2026-12-28 (23:55)
**Mục tiêu:** Chuyển đổi 100% cơ sở dữ liệu backend MTDD từ SQLite (`better-sqlite3` / `mtdd.db`) sang PostgreSQL 14.25 trên Proxmox LXC 105 (`192.168.20.28:2410`).

1. **Hạ tầng & Schema PostgreSQL:**
   - Cài đặt `pg` trong `Web/backend`, thêm `DATABASE_URL` vào `.env` / `.env.example`.
   - Tạo `Web/backend/schema.pg.sql` cho toàn bộ 13 bảng (`users`, `sessions`, `tasks`, `checklist_items`, `issues`, `progress_log`, `checklist_templates`, `task_statuses`, `data_items`, `task_history`, `cham_cong`, `api_keys`, `ngay_nghi`) và các index duy nhất không phân biệt hoa thường.
   - Viết lại `Web/backend/db.js` sử dụng `pg.Pool`, `AsyncLocalStorage` cho `withTransaction`, `query`, `queryAll`, `queryOne`, `initDb`.
2. **Di chuyển dữ liệu & Chuyển đổi module backend:**
   - Tạo và chạy `Web/backend/migrate-sqlite-to-pg.js` (`MIGRATION_COMPLETED_SUCCESSFULLY`), đối chiếu số bản ghi khớp 1:1 giữa SQLite và PostgreSQL.
   - Chuyển đổi `auth.js`, `attendance.js`, `taskStore.js`, `tasksRouter.js`, `drive.js`, `backups.js`, `seed.js`, `server.js` sang `async/await` với `pg`.
3. **Kiểm tra & Đẩy GitHub:**
   - `node --check` pass toàn bộ module backend.
   - `GET /api/health` trả về `{"ok":true,"db":"postgresql"}`.
   - Kiểm tra trực tiếp bằng Playwright qua đăng nhập `admin`, `/overview`, `/storage`, `/settings/accounts`, `/task`, `/task/attendance`, `/wifi/performance`, `/wifi/proxmox`, `/wifi/hass`: hiển thị đầy đủ, `0` lỗi API 5xx, `0` lỗi trang.
   - Commit & push lên `origin/main`.


### Phiên 59 — 2026-12-29 (00:05)
**Mục tiêu:** Tạo trang **Quản lý IP** ngoài sidebar chính của MTDD Workspace, lưu trữ trên PostgreSQL với đầy đủ dữ liệu từ bảng quy hoạch & sổ quản lý IP chi tiết.

1. **Backend & PostgreSQL:**
   - Bổ sung 2 bảng `ip_partitions` và `ip_records` vào `Web/backend/schema.pg.sql`.
   - Tạo `Web/backend/ipam.js` với `ensureIpamDefaults()` (tự động nạp 6 phân vùng và 24 bản ghi IP từ bảng quy hoạch) cùng API CRUD `/api/ipam/partitions` và `/api/ipam/records`, gắn vào `Web/backend/server.js`.
2. **Frontend (MTDD Design System):**
   - Tạo `Web/frontend/src/pages/IpManagerPage.tsx` gồm 2 tab: **Sổ Quản Lý IP Chi Tiết** (tìm kiếm, lọc theo phân vùng/trạng thái, thêm/sửa/xóa, xuất CSV) và **Tổng Quan Phân Vùng** (CRUD phân vùng + lưu ý cấu hình Router).
   - Gắn mục **Quản lý IP** (`/ip-manager`) vào sidebar chính trong `Web/frontend/src/config/apps.tsx` và `Web/frontend/src/App.tsx`.
3. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Kiểm tra trực tiếp bằng Playwright trên `/ip-manager`: hiển thị đầy đủ 24 bản ghi IP, 6 phân vùng, test CRUD `201/200/200`, `0` lỗi console/API.
   - Commit & push lên `origin/main`.


### Phiên 60 — 2026-12-29 (00:12)
**Mục tiêu:** Rà soát toàn bộ danh sách dạng bảng trong hệ thống và bổ sung phân trang đồng bộ bằng MTDD Design System.

1. **Hook phân trang dùng chung:**
   - Tạo `Web/frontend/src/components/ui/usePagination.ts` (tự động giới hạn trang hợp lệ khi lọc/xóa dữ liệu) và export từ `Web/frontend/src/components/ui/index.ts`.
2. **Bổ sung `<Pagination />` cho toàn bộ các bảng còn thiếu:**
   - **Workspace chính:** `IpManagerPage.tsx` (2 bảng), `Storage.tsx`, `Accounts.tsx`.
   - **Quản lý Task:** `DataManagerPage.tsx`, `StatusManagerPage.tsx`, `TaskDetailPage.tsx`, `TaskSettingsPage.tsx`, `ApiKeysPanel.tsx`.
   - **Hạ tầng & WiFi:** `WifiDashboardPage.tsx`, `WifiIpamPage.tsx`, `WifiProfilesPage.tsx`, `WifiUsersPage.tsx`, `WifiSessionsPage.tsx` (3 bảng), `WifiStaticIpPage.tsx`, `WifiProxmoxGuestsPage.tsx`, `WifiProxmoxPage.tsx` (2 bảng), `WifiHassPage.tsx`, `WifiSystemPerformancePage.tsx`, `WifiSettingsPage.tsx`.
3. **Kiểm tra & Đẩy GitHub:**
   - `npm run build` (`tsc && vite build`): pass (0 lỗi).
   - Kiểm tra trực tiếp bằng Playwright trên `/ip-manager`, `/task/statuses`, `/wifi/proxmox`, `/wifi/performance`, `/storage`, `/settings/accounts`: phân trang chuyển trang chính xác, `0` lỗi console/API.
   - Commit & push lên `origin/main`.


### Phiên 61 — 2026-12-29 (00:15)
**Mục tiêu:** Chuẩn bị `Dockerfile` và cấu hình triển khai lên Coolify (`192.168.20.24:8001`).

1. **Docker & Cleanup:**
   - Tạo `Dockerfile` (multi-stage `node:22-alpine`: build `Web/frontend` rồi chạy `Web/backend/server.js` cổng `608`) và `.dockerignore`.
   - Gỡ `better-sqlite3` khỏi `Web/backend/package.json` và cập nhật `package-lock.json` để build Docker gọn nhẹ trên Alpine.
2. **Đẩy GitHub:**
   - Commit & push lên `origin/main` để Coolify kéo source trực tiếp từ GitHub.


### Phiên 62 — 2026-12-29 (00:22)
**Mục tiêu:** Bổ sung đầy đủ khối **Kết nối từ bên ngoài (API)** giống 100% `web_task_mtdd` sang cả trang **Sao lưu & Mẫu (`/task/settings`)** và **Chấm công (`/task/attendance`)**.

1. **Nâng cấp `Web/frontend/src/task/components/ApiKeysPanel.tsx`:**
   - Đổi tiêu đề thành **Kết nối từ bên ngoài (API)**, bổ sung ô tìm kiếm key, nút ẩn/hiện khóa đầy đủ (cho admin), cột `Chủ key`, `Tạo lúc`, `Dùng lần cuối`.
   - Bổ sung hộp hướng dẫn **Cách gọi** chi tiết kèm endpoint `/api/external/attendance`, nút sao chép, mô tả JSON body (`loai`, `thoi_gian`, `ghi_chu`), `/vao`, `/ra`, `/toggle`, `/status` và ví dụ `curl`.
2. **Gắn vào `TaskSettingsPage.tsx`:**
   - Hiển thị `<ApiKeysPanel isAdmin={isAdmin} />` tại `/task/settings` (giống vị trí gốc bên `web_task_mtdd`) song song với `/task/attendance`.
3. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` pass (`0` lỗi); kiểm tra Playwright trên `/task/settings` hiển thị đầy đủ, `0` lỗi console/API.
   - Commit, push lên `origin/main` và kích hoạt deploy lại trên Coolify (`tpjszp8bvwjqqdoz49puu5qf`).


### Phiên 63 — 2026-12-29 (00:25)
**Mục tiêu:** Cố định endpoint **Kết nối từ bên ngoài (API)** sang domain `https://mtdd.io.vn`.

1. **Chỉnh sửa `Web/frontend/src/task/components/ApiKeysPanel.tsx`:**
   - Đổi `endpoint` sang `https://mtdd.io.vn/api/external/attendance` thay cho `window.location.origin` để luôn hiển thị đúng domain chính thức dù đang truy cập qua IP nội bộ.
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` pass (`0` lỗi).
   - Commit, push lên `origin/main` và deploy lại trên Coolify (`tpjszp8bvwjqqdoz49puu5qf`).


### Phiên 64 — 2026-12-29 (00:27)
**Mục tiêu:** Bổ sung quy tắc bắt buộc tự động deploy lên Coolify và test trực tiếp trên `https://mtdd.io.vn/` sau mỗi phiên.

1. **Cập nhật `GEMINI.md`:**
   - Cập nhật mục Backend sang PostgreSQL (`pg`).
   - Thêm **Mục 9**: quy tắc bắt buộc tự động deploy lên Coolify (`tpjszp8bvwjqqdoz49puu5qf`) và test trực tiếp trên `https://mtdd.io.vn/` sau mỗi phiên.
2. **Bảo mật:**
   - Lưu `COOLIFY_API_TOKEN` vào `Web/backend/.env` (đã gitignore).
3. **Kiểm tra, GitHub & Coolify:**
   - Commit `GEMINI.md` & `README.md`, push lên `origin/main`, deploy lên Coolify và kiểm tra trên `https://mtdd.io.vn/`.


### Phiên 65 — 2026-12-29 (00:28)
**Mục tiêu:** Chuẩn hóa quy trình bắt buộc cuối mỗi phiên trong `GEMINI.md`: Build local trước → Push GitHub & Deploy Coolify → Test trực tiếp trên `https://mtdd.io.vn/`.

1. **Cập nhật `GEMINI.md` (Mục 9):** Ghi rõ thứ tự 3 bước bắt buộc sau mỗi phiên chỉnh sửa.
2. **Kiểm tra, GitHub & Coolify:** `npm run build` local pass (`0` lỗi), commit & push lên `origin/main`, deploy lên Coolify và xác minh trên `https://mtdd.io.vn/`.


### Phiên 66 — 2026-12-29 (00:34)
**Mục tiêu:** Sửa lỗi lệch múi giờ UTC khi chấm công trong container Docker (`node:22-alpine`).

1. **Chỉnh sửa `Web/backend/attendance.js`:**
   - Hàm `normalizeTime` luôn quy đổi mốc thời gian có múi giờ về `UTC+7` (`Asia/Ho_Chi_Minh`) bằng `getUTC*` thay vì phụ thuộc `TZ` của hệ điều hành.
2. **Chỉnh sửa `Dockerfile`:**
   - Cài `tzdata` và thiết lập `ENV TZ=Asia/Ho_Chi_Minh` cho container production.
3. **Kiểm tra, GitHub & Coolify:**
   - `node --check attendance.js` & `npm run build` pass, push lên `origin/main`, deploy lên Coolify và kiểm tra trên `https://mtdd.io.vn/`.


### Phiên 67 — 2026-12-29 (00:40)
**Mục tiêu:** Chuyển nốt 3 file JSON của phân hệ WiFi (`sessions.json`, `settings.json`, `ip-plan.json`) sang PostgreSQL để toàn bộ dữ liệu ứng dụng đều lưu tập trung trên PostgreSQL.

1. **PostgreSQL & `wifiRouter.js`:**
   - Thêm 2 bảng `wifi_settings` và `wifi_ipam` vào `Web/backend/schema.pg.sql`.
   - Loại bỏ `sessions.json` (dùng chung bảng `sessions` của hệ thống), chuyển `/api/wifi/settings` sang bảng `wifi_settings` và `/api/wifi/ipam*` sang bảng `wifi_ipam` trong `Web/backend/wifi/wifiRouter.js`.
2. **Kiểm tra, GitHub & Coolify:**
   - `node --check wifi/wifiRouter.js` & `npm run build` pass (`0` lỗi).
   - Commit, push lên `origin/main`, deploy lên Coolify và kiểm tra trực tiếp trên `https://mtdd.io.vn/`.


### Phiên 68 — 2026-12-29 (00:50)
**Mục tiêu:** Khắc phục thiếu trang trên giao diện điện thoại bằng nút **Thêm** mở Bottom Sheet (`Drawer`) chứa 100% trang và chuyển đổi phân hệ.

1. **Chỉnh sửa `Web/frontend/src/App.tsx`:**
   - Thay nút thứ 5 trên thanh điều hướng dưới (mobile) thành **Thêm**, mở `Drawer` (Bottom Sheet trên mobile) hiển thị nút chuyển phân hệ (`MTDD Workspace`, `Quản lý Task`, `Hạ tầng & WiFi`), toàn bộ `navItems` của phân hệ hiện tại, `Xuất dữ liệu` và `Cài đặt`.
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và test trực tiếp trên `https://mtdd.io.vn/` ở viewport mobile (`390x844`).


### Phiên 69 — 2026-12-29 (00:54)
**Mục tiêu:** Sửa lỗi tooltip trên điện thoại bị tràn/mất chữ khi chọn ngày ngoài cùng bên trái trong lịch Chấm công.

1. **Chỉnh sửa `Web/frontend/src/components/ui/Tooltip.tsx`:**
   - Dùng `useLayoutEffect` đo kích thước thực của tooltip và tự động giữ tọa độ `top`/`left` nằm gọn trong viewport (`[8px, innerWidth - width - 8px]`, tự lật xuống dưới nếu chạm mép trên).
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và test trực tiếp trên `https://mtdd.io.vn/task/attendance` ở viewport mobile (`390x844`).


### Phiên 70 — 2026-12-29 (00:58)
**Mục tiêu:** Thêm tính năng **Backup Database tự động** theo lịch tùy chọn lên Google Drive & PostgreSQL (`app_settings`).

1. **Backend (`schema.pg.sql`, `drive.js`, `backups.js`, `tasksRouter.js`, `server.js`):**
   - Thêm bảng `app_settings` lưu cấu hình `db_backup` (bật/tắt, chu kỳ `daily`/`interval_hours`/`weekly`, giờ chạy VN, ngày trong tuần, bật/tắt Google Drive, tên thư mục Drive, số bản giữ lại tối đa, trạng thái lần chạy gần nhất).
   - Nâng cấp `backups.js` xuất đủ 17 bảng PostgreSQL, tự động dọn bản cũ local + Drive theo `retention_count`, và chạy `startBackupScheduler()` mỗi phút theo giờ Việt Nam (UTC+7).
   - Thêm API `GET /api/backups/config`, `PUT /api/backups/config`, `POST /api/backups/run-now`.
2. **Frontend (`api.ts`, `TaskSettingsPage.tsx`):**
   - Thêm giao diện **Cấu hình Backup tự động** và nút **Backup ngay** trên trang `/task/settings` (admin).
3. **Kiểm tra, GitHub & Coolify:**
   - `node --check` & `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và test trực tiếp trên `https://mtdd.io.vn/task/settings`.


### Phiên 71 — 2026-12-29 (01:05)
**Mục tiêu:** Chuyển backup tự động sang chuẩn `pg_dump -Fc` (`.dump` restore full 100%) với tên file đầy đủ giờ-phút-giây (`mtdd_YYYY-MM-DD_HH-mm-ss.dump`).

1. **Chỉnh sửa `Dockerfile` & `Web/backend/backups.js`:**
   - Cài `postgresql-client` vào container Alpine để dùng `pg_dump --format=custom --clean --if-exists --no-owner --no-privileges`.
   - Đổi định dạng tên file sang `mtdd_YYYY-MM-DD_HH-mm-ss.dump` (giờ Việt Nam UTC+7), tự động upload Google Drive và dọn bản cũ theo `retention_count`.
2. **Kiểm tra, GitHub & Coolify:**
   - `node --check backups.js` & `npm run build` pass, push lên `origin/main`, deploy lên Coolify và test chạy **Backup ngay** trên `https://mtdd.io.vn/task/settings`.


### Phiên 72 — 2026-12-29 (07:56)
**Mục tiêu:** Cố định `API_KEY_SECRET` cho Coolify để admin luôn xem lại được API key chấm công sau redeploy, và hiển thị rõ lý do với key cũ import từ DB khác.

1. **Cấu hình & UI (`Web/backend/.env`, Coolify env, `ApiKeysPanel.tsx`):**
   - Đồng bộ `API_KEY_SECRET` cố định vào `.env` và biến môi trường Coolify (`tpjszp8bvwjqqdoz49puu5qf`).
   - Cập nhật `ApiKeysPanel.tsx`: khi admin xem các key cũ tạo từ container/khóa bí mật khác (không giải mã được), hiển thị rõ `(không xem lại được: tạo bằng khóa bí mật cũ)`; các key tạo mới đều có nút ẩn/hiện (`Eye`/`EyeOff`) và sao chép đầy đủ.
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và test tạo/xem/xóa key trực tiếp trên `https://mtdd.io.vn/task/settings`.


### Phiên 73 — 2026-12-29 (08:04)
**Mục tiêu:** Thêm tùy chọn **thời hạn hết hạn** khi tạo API key chấm công.

1. **Backend (`schema.pg.sql`, `db.js`, `attendance.js`):**
   - Bổ sung cột `het_han TEXT` vào bảng `api_keys` (tự động `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` khi khởi động).
   - Hỗ trợ `han_su_dung` (`0` = vĩnh viễn, `7`, `30`, `90`, `365` ngày) hoặc `het_han` (`YYYY-MM-DD`) khi `POST /api/api-keys`, và từ chối (`401`) nếu key đã hết hạn khi gọi `/api/external/*`.
2. **Frontend (`api.ts`, `ApiKeysPanel.tsx`):**
   - Thêm dropdown **Thời hạn** (kèm ô chọn ngày cụ thể) khi tạo API key và cột **Hết hạn** trong bảng quản lý key.
3. **Kiểm tra, GitHub & Coolify:**
   - `node --check` & `npm run build` pass, push lên `origin/main`, deploy lên Coolify và test tạo key có thời hạn `30 ngày` trên `https://mtdd.io.vn/task/settings`.


### Phiên 74 — 2026-12-29 (08:07)
**Mục tiêu:** Chuyển phần hướng dẫn kết nối API từ bên ngoài sang một tab riêng trong **Cài đặt** (`/settings/api`).

1. **Chỉnh sửa `Web/frontend/src/pages/Settings.tsx` & `ApiKeysPanel.tsx`:**
   - Thêm tab **Kết nối API** (`/settings/api`) trong trang Cài đặt chính (`Settings.tsx`) hiển thị đầy đủ Endpoint, Header, JSON body, `/vao`/`/ra`/`/toggle`/`/status` và ví dụ `curl`.
   - Gỡ bỏ khung hướng dẫn `Cách gọi` khỏi `ApiKeysPanel.tsx` để bảng quản lý API key gọn gàng hơn.
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và kiểm tra tab `/settings/api` trên `https://mtdd.io.vn/`.


### Phiên 75 — 2026-12-29 (08:12)
**Mục tiêu:** Chuyển phần **Sao lưu Database (PostgreSQL & Google Drive)** vào tab riêng **Sao lưu DB** (`/settings/backup`) trong trang **Cài đặt** chính.

1. **Chỉnh sửa `DatabaseBackupPanel.tsx`, `Settings.tsx`, `TaskSettingsPage.tsx`:**
   - Tách toàn bộ khối sao lưu & cấu hình backup tự động thành `Web/frontend/src/components/DatabaseBackupPanel.tsx`.
   - Gắn tab **Sao lưu DB** (`/settings/backup`, chỉ admin) vào `Settings.tsx` và gỡ bỏ khỏi `TaskSettingsPage.tsx`.
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và kiểm tra `/settings/backup` trên `https://mtdd.io.vn/`.


### Phiên 76 — 2026-12-29 (08:14)
**Mục tiêu:** Gỡ bỏ mục **Tài khoản Task** trùng lặp khỏi sidebar phân hệ Task, chỉ giữ quản lý tài khoản tại **Cài đặt → Tài khoản** (`/settings/accounts`).

1. **Chỉnh sửa `Web/frontend/src/config/apps.tsx` & `App.tsx`:**
   - Xóa mục `task-accounts` (`/task/accounts`) khỏi sidebar Task và route nhánh Task.
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và kiểm tra sidebar Task trên `https://mtdd.io.vn/task`.


### Phiên 77 — 2026-12-29 (08:20)
**Mục tiêu:** Đổi màu ô trạng thái **đang ở công ty / chưa tới 16:30** trên lịch chấm công sang **xanh blue** (`--primary` / `--primary-soft`).

1. **Chỉnh sửa `Web/frontend/src/task/components/AttendanceCalendar.tsx`:**
   - Cập nhật `TONES.inside` từ `--info-soft` (cyan) sang `--primary-soft` / `bg-primary/[0.06]` / `border-primary/35` (xanh blue).
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và kiểm tra trên `https://mtdd.io.vn/task/attendance`.


### Phiên 78 — 2026-12-29 (08:23)
**Mục tiêu:** Đổi màu 2 nút **Thêm lượt** và **Lưu ngày nghỉ** trên trang Chấm công sang màu xanh (`variant="primary"`).

1. **Chỉnh sửa `Web/frontend/src/pages/task/AttendancePage.tsx`:**
   - Đặt `variant="primary"` cho cả `<Button>Thêm lượt</Button>` và `<Button>Lưu ngày nghỉ</Button>`.
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và kiểm tra màu nền nút trên `https://mtdd.io.vn/task/attendance`.


### Phiên 79 — 2026-12-29 (08:28)
**Mục tiêu:** Tăng độ đậm phần thân các ô lịch chấm công cho dễ nhìn hơn.

1. **Chỉnh sửa `Web/frontend/src/task/components/AttendanceCalendar.tsx`:**
   - Tăng độ mờ phần `body` từ `35%` lên **`60%`** của các màu `--success-soft`, `--danger-soft`, `--warning-soft`, `--primary-soft`, và ngày nghỉ từ `45%` lên **`70%`** (`bg-surface-2/70`).
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và kiểm tra trên `https://mtdd.io.vn/task/attendance`.


### Phiên 80 — 2026-12-29 (08:38)
**Mục tiêu:** Bổ sung tùy chọn **chọn số lượng hiển thị mỗi trang** (`10`, `20`, `50`, `100` / trang) cho **toàn bộ** 25 file/29 bảng có phân trang trong hệ thống.

1. **Component & Hook dùng chung (`Pagination.tsx`, `usePagination.ts`):**
   - Nâng cấp `usePagination` hỗ trợ `pageSize` động (`setPageSize` tự động đưa về trang `1`).
   - Nâng cấp `Pagination` thêm prop `onPageSizeChange` hiển thị dropdown **Hiển thị `[10 | 20 | 50 | 100]` / trang** (luôn hiển thị khi `totalItems > 0` để đổi lại kích thước trang dễ dàng).
2. **Áp dụng đồng bộ 100% các trang có phân trang:**
   - **19 file (23 bảng) client-side:** `IpManagerPage`, `Storage`, `Accounts`, `DatabaseBackupPanel`, `DataManagerPage`, `StatusManagerPage`, `TaskDetailPage`, `ApiKeysPanel`, `WifiDashboardPage`, `WifiIpamPage`, `WifiProfilesPage`, `WifiUsersPage`, `WifiSessionsPage`, `WifiStaticIpPage`, `WifiProxmoxGuestsPage`, `WifiProxmoxPage`, `WifiHassPage`, `WifiSystemPerformancePage`, `WifiSettingsPage`.
   - **6 file server-side:** `AttendancePage`, `DeletedTasksPage`, `TaskListPage`, `ChecklistPage`, `EndOfDayPage`, `TaskHistory`.
3. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và test đổi số lượng/trang trực tiếp trên `https://mtdd.io.vn/task/attendance` & `/ip-manager`.


### Phiên 81 — 2026-12-29 (09:33)
**Mục tiêu:** Sửa lỗi nháy/reload trang khi tick hoặc bỏ tick checklist task.

1. **Chỉnh sửa `TaskDetailPage.tsx` & `ChecklistPage.tsx`:**
   - Cập nhật lạc quan (optimistic update) ngay lập tức trên state React khi tick/bỏ tick 1 mục hoặc toàn bộ checklist, sau đó đồng bộ ngầm (`load(true)` không bật `loading` spinner) để không làm nháy trang hay mất vị trí cuộn.
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và kiểm tra trên `https://mtdd.io.vn/task/checklist`.


### Phiên 82 — 2026-12-29 (14:07)
**Mục tiêu:** Lưu toàn bộ cài đặt cá nhân của người dùng (giao diện sáng/tối, kiểu xem Lưu trữ, số lượng/trang, trạng thái thu gọn sidebar) vào **PostgreSQL**.

1. **Backend (`schema.pg.sql`, `auth.js`):**
   - Thêm bảng `user_settings (user_id, settings JSONB, updated_at)`.
   - `GET /api/auth/me` trả kèm `user.settings`; bổ sung `GET/PUT /api/auth/settings` lưu và hợp nhất cài đặt từng user trên PostgreSQL.
2. **Frontend (`api.ts`, `ThemeToggle.tsx`, `AuthGate.tsx`, `usePageSize.ts`, `Storage.tsx`, `App.tsx`):**
   - Đồng bộ `theme` (`light`/`dark`/`system`) hai chiều giữa topbar `ThemeToggle`, `Settings.tsx` và PostgreSQL.
   - Đồng bộ `storageViewMode`, `pageSize` và `sidebarCollapsed` lên PostgreSQL mỗi khi người dùng thay đổi, tự động khôi phục khi đăng nhập trên trình duyệt/thiết bị mới.
3. **Kiểm tra, GitHub & Coolify:**
   - `node --check auth.js` & `npm run build` pass, push lên `origin/main`, deploy lên Coolify và test lưu/khôi phục theme trên `https://mtdd.io.vn/settings/general`.


### Phiên 83 — 2026-12-29 (14:16)
**Mục tiêu:** Áp dụng đúng giao diện Sáng/Tối ngay từ màn hình Đăng nhập (trước khi vào app chính).

1. **Chỉnh sửa `Web/frontend/index.html` & `AuthGate.tsx`:**
   - Thêm script khởi tạo `ds-theme` ngay trong `<head>` của `index.html` (mặc định `light` nếu chưa chọn).
   - Gọi `useTheme()` ngay trong `AuthGate.tsx` để màn hình Đăng nhập/Loading đồng bộ đúng theme đã lưu.
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và kiểm tra màn hình Đăng nhập trên `https://mtdd.io.vn/`.


### Phiên 84 — 2026-12-29 (14:18)
**Mục tiêu:** Thêm nút chuyển giao diện Sáng/Tối (`ThemeToggle`) ngay trên màn hình Đăng nhập.

1. **Chỉnh sửa `AuthLayout.tsx`, `ThemeToggle.tsx`, `AuthGate.tsx`:**
   - Đặt `<ThemeToggle />` ở góc trên bên phải màn hình Đăng nhập (`AuthLayout.tsx`).
   - Chỉ gọi `PUT /api/auth/settings` khi đã đăng nhập (`__mtddAuthed`) để tránh lỗi `401` trên console khi đổi theme ở màn hình Đăng nhập.
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và test bấm nút Sáng/Tối ngay trên màn hình Đăng nhập `https://mtdd.io.vn/`.


### Phiên 85 — 2026-12-29 (14:24)
**Mục tiêu:** Đặt giao diện **Sáng (`light`)** làm mặc định khi chưa có cấu hình (bao gồm trang Đăng nhập).

1. **Chỉnh sửa `Web/frontend/src/components/ui/ThemeToggle.tsx`:**
   - Đổi fallback mặc định trong `useTheme()` từ `"system"` sang `"light"` để đồng bộ với `index.html`.
2. **Kiểm tra, GitHub & Coolify:**
   - `npm run build` local pass (`0` lỗi), push lên `origin/main`, deploy lên Coolify và test màn hình Đăng nhập trên `https://mtdd.io.vn/`.
