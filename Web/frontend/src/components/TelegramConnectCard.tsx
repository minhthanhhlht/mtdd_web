import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, ExternalLink, Send, Settings2, Unlink } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Switch,
  useToast,
} from './ui';
import {
  getTelegramAdminConfig,
  getTelegramStatus,
  saveTelegramAdminConfig,
  startTelegramLink,
  testTelegramNotification,
  unlinkTelegram,
  updateTelegramSettings,
  type TelegramAdminConfig,
  type TelegramStatus,
} from '../api';
import { useAuth } from './AuthContext';

export default function TelegramConnectCard() {
  const { user } = useAuth();
  const isAdmin = user?.vai_tro === 'admin';
  const toast = useToast();

  const [status, setStatus] = useState<TelegramStatus | null>(null);
  const [adminCfg, setAdminCfg] = useState<TelegramAdminConfig | null>(null);
  const [showBotForm, setShowBotForm] = useState(false);
  const [botTokenInput, setBotTokenInput] = useState('');
  const [botEnabled, setBotEnabled] = useState(true);
  const [savingBot, setSavingBot] = useState(false);

  const [linking, setLinking] = useState(false);
  const [waitingLink, setWaitingLink] = useState(false);
  const [testing, setTesting] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [notifyTime, setNotifyTime] = useState('16:00');
  const [enabled, setEnabled] = useState(true);
  const [skipWeekends, setSkipWeekends] = useState(true);
  const [skipLeave, setSkipLeave] = useState(true);

  const pollRef = useRef<number | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    setWaitingLink(false);
  }, []);

  const load = useCallback(async () => {
    try {
      const st = await getTelegramStatus();
      setStatus(st);
      if (st.telegram) {
        setNotifyTime(st.telegram.notifyTime || '16:00');
        setEnabled(st.telegram.enabled);
        setSkipWeekends(st.telegram.skipWeekends);
        setSkipLeave(st.telegram.skipLeave);
        stopPolling();
      }
      if (isAdmin) {
        const cfg = await getTelegramAdminConfig();
        setAdminCfg(cfg);
        setBotEnabled(cfg.enabled);
      }
    } catch {
      // ignore initial load errors
    }
  }, [isAdmin, stopPolling]);

  useEffect(() => {
    load();
    return () => stopPolling();
  }, [load, stopPolling]);

  const handleSaveBot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBot(true);
    try {
      const res = await saveTelegramAdminConfig({
        botToken: botTokenInput.trim() || undefined,
        enabled: botEnabled,
      });
      setAdminCfg(res);
      setBotTokenInput('');
      setShowBotForm(false);
      toast.success(res.configured ? `Đã lưu Bot @${res.botUsername}` : 'Đã cập nhật cấu hình Bot');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu Bot Token thất bại');
    } finally {
      setSavingBot(false);
    }
  };

  const handleStartLink = async () => {
    setLinking(true);
    try {
      const res = await startTelegramLink();
      window.open(res.url, '_blank', 'noopener,noreferrer');
      setWaitingLink(true);
      toast.info('Đã mở Telegram — hãy bấm nút Start trong Telegram để hoàn tất liên kết.');

      stopPolling();
      setWaitingLink(true);
      let ticks = 0;
      pollRef.current = window.setInterval(async () => {
        ticks += 1;
        try {
          const next = await getTelegramStatus();
          if (next.linked) {
            setStatus(next);
            if (next.telegram) {
              setNotifyTime(next.telegram.notifyTime || '16:00');
              setEnabled(next.telegram.enabled);
              setSkipWeekends(next.telegram.skipWeekends);
              setSkipLeave(next.telegram.skipLeave);
            }
            stopPolling();
            toast.success('Đã liên kết Telegram thành công!');
            return;
          }
        } catch {
          // ignore transient poll error
        }
        if (ticks >= 30) {
          stopPolling();
        }
      }, 2500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tạo được link liên kết Telegram');
    } finally {
      setLinking(false);
    }
  };

  const handleSaveNotifySettings = async (patch?: {
    enabled?: boolean;
    notifyTime?: string;
    skipWeekends?: boolean;
    skipLeave?: boolean;
  }) => {
    setSavingSettings(true);
    try {
      const res = await updateTelegramSettings({
        enabled: patch?.enabled ?? enabled,
        notifyTime: patch?.notifyTime ?? notifyTime,
        skipWeekends: patch?.skipWeekends ?? skipWeekends,
        skipLeave: patch?.skipLeave ?? skipLeave,
      });
      setStatus((prev) => (prev ? { ...prev, telegram: res.telegram } : prev));
      toast.success('Đã lưu cài đặt thông báo Telegram');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lưu thất bại');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      await testTelegramNotification();
      toast.success('Đã gửi tin nhắn chấm công thử về Telegram!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gửi thử thất bại');
    } finally {
      setTesting(false);
    }
  };

  const handleUnlink = async () => {
    try {
      await unlinkTelegram();
      toast.success('Đã hủy liên kết Telegram');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Hủy liên kết thất bại');
    }
  };

  const tg = status?.telegram;
  const tgLabel = tg?.username ? `@${tg.username}` : tg?.firstName || tg?.chatId || '';

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Bell className="size-4 text-primary" />
              <span>Thông báo chấm công qua Telegram</span>
              {status?.linked ? (
                <Badge tone="success">Đã liên kết {tgLabel}</Badge>
              ) : (
                <Badge tone="slate">Chưa liên kết</Badge>
              )}
            </CardTitle>
            <CardDescription>
              Liên kết 1 lần dùng lâu dài; hệ thống tự động gửi báo cáo giờ vào/ra &amp; dự kiến ra về lúc 16:00 hàng ngày.
            </CardDescription>
          </div>
          {isAdmin && (
            <Button type="button" size="sm" variant="ghost" onClick={() => setShowBotForm((v) => !v)}>
              <Settings2 className="size-4" />
              <span>{adminCfg?.configured ? `Bot: @${adminCfg.botUsername}` : 'Cấu hình Bot'}</span>
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {isAdmin && (showBotForm || !status?.botConfigured) && (
          <form onSubmit={handleSaveBot} className="space-y-3 rounded-lg border border-border bg-surface-2/50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-fg">
                Cấu hình Bot Telegram chung (Admin — lấy Token từ @BotFather)
              </div>
              {adminCfg?.configured && (
                <span className="text-xs text-fg-muted font-mono">
                  Hiện tại: @{adminCfg.botUsername} ({adminCfg.maskedToken})
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Bot Token" className="min-w-[240px] flex-1">
                <Input
                  type="password"
                  value={botTokenInput}
                  onChange={(e) => setBotTokenInput(e.target.value)}
                  placeholder={adminCfg?.configured ? 'Nhập token mới nếu muốn đổi...' : 'VD: 123456789:ABCdef...'}
                />
              </Field>
              <div className="flex items-center gap-2 pb-1">
                <Switch checked={botEnabled} onChange={setBotEnabled} />
                <span className="text-xs text-fg-muted">Bật Bot</span>
              </div>
              <Button type="submit" size="sm" disabled={savingBot}>
                Lưu Bot
              </Button>
            </div>
          </form>
        )}

        {!status?.botConfigured ? (
          <p className="text-sm text-fg-muted">
            {isAdmin
              ? 'Hãy nhập Bot Token từ @BotFather ở trên để kích hoạt nút Liên kết Telegram.'
              : 'Admin chưa cấu hình Bot Telegram cho hệ thống.'}
          </p>
        ) : !status.linked ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-2/40 p-3.5">
            <div className="text-sm text-fg-muted">
              Bấm nút bên cạnh để mở Bot <strong>@{status.botUsername}</strong>, sau đó bấm <strong>Start</strong> trong Telegram là tự liên kết xong.
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" onClick={handleStartLink} disabled={linking}>
                <ExternalLink className="size-4" />
                <span>{waitingLink ? 'Đang chờ bấm Start...' : 'Liên kết Telegram'}</span>
              </Button>
              {waitingLink && (
                <Button type="button" size="sm" variant="ghost" onClick={load}>
                  Kiểm tra lại
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/30 bg-[var(--success-soft)]/40 px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-sm text-[var(--success-fg)]">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>
                  Đang liên kết với <strong>{tgLabel}</strong>
                  {tg?.lastSentDate &&
                    ` · Gửi gần nhất: ${tg.lastSentDate.slice(8, 10)}/${tg.lastSentDate.slice(5, 7)}/${tg.lastSentDate.slice(0, 4)}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" variant="secondary" disabled={testing} onClick={handleTest}>
                  <Send className="size-3.5" />
                  <span>Gửi thử ngay</span>
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={handleUnlink}>
                  <Unlink className="size-3.5 text-danger" />
                  <span className="text-danger">Hủy liên kết</span>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-stretch">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3.5 py-2.5">
                <span className="text-xs font-medium text-fg">Bật thông báo hàng ngày</span>
                <Switch
                  checked={enabled}
                  onChange={(v) => {
                    setEnabled(v);
                    handleSaveNotifySettings({ enabled: v });
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3.5 py-2">
                <span className="text-xs font-medium text-fg whitespace-nowrap">Giờ gửi</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="time"
                    value={notifyTime}
                    onChange={(e) => setNotifyTime(e.target.value)}
                    className="h-7 rounded-md border border-border bg-surface px-2 text-xs text-fg tabular-nums outline-none focus:border-primary"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="h-7 px-2.5 text-xs"
                    disabled={savingSettings}
                    onClick={() => handleSaveNotifySettings()}
                  >
                    Lưu
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3.5 py-2.5">
                <span className="text-xs font-medium text-fg">Bỏ qua T7 &amp; CN</span>
                <Switch
                  checked={skipWeekends}
                  onChange={(v) => {
                    setSkipWeekends(v);
                    handleSaveNotifySettings({ skipWeekends: v });
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3.5 py-2.5">
                <span className="text-xs font-medium text-fg">Bỏ qua ngày nghỉ</span>
                <Switch
                  checked={skipLeave}
                  onChange={(v) => {
                    setSkipLeave(v);
                    handleSaveNotifySettings({ skipLeave: v });
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
