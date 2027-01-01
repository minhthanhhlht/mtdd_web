import { useEffect, useState } from 'react';
import { DatabaseBackup, KeyRound, Monitor, Moon, SlidersHorizontal, Sun, Users } from 'lucide-react';
import { useAuth } from '../components/AuthContext';
import DatabaseBackupPanel from '../components/DatabaseBackupPanel';
import TelegramConnectCard from '../components/TelegramConnectCard';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CopyButton,
  PageHeader,
  Tabs,
  useTheme,
  type ThemeMode,
} from '../components/ui';
import Accounts from './Accounts';

const THEME_OPTIONS: Array<{ mode: ThemeMode; label: string; icon: typeof Sun }> = [
  { mode: 'light', label: 'Sáng', icon: Sun },
  { mode: 'dark', label: 'Tối', icon: Moon },
  { mode: 'system', label: 'Theo hệ thống', icon: Monitor },
];

function getTabFromPath(pathname: string): string {
  if (pathname === '/settings/general') return 'general';
  if (pathname === '/settings/api') return 'api';
  if (pathname === '/settings/backup') return 'backup';
  return 'accounts';
}

export default function Settings() {
  const { user } = useAuth();
  const isAdmin = user?.vai_tro === 'admin';
  const [tab, setTab] = useState(() => getTabFromPath(window.location.pathname));
  const { mode, setMode } = useTheme();

  const handleTabChange = (nextTab: string) => {
    setTab(nextTab);
    const nextPath = `/settings/${nextTab}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
  };

  useEffect(() => {
    const onPopState = () => setTab(getTabFromPath(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Cài đặt" description="Quản lý tài khoản cá nhân, phân quyền và giao diện." />

      <Tabs
        variant="underline"
        value={tab}
        onChange={handleTabChange}
        items={[
          {
            value: 'accounts',
            label: (
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" />
                <span>Tài khoản</span>
              </span>
            ),
          },
          {
            value: 'general',
            label: (
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal className="size-4" />
                <span>Giao diện</span>
              </span>
            ),
          },
          {
            value: 'api',
            label: (
              <span className="inline-flex items-center gap-1.5">
                <KeyRound className="size-4" />
                <span>Kết nối API</span>
              </span>
            ),
          },
          ...(isAdmin
            ? [
                {
                  value: 'backup',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <DatabaseBackup className="size-4" />
                      <span>Sao lưu DB</span>
                    </span>
                  ),
                },
              ]
            : []),
        ]}
      />

      {tab === 'accounts' ? (
        <Accounts embedded />
      ) : tab === 'api' ? (
        <ExternalApiGuideCard />
      ) : tab === 'backup' && isAdmin ? (
        <DatabaseBackupPanel />
      ) : (
        <div className="space-y-5 max-w-3xl">
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle>Chế độ hiển thị</CardTitle>
              <CardDescription>
                Chọn giao diện sáng, tối hoặc tự động theo cài đặt của hệ điều hành.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {THEME_OPTIONS.map((opt) => {
                  const IconComp = opt.icon;
                  return (
                    <Button
                      key={opt.mode}
                      variant={mode === opt.mode ? 'primary' : 'secondary'}
                      onClick={() => setMode(opt.mode)}
                    >
                      <IconComp className="size-4" />
                      <span>{opt.label}</span>
                    </Button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
          <TelegramConnectCard />
        </div>
      )}
    </div>
  );
}

function ExternalApiGuideCard() {
  const endpoint = 'https://mtdd.io.vn/api/external/attendance';
  const curlExample = `curl -X POST ${endpoint} \\\n  -H "Authorization: Bearer <API key>" \\\n  -H "Content-Type: application/json" \\\n  -d '{"loai":"vao"}'`;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="size-4 text-primary" />
          Hướng dẫn kết nối từ bên ngoài (API)
        </CardTitle>
        <CardDescription>
          Dùng API key chấm công (tạo tại Quản lý Task → Sao lưu & Mẫu hoặc Chấm công) để điện thoại, Phím tắt iPhone, máy chấm công hoặc script tự gửi giờ vào/ra.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-fg-muted">
        <div className="space-y-1.5">
          <div className="font-semibold text-fg">Địa chỉ Endpoint</div>
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded bg-surface-muted px-2.5 py-1.5 font-mono text-xs text-fg border border-border break-all">
              {endpoint}
            </code>
            <CopyButton value={endpoint} />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="font-semibold text-fg">Xác thực Header</div>
          <p className="text-xs">
            Gửi <strong>POST</strong> kèm header{' '}
            <code className="font-mono text-fg">Authorization: Bearer &lt;API key&gt;</code> (hoặc{' '}
            <code className="font-mono text-fg">X-API-Key: &lt;API key&gt;</code>). Thời gian có múi giờ sẽ tự quy đổi sang giờ Việt Nam (UTC+7); bỏ trống thì lấy giờ lúc server nhận.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="font-semibold text-fg">Cách gọi chi tiết</div>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li>
              Body JSON (tùy chọn): <code className="font-mono text-fg">loai</code> ={' '}
              <code className="font-mono text-fg">vao</code> hoặc <code className="font-mono text-fg">ra</code> (bỏ trống thì tự đảo so với lượt trước),{' '}
              <code className="font-mono text-fg">thoi_gian</code> theo ISO 8601 (VD:{' '}
              <code className="font-mono text-fg">2026-12-29T08:30:00+07:00</code>, dùng trực tiếp định dạng ISO 8601 của Phím tắt iPhone),{' '}
              <code className="font-mono text-fg">ghi_chu</code>.
            </li>
            <li>
              Gọn hơn, không cần body:{' '}
              <code className="font-mono text-fg">POST {endpoint}/vao</code>,{' '}
              <code className="font-mono text-fg">/ra</code> hoặc{' '}
              <code className="font-mono text-fg">/toggle</code>.
            </li>
            <li>
              Xem trạng thái hiện tại:{' '}
              <code className="font-mono text-fg">GET {endpoint}/status</code>.
            </li>
          </ul>
        </div>

        <div className="space-y-1.5">
          <div className="font-semibold text-fg">Ví dụ cURL</div>
          <pre className="rounded bg-surface-muted p-3 font-mono text-xs text-fg border border-border overflow-x-auto">
            {curlExample}
          </pre>
        </div>
      </CardContent>
    </Card>
  );
}
