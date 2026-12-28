// API Quản lý Quy hoạch IP & Sổ Quản Lý IP Chi Tiết (PostgreSQL).
import express from 'express';
import { query, queryAll, queryOne, withTransaction } from './db.js';

const handle = (fn) => (req, res, next) => {
  try {
    const result = fn(req, res, next);
    if (result && typeof result.catch === 'function') result.catch(next);
  } catch (error) {
    next(error);
  }
};

function bad(msg) {
  const err = new Error(msg);
  err.invalid = true;
  return err;
}

function notFound(msg) {
  const err = new Error(msg);
  err.notFound = true;
  return err;
}

function str(v) {
  return typeof v === 'string' ? v.trim() : '';
}

const DEFAULT_PARTITIONS = [
  ['Gateway / Router chính', '.1', '192.168.20.1', 1, 'Tĩnh (Static)', 'Router / Modem chính điều hướng mạng', 1],
  ['Wifi & Hạ tầng mạng', '.2 - .19', '192.168.20.2 - 192.168.20.19', 18, 'Tĩnh (Static)', 'Router phụ, Access Point (AP), Managed Switch, Gateway TTLock, Controller', 2],
  ['Máy chủ & Dịch vụ ảo hóa', '.20 - .49', '192.168.20.20 - 192.168.20.49', 30, 'Tĩnh (Static)', 'Proxmox VE Host, Home Assistant (HASS), NAS, Docker host, VM / CT', 3],
  ['Thiết bị IoT tĩnh', '.50 - .149', '192.168.20.50 - 192.168.20.149', 100, 'Tĩnh / IP Reservation', 'Camera an ninh, Cảm biến, Công tắc thông minh, ESP32/ESP8266, Smart Lock', 4],
  ['DHCP cấp phát động', '.150 - .254', '192.168.20.150 - 192.168.20.254', 105, 'Động (DHCP Range)', 'Điện thoại, Laptop, TV, Máy tính bảng, Khách vãng lai truy cập', 5],
  ['Camera', '.2 - .254', '192.168.30.2 - 192.168.30.254', 254, 'Tĩnh', 'Camera an ninh, Cảm biến, Công tắc thông minh, ESP32/ESP8266, Smart Lock', 6],
];

