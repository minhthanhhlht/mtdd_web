-- Schema SQLite cho quản lý tài khoản và phiên đăng nhập.
PRAGMA foreign_keys = ON;

-- Tài khoản đăng nhập
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ten_dang_nhap TEXT NOT NULL UNIQUE COLLATE NOCASE,
  mat_khau TEXT NOT NULL,                       -- 'scrypt$<muối hex>$<băm hex>'
  vai_tro TEXT NOT NULL DEFAULT 'user' CHECK (vai_tro IN ('admin','user')),
  bat_buoc_doi_mat_khau INTEGER NOT NULL DEFAULT 0 CHECK (bat_buoc_doi_mat_khau IN (0,1)),
  han_muc_luu_tru INTEGER,                      -- bytes; NULL = không giới hạn
  ho_ten TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  so_dien_thoai TEXT NOT NULL DEFAULT '',
  chuc_vu TEXT NOT NULL DEFAULT '',
  gioi_thieu TEXT NOT NULL DEFAULT '',
  anh_dai_dien TEXT NOT NULL DEFAULT '',
  tao_luc TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- Phiên đăng nhập (chỉ lưu SHA-256 hex của mã phiên)
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma_bam TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ghi_nho INTEGER NOT NULL DEFAULT 0 CHECK (ghi_nho IN (0,1)),
  tao_luc TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  het_han TEXT NOT NULL
);


-- ===== Các bảng của phân hệ Quản lý Task & Chấm công =====

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma_task TEXT NOT NULL,
  ten TEXT NOT NULL,
  ngay_nhan TEXT NOT NULL,
  deadline TEXT,
  nguoi_giao TEXT NOT NULL,
  tien_do INTEGER NOT NULL DEFAULT 0 CHECK (tien_do BETWEEN 0 AND 100),
  trang_thai TEXT NOT NULL,
  ghi_chu TEXT NOT NULL DEFAULT '',
  link_test_case TEXT NOT NULL DEFAULT '',
  dev_hoan_thanh_thuc_te TEXT,
  dev_cross_check TEXT NOT NULL DEFAULT '',
  tao_luc TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  cap_nhat_luc TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  nguoi_tao_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  xoa_luc TEXT,
  nguoi_xoa TEXT
);

CREATE TABLE IF NOT EXISTS checklist_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  ten_muc TEXT NOT NULL,
  da_xong INTEGER NOT NULL DEFAULT 0 CHECK (da_xong IN (0,1)),
  xong_luc TEXT
);

CREATE TABLE IF NOT EXISTS issues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  loai TEXT NOT NULL CHECK (loai IN ('QnA','Process')),
  ngay_gio TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  ly_do TEXT NOT NULL,
  nguoi_lien_quan TEXT NOT NULL DEFAULT '',
  trang_thai TEXT NOT NULL DEFAULT 'Mở' CHECK (trang_thai IN ('Mở','Đã xử lý'))
);

CREATE TABLE IF NOT EXISTS progress_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  ngay TEXT NOT NULL,
  tien_do INTEGER NOT NULL,
  trang_thai TEXT NOT NULL,
  ghi_chu TEXT NOT NULL DEFAULT '',
  cap_nhat_luc TEXT,
  UNIQUE (task_id, ngay)
);

CREATE TABLE IF NOT EXISTS checklist_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ten_muc TEXT NOT NULL UNIQUE,
  thu_tu INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS task_statuses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ten TEXT NOT NULL UNIQUE COLLATE NOCASE,
  mau TEXT NOT NULL DEFAULT 'gray',
  la_hoan_thanh INTEGER NOT NULL DEFAULT 0 CHECK (la_hoan_thanh IN (0,1)),
  yeu_cau_hoan_tat INTEGER NOT NULL DEFAULT 0 CHECK (yeu_cau_hoan_tat IN (0,1)),
  thu_tu INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS data_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nhom TEXT NOT NULL,
  ten TEXT NOT NULL COLLATE NOCASE,
  thu_tu INTEGER NOT NULL,
  UNIQUE (nhom, ten)
);

CREATE TABLE IF NOT EXISTS task_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  thoi_gian TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  loai TEXT NOT NULL CHECK (loai IN ('task','tien_do','checklist','van_de')),
  truong TEXT, gia_tri_cu TEXT, gia_tri_moi TEXT,
  mo_ta TEXT NOT NULL,
  nguoi_thay_doi TEXT
);

CREATE TABLE IF NOT EXISTS cham_cong (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  loai TEXT NOT NULL CHECK (loai IN ('vao','ra')),
  thoi_gian TEXT NOT NULL,
  nguon TEXT NOT NULL DEFAULT 'web' CHECK (nguon IN ('web','api')),
  ghi_chu TEXT NOT NULL DEFAULT '',
  tao_luc TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS api_keys (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ten TEXT NOT NULL,
  tien_to TEXT NOT NULL,
  ma_bam TEXT NOT NULL UNIQUE,
  khoa_ma_hoa TEXT,
  tao_luc TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  dung_lan_cuoi TEXT
);

CREATE TABLE IF NOT EXISTS ngay_nghi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ngay TEXT NOT NULL,
  loai TEXT NOT NULL CHECK (loai IN ('ca_ngay','sang','chieu')),
  tao_luc TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE (user_id, ngay)
);

CREATE INDEX IF NOT EXISTS idx_cham_cong_user ON cham_cong(user_id, thoi_gian);
CREATE INDEX IF NOT EXISTS idx_tasks_trang_thai ON tasks(trang_thai);
CREATE INDEX IF NOT EXISTS idx_checklist_task ON checklist_items(task_id);
CREATE INDEX IF NOT EXISTS idx_issues_task ON issues(task_id);
CREATE INDEX IF NOT EXISTS idx_progress_log_ngay ON progress_log(ngay);
CREATE INDEX IF NOT EXISTS idx_task_history_task ON task_history(task_id, id);
