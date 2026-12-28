# MTDD — Quy tắc lập trình & vận hành (Auto-loaded Rule)

> File này được Antigravity tự động nạp cho toàn bộ workspace `D:\AI\MTDD` và các thư mục con (`Web`, `AI`, `UI_UX`).

---

## 1. Ngôn ngữ & Giao tiếp
- Trao đổi với người dùng bằng **tiếng Việt** rõ ràng, ngắn gọn.
- Tên file, component, biến, hàm, type trong code đặt bằng **tiếng Anh** chuẩn; nội dung hiển thị UI dùng tiếng Việt theo ngữ cảnh dự án.

## 2. Kiến trúc & Tech Stack (`Web/frontend/` & `Web/backend/`)
- **Frontend (`Web/frontend/`):** React 19 + TypeScript + Vite + **Tailwind CSS v4** (`@tailwindcss/vite`) + **MTDD Design System** nội bộ (`src/components/ui/` và `src/styles/` đồng bộ từ `D:\AI\MTDD\UI_UX\design-system`).
- **Backend (`Web/backend/`):** Node.js ESM + Express 5 + PostgreSQL (`pg`, server `192.168.20.28:2410`), phục vụ cả `/api/*` và `Web/frontend/dist` trên cổng `608`.
- **Theme & Font:** Dùng `useTheme()` / `ThemeToggle` từ `src/components/ui` (toggle class `.dark` trên `<html>`, lưu `ds-theme` trong `localStorage`), và font cục bộ `Be Vietnam Pro` nạp trong `src/styles/index.css`.

## 3. BẮT BUỘC — Quy chuẩn UI MTDD Design System (`UI_UX/design-system`)
- **Nguồn chuẩn duy nhất:** Mọi thiết kế mới, trang mới hoặc chỉnh sửa giao diện trong `Web/frontend/` **BẮT BUỘC** sử dụng bộ component trong `Web/frontend/src/components/ui/` và CSS tokens trong `Web/frontend/src/styles/tokens.css` (`--bg`, `--surface`, `--surface-2`, `--fg`, `--fg-muted`, `--primary`, `--border`, `--z-*`).
- **Tài liệu tham chiếu:** Tuân thủ đúng quy chuẩn trong `D:\AI\MTDD\UI_UX\design-system\DESIGN.md` và `USAGE.md` (AppShell 252px/56px/60px, z-index 10 tầng, overlay/portal chuẩn a11y, responsive mobile bottom-sheet ↔ desktop modal).
- **Cấm thư viện UI khác:** **Không** cài đặt hoặc sử dụng lại `@astryxdesign/*`, `antd`, `@mui/*` hay tạo CSS màu hardcode phá vỡ Dark Mode. Nếu cần widget mới (như `ChatUI`, `KanbanBoard`, `CalendarView`, `MediaViewer`, `CommandPalette`, `StatCard`, `FloatingAssistant`), dùng ngay các module sẵn có trong `src/components/ui/`.

## 4. Chuẩn Code React 19 & TypeScript
- **TypeScript chặt chẽ:** Không dùng `any` (ưu tiên `unknown` hoặc generics/interface cụ thể). Khai báo `interface` / `type` tường minh cho props, **không** dùng `React.FC`.
- **React 19:** Truyền `ref` trực tiếp như một prop thông thường hoặc theo chuẩn component hiện có trong `src/components/ui/`.
- **Clean Code:**
  - Đặt tên file: `PascalCase.tsx` cho component/page, `camelCase.ts` cho hook/module, `kebab-case.ts` cho file tiện ích trong `src/utils/`.
  - Giữ component nhỏ gọn, đơn nhiệm, không lặp logic; tách helper/hook dùng chung khi có từ 2 chỗ trở lên giống nhau.