const DEFAULT_RECORDS = [
  ['Hạ tầng mạng', '192.168.20.1', 'Router Chính (Gateway)', 'AC:84:C6:11:22:01', 'RouterOS / OpenWrt', '80, 443, 8291', 'Tủ Rack P.Khách', 'Online', 'Default Gateway mạng nội bộ'],
  ['Hạ tầng mạng', '192.168.20.2', 'Switch Managed Chính', '00:1A:2B:3C:4D:02', 'Switch OS', 'Web UI, SSH', 'Tủ Rack P.Khách', 'Online', 'Switch chia mạng L2/VLAN'],
  ['Hạ tầng mạng', '192.168.20.3', 'ARUBA T1', '1C:28:AF:C3:45:AC', 'AP Firmware', '80, 443', 'Trần Tầng 1', 'Online', 'Phát wifi Mesh T1'],
  ['Hạ tầng mạng', '192.168.20.4', 'ARUBA T3', '1C:28:AF:CB:AD:38', 'AP Firmware', '80, 443', 'Trần Tầng 3', 'Online', 'Phát wifi Mesh T2'],
  ['Hạ tầng mạng', '192.168.20.5', 'Gateway TTLock (G3)', '12:B8:5D:37:43:37', 'TTLock Embedded', 'Bluetooth Bridge', 'Cửa chính T1', 'Online', 'Cầu nối khóa thông minh TTLock'],
  ['Hạ tầng mạng', '192.168.20.6', 'ARUBA T2', 'E8:26:89:CB:1A:92', 'AP Firmware', '', '', 'Available', 'Dành cho AP tầng 3 hoặc switch phụ'],
  ['Máy chủ ảo hóa', '192.168.20.20', 'Home Assistant (HASS)', '8C:04:BA:9F:E0:F7', 'Home Assistant OS', '8123 (Web GUI)', 'PVE VM 100', 'Online', 'Trung tâm điều khiển nhà thông minh'],
  ['Máy chủ ảo hóa', '192.168.20.21', 'Proxmox VE Host', '22:32:4D:07:86:F6', 'Debian Linux / PVE', '8006 (Web GUI), 22', 'Bàn Kỹ Thuật', 'Online', 'Máy chủ Dual Xeon / 64GB RAM'],
  ['Máy chủ ảo hóa', '192.168.20.22', 'SLZB-06', '72:AF:09:A5:FA:40', 'HUB ZIGBEE', '6638', 'PVE VM 101', 'Online', 'Lưu trữ dữ liệu gia đình & backup'],
  ['Máy chủ ảo hóa', '192.168.20.23', 'OLLAMA-SERVER', 'BC:24:11:8D:98:67', 'OLLAMA', '11434', '', 'Online', 'Server AI'],
  ['Máy chủ ảo hóa', '192.168.20.24', 'Máy chủ web dashboard Mikrotik', 'BC:24:11:12:D7:01', 'COLIFY', '8001', 'PC server', 'Online', 'Máy chủ web'],
  ['Máy chủ ảo hóa', '192.168.20.25', 'Window server', 'BC:24:11:A2:5B:BF', 'Window server 2019', '3389', 'PC server', 'Online', 'Máy chủ window'],
  ['Máy chủ ảo hóa', '192.168.20.26', 'Frigate Server', 'BC:24:11:F2:77:60', 'Frigate', '5000', '', '', ''],
  ['Máy chủ ảo hóa', '192.168.20.27', 'Adguard Home', 'BC:24:11:2B:D3:BA', 'Adguard', '3000', '', '', ''],
  ['Máy chủ ảo hóa', '192.168.20.28', 'PostgreSQL', 'BC:24:11:42:CA:86', 'Aura grid', '3000', '', '', ''],
  ['IoT Tĩnh', '192.168.20.51', 'Tủ lạnh', 'F8:83:06:D4:5E:5F', 'Xiaomi', '', '', 'Online', ''],
  ['IoT Tĩnh', '192.168.20.52', 'Điều hòa T2', '', '', '', '', 'Online', ''],
  ['IoT Tĩnh', '192.168.20.53', 'Điều Hòa T3', '', '', '', '', 'Online', ''],
  ['IoT Tĩnh', '192.168.20.80', '', '', '', '', '', 'Online', ''],
  ['IoT Tĩnh', '192.168.20.90', '', '', '', '', '', 'Available', ''],
  ['DHCP Động', '192.168.20.150 - .254', 'Dải cấp động DHCP Pool', 'Tự động gán MAC', 'Windows, iOS, Android...', 'Tùy biến client', 'Toàn mạng', 'Active Range', 'Khoảng 105 IP dành cho thiết bị cá nhân/khách'],
  ['CAMERA', '192.168.30.2', 'Đầu ghi', '04:EE:CD:1E:42:61', 'HIKvision / Ezviz', '554 (RTSP), 8000, 80', 'Đầu ghi', '', 'Đài ghi Hik'],
  ['CAMERA', '192.168.30.3', 'Camera Cửa Chính', '8C:22:D2:5B:86:0E', 'HIKvision / Ezviz', '554 (RTSP), 8000, 80', 'Cửa chính', '', 'Camera ở cửa chính'],
  ['CAMERA', '192.168.20.7', 'Camera PK', 'AC:1C:26:E6:CF:B9', 'Ezviz Wifi', '554 (RTSP), 8000, 80', 'Cửa chính', '', 'Camera ở cửa chính'],
];

export async function ensureIpamDefaults() {
  await withTransaction(async () => {
    const partCount = await queryOne('SELECT COUNT(*)::int AS n FROM ip_partitions');
    if ((partCount?.n ?? 0) === 0) {
      for (const p of DEFAULT_PARTITIONS) {
        await query(
          `INSERT INTO ip_partitions (ten_phan_vung, dai_octet, dai_ip_day_du, tong_so_ip, phuong_thuc, mo_ta, thu_tu)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          p,
        );
      }
    }

    const recCount = await queryOne('SELECT COUNT(*)::int AS n FROM ip_records');
    if ((recCount?.n ?? 0) === 0) {
      for (const r of DEFAULT_RECORDS) {
        await query(
          `INSERT INTO ip_records (phan_vung, dia_chi_ip, ten_thiet_bi, dia_chi_mac, he_dieu_hanh, port_dich_vu, vi_tri, trang_thai, ghi_chu)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          r,
        );
      }
    }
  });
}

export const ipamRouter = express.Router();

// ===== Phân vùng (Partitions) =====

ipamRouter.get('/partitions', handle(async (_req, res) => {
  const items = await queryAll('SELECT * FROM ip_partitions ORDER BY thu_tu ASC, id ASC');
  res.json({ items });
}));

