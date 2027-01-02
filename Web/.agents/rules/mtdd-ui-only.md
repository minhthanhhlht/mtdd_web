---
trigger: always_on
---

# Quy tắc bắt buộc về Giao diện & Component MTDD

1. **100% Component MTDD (`@mtdd/ui` / `frontend/src/components/ui`):**
   - Mọi thành phần giao diện (Button, Input, Select, DatePicker, Table, Pagination, Card, Dialog, ConfirmDialog, Drawer, Tabs, Badge, Alert, Tooltip, Switch, AppShell, NavTree, v.v.) **bắt buộc** phải dùng từ bộ component của MTDD (`frontend/src/components/ui`, tương ứng gói `@mtdd/ui`) và hệ thống CSS tokens trong `frontend/src/styles/tokens.css`.
   - **Tuyệt đối không** cài đặt hoặc sử dụng thư viện UI/component bên ngoài (như shadcn/ui, MUI, Ant Design, Chakra UI, Radix UI, Headless UI, Bootstrap...).
   - Nếu cần thêm biến thể mới, mở rộng trực tiếp trong `frontend/src/components/ui` theo đúng token của MTDD.

2. **Rà soát UI/UX tự động theo skill `ui-ux`:**
   - Sau khi chỉnh sửa giao diện frontend, chủ động đọc và áp dụng quy trình kiểm tra/rà soát UI/UX của skill `.agents/skills/ui-ux/SKILL.md` (chế độ rà soát lỗi responsive, tràn chữ, đè icon, Dark/Light mode).
   - Khi áp dụng skill `ui-ux`, **chỉ dùng để rà soát và phát hiện lỗi UI/UX**; mọi chỉnh sửa vẫn phải tuân thủ quy tắc số 1 (giữ nguyên 100% component & design tokens của MTDD).