## 5. Quy chuẩn Logo & Nhận diện MTDD
- Luôn giữ nguyên tỷ lệ gốc của logo (`height` cố định, `width: 'auto'`), **không** kéo giãn hoặc thêm hiệu ứng đổ bóng/viền.
- Giữ khoảng trống an toàn tối thiểu bằng chiều cao chữ `M` xung quanh logo.
- Tự động đổi biến thể logo theo chế độ nền: `mtdd-wordmark-blue-light.svg` trên nền sáng và `mtdd-wordmark-blue-dark.svg` trên nền tối (khi sidebar thu gọn dùng `mtdd-icon-M-blue.svg` / `mtdd-icon-M-dark.svg`).

## 6. Kiểm tra trước khi kết thúc (Build & Chrome DevTools MCP)
- Sau mọi thay đổi code trong `Web/frontend/`, bắt buộc chạy `npm run build` (`tsc && vite build`) để đảm bảo không có lỗi TypeScript hay lỗi đóng gói Vite.
- **BẮT BUỘC — Test bằng Chrome DevTools MCP:** Sau khi chỉnh sửa bất kỳ phiên nào xong, phải bật/kết nối **Chrome DevTools MCP** (`chrome-devtools` MCP) và test trực tiếp các trang/chức năng vừa thay đổi trên `http://127.0.0.1:608` (kiểm tra hiển thị, console error, network API). Nếu cổng debug `9222` chưa mở thì khởi chạy Chrome với `--remote-debugging-port=9222` trước khi test.

## 7. BẮT BUỘC — Cập nhật lịch sử phiên vào `README.md`
- **Sau mỗi phiên làm việc hoặc mỗi lần chỉnh sửa code/cấu hình**, bắt buộc cập nhật mục **"Lịch sử các phiên chỉnh sửa"** trong `D:\AI\MTDD\README.md`.
- Mỗi mục lịch sử phải ghi rõ:
  1. **Thời gian** (ngày/giờ).
  2. **Mục tiêu / Yêu cầu** của thay đổi.
  3. **Chi tiết các file đã tạo, chỉnh sửa hoặc xóa**.
  4. **Kết quả kiểm tra** (lệnh build/test đã chạy và trạng thái).

## 8. BẮT BUỘC — Đẩy code mới nhất lên GitHub sau mỗi phiên
- **Repository:** `https://github.com/minhthanhhlht/mtdd_web.git` (remote `origin`).
- Sau mỗi phiên chỉnh sửa và cập nhật `README.md`, luôn thực hiện `git add` → `git commit` → `git push` lên GitHub.
- **Bảo mật bắt buộc:** Luôn đảm bảo `.gitignore` loại trừ `.env`, `*.db`, `*.db-shm`, `*.db-wal`, `node_modules/`, `dist/` — tuyệt đối không đẩy khóa bí mật hay file database lên GitHub.

## 9. BẮT BUỘC — Build Local, Tự động Deploy lên Coolify và Test trên `https://mtdd.io.vn/`
- Sau khi chỉnh sửa xong mỗi phiên, **bắt buộc** thực hiện đúng thứ tự:
  1. **Build trên local trước:** Chạy `npm run build` (`tsc && vite build`) trong `Web/frontend/` (và `node --check` với file backend nếu có sửa backend) đảm bảo `0` lỗi trước khi đẩy code.
  2. **Push GitHub & Deploy lên Coolify:** Cập nhật `README.md`, `git push` lên `origin/main`, sau đó gọi API Coolify (`POST http://192.168.20.24:8001/api/v1/applications/tpjszp8bvwjqqdoz49puu5qf/start`, dùng `COOLIFY_API_TOKEN` trong `Web/backend/.env`) và đợi trạng thái `finished`.
  3. **Test trực tiếp trên `https://mtdd.io.vn/`:** Kiểm tra `https://mtdd.io.vn/api/health` (`{"ok":true,"db":"postgresql"}`) và test trực tiếp các trang/chức năng vừa thay đổi trên **`https://mtdd.io.vn/`** bằng trình duyệt (Chrome DevTools MCP hoặc Playwright, đảm bảo `0` lỗi console/API).
