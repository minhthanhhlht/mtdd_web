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
