// Liên kết Telegram 1 chạm (Deep Link /start) & gửi báo cáo chấm công tự động lúc 16:00 hàng ngày (PostgreSQL).
import crypto from 'node:crypto';
import express from 'express';
import { enforceAdmin, handle } from './auth.js';
import { nowText, summarize } from './attendance.js';
import { query, queryAll, queryOne } from './db.js';

const APP_KEY = 'telegram_bot_config';
const LINK_TTL_MS = 10 * 60 * 1000;
const pendingLinks = new Map(); // token -> { userId, expiresAt }

let cachedBotConfig = null;
let pollerStarted = false;
let pollerOffset = 0;
let schedulerTimer = null;

function bad(message) {
  const error = new Error(message);
  error.invalid = true;
  return error;
}

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function vnNowParts() {
  const now = new Date();
  const vn = new Date(now.getTime() + 7 * 3600000);
  const pad2 = (n) => String(n).padStart(2, '0');
  const day = `${vn.getUTCFullYear()}-${pad2(vn.getUTCMonth() + 1)}-${pad2(vn.getUTCDate())}`;
  const hm = `${pad2(vn.getUTCHours())}:${pad2(vn.getUTCMinutes())}`;
  const dow = vn.getUTCDay(); // 0=Sun, 6=Sat
  return { day, hm, dow };
}

function hmToMinutes(hm) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(hm || ''));
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function formatMinutes(total) {
  if (!total) return '0 phút';
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (hours === 0) return `${mins} phút`;
  return mins === 0 ? `${hours} giờ` : `${hours} giờ ${String(mins).padStart(2, '0')} phút`;
}

function maskToken(token) {
  if (!token) return '';
  if (token.length <= 12) return '••••••';
  return `${token.slice(0, 6)}••••••${token.slice(-4)}`;
}

async function loadBotConfig() {
  if (cachedBotConfig) return cachedBotConfig;
  const row = await queryOne('SELECT value FROM app_settings WHERE key = $1', [APP_KEY]);
  const dbVal = row?.value && typeof row.value === 'object' ? row.value : {};
  const envToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const envUsername = (process.env.TELEGRAM_BOT_USERNAME || '').trim().replace(/^@/, '');
  cachedBotConfig = {
    botToken: String(dbVal.botToken || envToken || '').trim(),
    botUsername: String(dbVal.botUsername || envUsername || '').trim().replace(/^@/, ''),
    enabled: dbVal.enabled !== undefined ? Boolean(dbVal.enabled) : Boolean(dbVal.botToken || envToken),
  };
  return cachedBotConfig;
}