ipamRouter.post('/partitions', handle(async (req, res) => {
  const ten = str(req.body?.ten_phan_vung);
  if (!ten) throw bad('Vui lòng nhập tên phân vùng');
  const tong = Number.isFinite(Number(req.body?.tong_so_ip)) ? Math.max(0, Math.round(Number(req.body.tong_so_ip))) : 0;
  const thuTu = Number.isFinite(Number(req.body?.thu_tu)) ? Math.round(Number(req.body.thu_tu)) : 0;

  const row = await queryOne(
    `INSERT INTO ip_partitions (ten_phan_vung, dai_octet, dai_ip_day_du, tong_so_ip, phuong_thuc, mo_ta, thu_tu)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [ten, str(req.body?.dai_octet), str(req.body?.dai_ip_day_du), tong, str(req.body?.phuong_thuc), str(req.body?.mo_ta), thuTu],
  );
  res.status(201).json(row);
}));

ipamRouter.put('/partitions/:id', handle(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw bad('ID không hợp lệ');
  const existing = await queryOne('SELECT * FROM ip_partitions WHERE id = $1', [id]);
  if (!existing) throw notFound('Không tìm thấy phân vùng');

  const ten = str(req.body?.ten_phan_vung);
  if (!ten) throw bad('Vui lòng nhập tên phân vùng');
  const tong = Number.isFinite(Number(req.body?.tong_so_ip)) ? Math.max(0, Math.round(Number(req.body.tong_so_ip))) : existing.tong_so_ip;
  const thuTu = Number.isFinite(Number(req.body?.thu_tu)) ? Math.round(Number(req.body.thu_tu)) : existing.thu_tu;

  const row = await queryOne(
    `UPDATE ip_partitions
     SET ten_phan_vung = $1, dai_octet = $2, dai_ip_day_du = $3, tong_so_ip = $4,
         phuong_thuc = $5, mo_ta = $6, thu_tu = $7,
         cap_nhat_luc = to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS')
     WHERE id = $8
     RETURNING *`,
    [ten, str(req.body?.dai_octet), str(req.body?.dai_ip_day_du), tong, str(req.body?.phuong_thuc), str(req.body?.mo_ta), thuTu, id],
  );
  res.json(row);
}));

ipamRouter.delete('/partitions/:id', handle(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw bad('ID không hợp lệ');
  const row = await queryOne('DELETE FROM ip_partitions WHERE id = $1 RETURNING id', [id]);
  if (!row) throw notFound('Không tìm thấy phân vùng');
  res.json({ ok: true, id });
}));

// ===== Sổ quản lý IP chi tiết (Records) =====

ipamRouter.get('/records', handle(async (_req, res) => {
  const items = await queryAll('SELECT * FROM ip_records ORDER BY id ASC');
  res.json({ items });
}));

ipamRouter.post('/records', handle(async (req, res) => {
  const ip = str(req.body?.dia_chi_ip);
  if (!ip) throw bad('Vui lòng nhập địa chỉ IP');

  const row = await queryOne(
    `INSERT INTO ip_records (phan_vung, dia_chi_ip, ten_thiet_bi, dia_chi_mac, he_dieu_hanh, port_dich_vu, vi_tri, trang_thai, ghi_chu)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      str(req.body?.phan_vung),
      ip,
      str(req.body?.ten_thiet_bi),
      str(req.body?.dia_chi_mac),
      str(req.body?.he_dieu_hanh),
      str(req.body?.port_dich_vu),
      str(req.body?.vi_tri),
      str(req.body?.trang_thai),
      str(req.body?.ghi_chu),
    ],
  );
  res.status(201).json(row);
}));

ipamRouter.put('/records/:id', handle(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw bad('ID không hợp lệ');
  const existing = await queryOne('SELECT * FROM ip_records WHERE id = $1', [id]);
  if (!existing) throw notFound('Không tìm thấy bản ghi IP');

  const ip = str(req.body?.dia_chi_ip);
  if (!ip) throw bad('Vui lòng nhập địa chỉ IP');

  const row = await queryOne(
    `UPDATE ip_records
     SET phan_vung = $1, dia_chi_ip = $2, ten_thiet_bi = $3, dia_chi_mac = $4,
         he_dieu_hanh = $5, port_dich_vu = $6, vi_tri = $7, trang_thai = $8, ghi_chu = $9,
         cap_nhat_luc = to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS')
     WHERE id = $10
     RETURNING *`,
    [
      str(req.body?.phan_vung),
      ip,
      str(req.body?.ten_thiet_bi),
      str(req.body?.dia_chi_mac),
      str(req.body?.he_dieu_hanh),
      str(req.body?.port_dich_vu),
      str(req.body?.vi_tri),
      str(req.body?.trang_thai),
      str(req.body?.ghi_chu),
      id,
    ],
  );
  res.json(row);
}));

ipamRouter.delete('/records/:id', handle(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw bad('ID không hợp lệ');
  const row = await queryOne('DELETE FROM ip_records WHERE id = $1 RETURNING id', [id]);
  if (!row) throw notFound('Không tìm thấy bản ghi IP');
  res.json({ ok: true, id });
}));
