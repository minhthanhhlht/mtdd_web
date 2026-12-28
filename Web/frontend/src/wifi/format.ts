export function parseDuration(value: unknown): number {
  if (value === null || value === undefined || value === '') return 0;
  const s = String(value).trim();
  let total = 0;

  const colon = s.match(/^(?:(\d+)w)?(?:(\d+)d)?(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (colon) {
    total += colon[1] ? Number(colon[1]) * 7 * 86400 : 0;
    total += colon[2] ? Number(colon[2]) * 86400 : 0;
    total += Number(colon[3]) * 3600;
    total += Number(colon[4]) * 60;
    total += colon[5] ? Number(colon[5]) : 0;
    return total;
  }

  const wd = s.match(/^(?:(\d+)w)?(?:(\d+)d)?$/);
  if (wd && (wd[1] || wd[2])) {
    total += wd[1] ? Number(wd[1]) * 7 * 86400 : 0;
    total += wd[2] ? Number(wd[2]) * 86400 : 0;
    return total;
  }

  const re = /(\d+)([hms])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) !== null) {
    const n = Number(m[1]);
    if (m[2] === 'h') total += n * 3600;
    else if (m[2] === 'm') total += n * 60;
    else total += n;
  }
  return total;
}

export function formatDuration(value: unknown): string {
  if (value === null || value === undefined || String(value).trim() === '') return '—';
  if (typeof value === 'number') {
    const total = Math.max(0, Math.floor(value));
    const d = Math.floor(total / 86400);
    const h = Math.floor((total % 86400) / 3600);
    const m = Math.floor((total % 3600) / 60);
    const sec = total % 60;
    if (d > 0) return h > 0 ? `${d} ngày ${h} giờ` : `${d} ngày`;
    if (h > 0) return m > 0 ? `${h} giờ ${m} phút` : `${h} giờ`;
    if (m > 0) return sec > 0 ? `${m} phút ${sec}s` : `${m} phút`;
    return `${sec}s`;
  }
  const total = parseDuration(value);
  if (!total) return '0s';
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  if (d > 0) return h > 0 ? `${d} ngày ${h} giờ` : `${d} ngày`;
  if (h > 0) return m > 0 ? `${h} giờ ${m} phút` : `${h} giờ`;
  if (m > 0) return sec > 0 ? `${m} phút ${sec}s` : `${m} phút`;
  return `${sec}s`;
}

export function formatBytes(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return '—';
  if (n === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), units.length - 1);
  const v = n / Math.pow(1024, i);
  return `${v.toFixed(i >= 2 ? 1 : 0)} ${units[i]}`;
}

export function formatSpeed(bytesPerSec: unknown): string {
  if (bytesPerSec === null || bytesPerSec === undefined || bytesPerSec === '') return '0 B/s';
  const n = Number(bytesPerSec);
  if (!Number.isFinite(n) || n <= 0) return '0 B/s';
  const units = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
  const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), units.length - 1);
  const v = n / Math.pow(1024, i);
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatBitrate(mbpsValue: unknown): string {
  if (mbpsValue === null || mbpsValue === undefined || mbpsValue === '') return '0 Mbps';
  const mbps = Number(mbpsValue);
  if (!Number.isFinite(mbps) || mbps <= 0) return '0 Mbps';
  if (mbps >= 1000) return `${(mbps / 1000).toFixed(2)} Gbps`;
  if (mbps >= 1) return `${mbps.toFixed(mbps >= 10 ? 1 : 2)} Mbps`;
  const kbps = mbps * 1000;
  if (kbps >= 1) return `${kbps.toFixed(0)} Kbps`;
  return `${(kbps * 1000).toFixed(0)} bps`;
}