async function saveBotConfig(next) {
  await query(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ($1, $2::jsonb, to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS'))
     ON CONFLICT (key) DO UPDATE SET
       value = EXCLUDED.value,
       updated_at = EXCLUDED.updated_at`,
    [APP_KEY, JSON.stringify(next)],
  );
  cachedBotConfig = next;
  return next;
}

async function tgApi(botToken, method, payload = null, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
      method: payload ? 'POST' : 'GET',
      headers: payload ? { 'Content-Type': 'application/json' } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
      signal: controller.signal,
    });
    const data = await res.json();
    if (!data.ok) {
      throw new Error(data.description || `Telegram API error (${method})`);
    }
    return data.result;
  } finally {
    clearTimeout(timer);
  }
}

async function sendTelegramMessage(botToken, chatId, text) {
  return tgApi(botToken, 'sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  });
}

async function getUserTelegram(userId) {
  const row = await queryOne('SELECT settings FROM user_settings WHERE user_id = $1', [userId]);
  const tg = row?.settings?.telegram;
  return tg && typeof tg === 'object' ? tg : null;
}

async function saveUserTelegram(userId, tgObj) {
  await query(
    `INSERT INTO user_settings (user_id, settings, updated_at)
     VALUES ($1, $2::jsonb, to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS'))
     ON CONFLICT (user_id) DO UPDATE SET
       settings = COALESCE(user_settings.settings, '{}'::jsonb) || EXCLUDED.settings,
       updated_at = EXCLUDED.updated_at`,
    [userId, JSON.stringify({ telegram: tgObj })],
  );
}

async function clearUserTelegram(userId) {
  await query(
    `UPDATE user_settings
     SET settings = COALESCE(settings, '{}'::jsonb) - 'telegram',
         updated_at = to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS')
     WHERE user_id = $1`,
    [userId],
  );
}

function buildAttendanceMessage(day, summary, isTest = false) {
  const dayDisplay = `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;
  const prefix = isTest ? '🧪 <b>[GỬI THỬ]</b> ' : '';
  if (!summary) {
    return `${prefix}📅 <b>Chấm công ngày ${dayDisplay}</b>\n\n• Trạng thái: <b>Chưa có lượt chấm công nào</b>\n• Đừng quên quẹt thẻ / chấm công nhé!`;
  }
  if (summary.nghi === 'ca_ngay' && summary.so_lan_vao === 0) {
    return `${prefix}📅 <b>Chấm công ngày ${dayDisplay}</b>\n\n• Trạng thái: <b>Nghỉ cả ngày</b>`;
  }

  const lines = [`${prefix}📅 <b>Chấm công ngày ${dayDisplay}</b>`, ''];
  const statusText = summary.dang_o_cong_ty
    ? '🟢 Đang ở công ty'
    : summary.so_lan_vao > 0
      ? '⚪ Đang ở ngoài công ty'
      : '🔴 Chưa vào công ty';
  lines.push(`• Trạng thái: <b>${statusText}</b>`);
  if (summary.vao_dau) lines.push(`• Vào đầu: <code>${summary.vao_dau.slice(11, 19)}</code> (${summary.so_lan_vao} lần vào)`);
  lines.push(`• Trong văn phòng: <b>${formatMinutes(summary.tong_phut)}</b>`);
  if (summary.du_gio) {
    lines.push(`• Kết quả: ✅ <b>Đủ ${formatMinutes(summary.yeu_cau_phut)}</b>${summary.du_phut > 0 ? ` (dư ${formatMinutes(summary.du_phut)})` : ''}`);
  } else {
    lines.push(`• Còn thiếu: <b>${formatMinutes(summary.thieu_phut)}</b>`);
  }
  if (summary.ra_som_nhat) {
    const leaveStr = summary.co_the_ra_ngay
      ? '✅ Có thể ra về ngay'
      : `⏰ Dự kiến ra (+3p): <code>${summary.ra_som_nhat.slice(11, 19)}</code>`;
    lines.push(`• ${leaveStr}`);
  }
  if (Array.isArray(summary.canh_bao) && summary.canh_bao.length > 0) {
    lines.push(`• ⚠️ Lưu ý: ${summary.canh_bao.join('; ')}`);
  }
  return lines.join('\n');
}

async function handleIncomingUpdate(botToken, update) {
  const msg = update?.message;
  if (!msg || typeof msg.text !== 'string') return;
  const text = msg.text.trim();
  if (!text.startsWith('/start')) return;

  const parts = text.split(/\s+/);
  const token = parts[1];
  const chatId = String(msg.chat.id);
  if (!token) {
    await sendTelegramMessage(
      botToken,
      chatId,
      '👋 Xin chào! Để liên kết với tài khoản MTDD, hãy bấm nút <b>Liên kết Telegram</b> ngay trên web MTDD.',
    ).catch(() => {});
    return;
  }

  const pending = pendingLinks.get(token);
  if (!pending || Date.now() > pending.expiresAt) {
    pendingLinks.delete(token);
    await sendTelegramMessage(
      botToken,
      chatId,
      '⚠️ Mã liên kết không hợp lệ hoặc đã hết hạn (10 phút). Vui lòng bấm <b>Liên kết Telegram</b> lại trên web MTDD.',
    ).catch(() => {});
    return;
  }

  pendingLinks.delete(token);
  const existing = await getUserTelegram(pending.userId);
  const username = msg.from?.username || msg.chat?.username || '';
  const firstName = [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ').trim();
  const linkedAt = await nowText();

  await saveUserTelegram(pending.userId, {
    chatId,
    username,
    firstName,
    linkedAt,
    enabled: existing?.enabled ?? true,
    notifyTime: existing?.notifyTime || '16:00',
    skipWeekends: existing?.skipWeekends ?? true,
    skipLeave: existing?.skipLeave ?? true,
    lastSentDate: existing?.lastSentDate || null,
  });

  const label = username ? `@${username}` : firstName || chatId;
  await sendTelegramMessage(
    botToken,
    chatId,
    `✅ <b>Liên kết thành công!</b>\nTài khoản Telegram <b>${label}</b> đã được gắn vào MTDD.\nHệ thống sẽ tự động gửi thông báo chấm công lúc <b>${existing?.notifyTime || '16:00'}</b> hàng ngày.`,
  ).catch(() => {});
}

export function startTelegramBot() {
  if (pollerStarted) return;
  pollerStarted = true;

  const loop = async () => {
    while (true) {
      let waitMs = 3000;
      try {
        const cfg = await loadBotConfig();
        if (cfg.enabled && cfg.botToken) {
          const updates = await tgApi(
            cfg.botToken,
            `getUpdates?offset=${pollerOffset}&timeout=20&allowed_updates=${encodeURIComponent(JSON.stringify(['message']))}`,
            null,
            25000,
          );
          if (Array.isArray(updates)) {
            for (const u of updates) {
              if (typeof u.update_id === 'number' && u.update_id >= pollerOffset) {
                pollerOffset = u.update_id + 1;
              }
              await handleIncomingUpdate(cfg.botToken, u);
            }
          }
          waitMs = 500;
        }
      } catch (err) {
        if (!String(err?.name || '').includes('Abort')) {
          console.error('[telegram-poller]', err.message);
        }
        waitMs = 5000;
      }
      await new Promise((r) => setTimeout(r, waitMs));
    }
  };
  loop().catch((err) => console.error('[telegram-poller] fatal:', err));
}

export function startTelegramScheduler() {
  if (schedulerTimer) return;
  schedulerTimer = setInterval(async () => {
    try {
      const cfg = await loadBotConfig();
      if (!cfg.enabled || !cfg.botToken) return;

      const { day, hm, dow } = vnNowParts();
      const nowMin = hmToMinutes(hm);
      const isWeekend = dow === 0 || dow === 6;

      const rows = await queryAll(
        "SELECT user_id, settings->'telegram' AS tg FROM user_settings WHERE settings->'telegram'->>'chatId' IS NOT NULL",
      );

      for (const row of rows) {
        const tg = row.tg;
        if (!tg || !tg.chatId || tg.enabled === false) continue;
        if (tg.lastSentDate === day) continue;
        if (tg.skipWeekends !== false && isWeekend) continue;

        const targetMin = hmToMinutes(tg.notifyTime || '16:00');
        if (targetMin === null) continue;
        const diff = nowMin - targetMin;
        if (diff < 0 || diff >= 5) continue;

        const items = await summarize(row.user_id, day, day);
        const summary = items[0] ?? null;
        if (tg.skipLeave !== false && summary?.nghi === 'ca_ngay' && summary.so_lan_vao === 0) {
          await saveUserTelegram(row.user_id, { ...tg, lastSentDate: day });
          continue;
        }

        const msg = buildAttendanceMessage(day, summary, false);
        await sendTelegramMessage(cfg.botToken, tg.chatId, msg);
        await saveUserTelegram(row.user_id, { ...tg, lastSentDate: day });
        console.log(`[telegram-scheduler] Đã gửi chấm công ${day} cho user_id=${row.user_id}`);
      }
    } catch (err) {
      console.error('[telegram-scheduler]', err.message);
    }
  }, 30000);
}

// ===== Router (/api/telegram) =====

export const telegramRouter = express.Router();

telegramRouter.get(
  '/admin/config',
  enforceAdmin,
  handle(async (_req, res) => {
    const cfg = await loadBotConfig();
    res.json({
      configured: Boolean(cfg.botToken),
      botUsername: cfg.botUsername,
      maskedToken: maskToken(cfg.botToken),
      enabled: cfg.enabled,
    });
  }),
);

telegramRouter.put(
  '/admin/config',
  enforceAdmin,
  handle(async (req, res) => {
    const body = req.body ?? {};
    const current = await loadBotConfig();
    const rawToken = body.botToken !== undefined ? String(body.botToken).trim() : current.botToken;
    const enabled = body.enabled !== undefined ? Boolean(body.enabled) : true;

    let botUsername = current.botUsername;
    if (rawToken) {
      const me = await tgApi(rawToken, 'getMe').catch((err) => {
        throw fail(400, `Bot Token không hợp lệ: ${err.message}`);
      });
      botUsername = String(me.username || '').trim();
    } else {
      botUsername = '';
    }

    const saved = await saveBotConfig({ botToken: rawToken, botUsername, enabled });
    res.json({
      configured: Boolean(saved.botToken),
      botUsername: saved.botUsername,
      maskedToken: maskToken(saved.botToken),
      enabled: saved.enabled,
    });
  }),
);

telegramRouter.get(
  '/status',
  handle(async (req, res) => {
    const cfg = await loadBotConfig();
    const tg = await getUserTelegram(req.user.id);
    res.json({
      botConfigured: Boolean(cfg.enabled && cfg.botToken && cfg.botUsername),
      botUsername: cfg.botUsername || '',
      linked: Boolean(tg?.chatId),
      telegram: tg
        ? {
            chatId: tg.chatId,
            username: tg.username || '',
            firstName: tg.firstName || '',
            linkedAt: tg.linkedAt || '',
            enabled: tg.enabled !== false,
            notifyTime: tg.notifyTime || '16:00',
            skipWeekends: tg.skipWeekends !== false,
            skipLeave: tg.skipLeave !== false,
            lastSentDate: tg.lastSentDate || null,
          }
        : null,
    });
  }),
);

telegramRouter.post(
  '/link/start',
  handle(async (req, res) => {
    const cfg = await loadBotConfig();
    if (!cfg.enabled || !cfg.botToken || !cfg.botUsername) {
      throw fail(400, 'Admin chưa cấu hình Bot Telegram cho hệ thống');
    }
    for (const [k, v] of pendingLinks.entries()) {
      if (Date.now() > v.expiresAt) pendingLinks.delete(k);
    }
    const token = `tg_${crypto.randomBytes(12).toString('hex')}`;
    pendingLinks.set(token, { userId: req.user.id, expiresAt: Date.now() + LINK_TTL_MS });
    res.json({
      url: `https://t.me/${cfg.botUsername}?start=${token}`,
      botUsername: cfg.botUsername,
      expiresInSeconds: Math.round(LINK_TTL_MS / 1000),
    });
  }),
);

telegramRouter.put(
  '/settings',
  handle(async (req, res) => {
    const tg = await getUserTelegram(req.user.id);
    if (!tg?.chatId) throw bad('Bạn chưa liên kết tài khoản Telegram');
    const body = req.body ?? {};
    const notifyTime = body.notifyTime !== undefined ? String(body.notifyTime).trim() : tg.notifyTime || '16:00';
    if (!/^\d{2}:\d{2}$/.test(notifyTime) || hmToMinutes(notifyTime) === null || hmToMinutes(notifyTime) >= 1440) {
      throw bad('Giờ gửi phải có dạng HH:MM (00:00 – 23:59)');
    }
    const next = {
      ...tg,
      enabled: body.enabled !== undefined ? Boolean(body.enabled) : tg.enabled !== false,
      notifyTime,
      skipWeekends: body.skipWeekends !== undefined ? Boolean(body.skipWeekends) : tg.skipWeekends !== false,
      skipLeave: body.skipLeave !== undefined ? Boolean(body.skipLeave) : tg.skipLeave !== false,
    };
    await saveUserTelegram(req.user.id, next);
    res.json({ telegram: next });
  }),
);

telegramRouter.post(
  '/unlink',
  handle(async (req, res) => {
    await clearUserTelegram(req.user.id);
    res.json({ ok: true });
  }),
);

telegramRouter.post(
  '/test',
  handle(async (req, res) => {
    const cfg = await loadBotConfig();
    if (!cfg.enabled || !cfg.botToken) throw fail(400, 'Bot Telegram chưa được cấu hình');
    const tg = await getUserTelegram(req.user.id);
    if (!tg?.chatId) throw bad('Bạn chưa liên kết tài khoản Telegram');
    const { day } = vnNowParts();
    const items = await summarize(req.user.id, day, day);
    const msg = buildAttendanceMessage(day, items[0] ?? null, true);
    await sendTelegramMessage(cfg.botToken, tg.chatId, msg);
    res.json({ ok: true });
  }),
);
