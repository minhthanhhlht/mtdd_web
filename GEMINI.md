# MTDD — Quy tắc lập trình & vận hành (Auto-loaded Rule)

> File này được Antigravity tự động nạp cho toàn bộ workspace `D:\AI\MTDD` và các thư mục con (`Web`, `AI`, `UI_UX`).

---

## 1. Ngôn ngữ & Giao tiếp
- Trao đổi với người dùng bằng **tiếng Việt** rõ ràng, ngắn gọn.
- Tên file, component, biến, hàm, type trong code đặt bằng **tiếng Anh** chuẩn; nội dung hiển thị UI dùng tiếng Việt theo ngữ cảnh dự án.

## 2. Kiến trúc & Tech Stack (`Web/frontend/` & `Web/backend/`)
- **Frontend (`Web/frontend/`):** React 19 + TypeScript + Vite + **Astryx Design System** (`@astryxdesign/core`, `@astryxdesign/theme-neutral/built`) + **Tailwind CSS v4** (`@tailwindcss/vite`).
- **Backend (`Web/backend/`):** Node.js ESM + Express 5 + SQLite (`better-sqlite3`), phục vụ cả `/api/*` và `Web/frontend/dist` trên cổng `608`.
- **CSS Layers:** Giữ nguyên thứ tự `@layer reset, theme, base, astryx-base, astryx-theme, components, utilities;` ở đầu `src/index.css` để utility Tailwind thắng đúng thứ tự khi ghi đè.
- **Hiệu năng Vite:** Dùng bản pre-built CSS của Astryx (`@astryxdesign/core/astryx.css`, `@astryxdesign/theme-neutral/theme.css`). **Không** bật plugin `astryxStylex()` source-build trong Vite dev vì phải biên dịch hàng nghìn module StyleX từ source gây treo/chậm lần tải đầu.
- **Theme & Font:** Dùng `ThemeModeProvider` (`light` / `dark` / `system` lưu `localStorage`), màu nhấn xanh dương (`--color-accent: light-dark(#0064e0, #2694fe)`), và font cục bộ `Be Vietnam Pro`.

## 3. Chuẩn Code React 19 & TypeScript
- **TypeScript chặt chẽ:** Không dùng `any` (ưu tiên `unknown` hoặc generics/interface cụ thể). Khai báo `interface` / `type` tường minh cho props, **không** dùng `React.FC`.
- **React 19:** Truyền `ref` trực tiếp như một prop thông thường, không dùng `forwardRef`. Với form bất đồng bộ, ưu tiên React 19 Actions (`useActionState`, `useFormStatus`).
- **Quy tắc Astryx UI:**
  - Ưu tiên dùng component Astryx (`AppShell`, `SideNav`, `SideNavItem`, `Layout`, `Section`, `Card`, `Table`, `Text`, `Heading`, `Button`, `Badge`, `Switch`, `Avatar`) thay cho thẻ HTML thô.
  - Dùng semantic tokens (`--color-*`, spacing scale) và tránh hardcode mã màu trong component nghiệp vụ.
- **Clean Code:**
  - Đặt tên file: `PascalCase.tsx` cho component, `camelCase.ts` cho hook/module, `kebab-case` cho file tiện ích.
  - Giữ component nhỏ gọn, đơn nhiệm, không lặp logic; tách helper/hook dùng chung khi có từ 2 chỗ trở lên giống nhau.

## 4. Quy chuẩn Logo & Nhận diện MTDD
- Luôn giữ nguyên tỷ lệ gốc của logo (`height` cố định, `width: 'auto'`), **không** kéo giãn hoặc thêm hiệu ứng đổ bóng/viền.
- Giữ khoảng trống an toàn tối thiểu bằng chiều cao chữ `M` xung quanh logo.
- Tự động đổi biến thể logo theo chế độ nền: `mtdd-wordmark-blue-light.svg` trên nền sáng và `mtdd-wordmark-blue-dark.svg` trên nền tối.

## 5. Kiểm tra trước khi kết thúc
- Sau mọi thay đổi code trong `Web/frontend/`, bắt buộc chạy `npm run build` (`tsc && vite build`) để đảm bảo không có lỗi TypeScript hay lỗi đóng gói Vite.

## 6. BẮT BUỘC — Cập nhật lịch sử phiên vào `README.md`
- **Sau mỗi phiên làm việc hoặc mỗi lần chỉnh sửa code/cấu hình**, bắt buộc cập nhật mục **"Lịch sử các phiên chỉnh sửa"** trong `D:\AI\MTDD\README.md`.
- Mỗi mục lịch sử phải ghi rõ:
  1. **Thời gian** (ngày/giờ).
  2. **Mục tiêu / Yêu cầu** của thay đổi.
  3. **Chi tiết các file đã tạo, chỉnh sửa hoặc xóa**.
  4. **Kết quả kiểm tra** (lệnh build/test đã chạy và trạng thái).

## 7. BẮT BUỘC — Đẩy code mới nhất lên GitHub sau mỗi phiên
- **Repository:** `https://github.com/minhthanhhlht/mtdd_web.git` (remote `origin`).
- Sau mỗi phiên chỉnh sửa và cập nhật `README.md`, luôn thực hiện `git add` → `git commit` (message tiếng Việt hoặc tiếng Anh ngắn gọn, rõ nội dung phiên) → `git push` lên GitHub.
- **Bảo mật bắt buộc:** Luôn đảm bảo `.gitignore` loại trừ `.env`, `*.db`, `*.db-shm`, `*.db-wal`, `node_modules/`, `dist/` — tuyệt đối không đẩy khóa bí mật hay file database lên GitHub.
