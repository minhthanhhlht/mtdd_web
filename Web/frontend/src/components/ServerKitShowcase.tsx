import { useState } from 'react';
import {
  Cpu,
  Database,
  Download,
  HardDrive,
  Moon,
  Network,
  Server,
  Sun,
  Terminal,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CopyButton,
  Button,
} from './ui';
import '../styles/serverkit-preview.css';

type ServerKitTheme = 'dark' | 'light';

interface SampleNode {
  id: string;
  name: string;
  ip: string;
  env: 'prod' | 'staging' | 'dev';
  status: 'running' | 'stopped';
  cpu: string;
  ram: string;
}

const SAMPLE_NODES: SampleNode[] = [
  { id: 'n1', name: 'proxmox-ve-01', ip: '192.168.20.10', env: 'prod', status: 'running', cpu: '24%', ram: '18.4 / 64 GB' },
  { id: 'n2', name: 'pg-mtdd-lxc', ip: '192.168.20.28', env: 'prod', status: 'running', cpu: '8%', ram: '1.2 / 16 GB' },
  { id: 'n3', name: 'staging-worker', ip: '192.168.20.42', env: 'staging', status: 'stopped', cpu: '0%', ram: '0 / 8 GB' },
];

const SERVERKIT_TOKENS_SNIPPET = `:root {
  --bg-body: #0a0b0e;
  --bg-sidebar: #0d0f15;
  --surface: #101218;
  --surface-2: #161922;
  --border: #23272f;
  --text: #e9ebf0;
  --text-dim: #9aa1af;
  --accent: #3b82f6;
  --accent-bright: #60a5fa;
  --sans: "Be Vietnam Pro", system-ui, -apple-system, sans-serif;
  --mono: "Be Vietnam Pro", system-ui, -apple-system, sans-serif;
}`;

const TOKEN_SWATCHES = [
  { name: '--bg-body', dark: '#0a0b0e', light: '#f6f7fb' },
  { name: '--surface', dark: '#101218', light: '#ffffff' },
  { name: '--surface-2', dark: '#161922', light: '#f6f7fb' },
  { name: '--border', dark: '#23272f', light: '#e2e6ef' },
  { name: '--accent', dark: '#3b82f6', light: '#3b82f6' },
  { name: '--green', dark: '#3ddc97', light: '#129b62' },
  { name: '--amber', dark: '#f5b945', light: '#c27803' },
  { name: '--red', dark: '#fb6f6f', light: '#dc2626' },
  { name: '--cyan', dark: '#49c7f0', light: '#0284c7' },
  { name: '--violet', dark: '#b07bf5', light: '#7c3aed' },
];

export default function ServerKitShowcase() {
  const [skTheme, setSkTheme] = useState<ServerKitTheme>('dark');
  const [filter, setFilter] = useState<'all' | 'running' | 'stopped'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>(['n2']);
  const [hostname, setHostname] = useState('pg-mtdd-lxc');

  const visibleNodes = SAMPLE_NODES.filter((n) => filter === 'all' || n.status === filter);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Terminal className="size-4 text-primary" />
                <span>ServerKit Design System — Blue Edition (v1.1)</span>
              </CardTitle>
              <CardDescription>
                Phong cách Infra Console (#3b82f6, Dark-First, Be Vietnam Pro + tabular-nums, namespace .sk-*). Toàn bộ khu vực preview bên dưới được cô lập CSS để không ảnh hưởng tới theme MTDD.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setSkTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              >
                {skTheme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
                <span>Preview: {skTheme === 'dark' ? 'Dark' : 'Light'}</span>
              </Button>
              <a
                href="/design/DESIGN_SYSTEM_RULES_BLUE.md"
                download="DESIGN_SYSTEM_RULES_BLUE.md"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-white shadow-sm transition hover:brightness-105"
              >
                <Download className="size-3.5" />
                <span>Tải Rule (.md)</span>
              </a>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-start justify-between gap-3 rounded-lg border border-border bg-surface-2/60 p-3">
            <pre className="overflow-x-auto text-xs font-mono text-fg leading-relaxed">{SERVERKIT_TOKENS_SNIPPET}</pre>
            <CopyButton value={SERVERKIT_TOKENS_SNIPPET} />
          </div>
        </CardContent>
      </Card>

      <div className="sk-scope p-4 sm:p-6 space-y-5" data-sk-theme={skTheme}>
        {/* 1. Token Swatches */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">1. Design Tokens ({skTheme === 'dark' ? 'Dark Default' : 'Light Mode'})</h3>
            <span className="sk-mono text-xs" style={{ color: 'var(--text-faint)' }}>
              Accent #3b82f6 · 4-Tier Text Ramp
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {TOKEN_SWATCHES.map((sw) => {
              const hex = skTheme === 'dark' ? sw.dark : sw.light;
              return (
                <div key={sw.name} className="sk-card flex items-center gap-2.5 p-2.5">
                  <span
                    className="size-7 shrink-0 rounded-md border"
                    style={{ background: hex, borderColor: 'var(--border-strong)' }}
                  />
                  <div className="min-w-0">
                    <div className="sk-mono truncate text-[11px] font-semibold">{sw.name}</div>
                    <div className="sk-mono text-[10px]" style={{ color: 'var(--text-faint)' }}>
                      {hex}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. KPI Band */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold">2. MetricCard / KPI Tile (.sk-kpiband · .sk-kpi)</h3>
          <div className="sk-kpiband">
            {[
              { icon: Cpu, label: 'CPU Cluster', value: '18.4%', trend: '+2.1%' },
              { icon: HardDrive, label: 'RAM Allocated', value: '19.6 GB', trend: '30.6%' },
              { icon: Database, label: 'PostgreSQL LXC', value: '2410', trend: 'Online' },
              { icon: Network, label: 'Throughput', value: '420 Mbps', trend: 'Stable' },
            ].map((item) => (
              <div key={item.label} className="sk-kpi">
                <div className="flex items-center gap-3">
                  <span className="sk-kpi__icon">
                    <item.icon className="size-4" />
                  </span>
                  <div>
                    <div className="text-[11px]" style={{ color: 'var(--text-dim)' }}>
                      {item.label}
                    </div>
                    <div className="sk-mono text-base font-semibold">{item.value}</div>
                  </div>
                </div>
                <span className="sk-state sk-state--accent">{item.trend}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Primitives & Buttons */}
        <div className="sk-card p-4 space-y-4">
          <h3 className="text-sm font-semibold">3. Primitives (.sk-pill · .sk-state · .sk-tag · .sk-btn)</h3>
          <div className="flex flex-wrap items-center gap-2">
            <span className="sk-pill sk-pill--green"><span className="sk-pill__dot" />Running</span>
            <span className="sk-pill sk-pill--amber"><span className="sk-pill__dot" />Pending</span>
            <span className="sk-pill sk-pill--red"><span className="sk-pill__dot" />Failed</span>
            <span className="sk-pill sk-pill--cyan"><span className="sk-pill__dot" />Syncing</span>
            <span className="sk-pill sk-pill--violet"><span className="sk-pill__dot" />Webhook</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="sk-state sk-state--green">HEALTHY</span>
            <span className="sk-state sk-state--amber">DEGRADED</span>
            <span className="sk-state sk-state--red">STOPPED</span>
            <span className="sk-state sk-state--cyan">RAM 64G</span>
            <span className="sk-state sk-state--accent">PRIMARY</span>
            <span className="sk-tag sk-tag--prod">PROD</span>
            <span className="sk-tag sk-tag--staging">STAGING</span>
            <span className="sk-tag sk-tag--dev">DEV</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="sk-btn sk-btn--primary">Deploy Stack</button>
            <button type="button" className="sk-btn sk-btn--secondary">Inspect Logs</button>
            <button type="button" className="sk-btn sk-btn--soft">Restart</button>
            <button type="button" className="sk-btn sk-btn--danger">Terminate</button>
            <button type="button" className="sk-btn sk-btn--ghost">Cancel</button>
          </div>
        </div>

        {/* 4. DataTable + Segmented Control + BulkBar */}
        <div className="sk-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="sk-seg">
              <button type="button" className={`sk-seg__btn ${filter === 'all' ? 'is-on' : ''}`} onClick={() => setFilter('all')}>
                All <span className="sk-seg__count">{SAMPLE_NODES.length}</span>
              </button>
              <button type="button" className={`sk-seg__btn ${filter === 'running' ? 'is-on' : ''}`} onClick={() => setFilter('running')}>
                Running <span className="sk-seg__count">2</span>
              </button>
              <button type="button" className={`sk-seg__btn ${filter === 'stopped' ? 'is-on' : ''}`} onClick={() => setFilter('stopped')}>
                Stopped <span className="sk-seg__count">1</span>
              </button>
            </div>
            <span className="sk-mono text-xs" style={{ color: 'var(--text-faint)' }}>
              .sk-dtable (High-Density)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="sk-dtable">
              <thead>
                <tr>
                  <th className="w-10" />
                  <th>Node / Host</th>
                  <th>IP Address</th>
                  <th>Env</th>
                  <th>Status</th>
                  <th>CPU</th>
                  <th>Memory</th>
                </tr>
              </thead>
              <tbody>
                {visibleNodes.map((node) => {
                  const checked = selectedIds.includes(node.id);
                  return (
                    <tr key={node.id} className={checked ? 'is-selected' : ''}>
                      <td>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(node.id)}
                          aria-label={`Select ${node.name}`}
                        />
                      </td>
                      <td className="font-medium">{node.name}</td>
                      <td className="sk-mono">{node.ip}</td>
                      <td>
                        <span className={`sk-tag sk-tag--${node.env}`}>{node.env.toUpperCase()}</span>
                      </td>
                      <td>
                        <span className={`sk-pill ${node.status === 'running' ? 'sk-pill--green' : 'sk-pill--red'}`}>
                          <span className="sk-pill__dot" />
                          {node.status === 'running' ? 'Running' : 'Stopped'}
                        </span>
                      </td>
                      <td className="sk-mono">{node.cpu}</td>
                      <td className="sk-mono">{node.ram}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {selectedIds.length > 0 && (
            <div className="flex justify-center p-3" style={{ borderTop: '1px solid var(--border-soft)' }}>
              <div className="sk-bulkbar">
                <span className="sk-mono text-xs font-semibold">{selectedIds.length} selected</span>
                <button type="button" className="sk-btn sk-btn--primary sk-btn--sm">Start</button>
                <button type="button" className="sk-btn sk-btn--secondary sk-btn--sm">Restart</button>
                <button type="button" className="sk-btn sk-btn--ghost sk-btn--sm" onClick={() => setSelectedIds([])}>
                  Clear Selection
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 5. Form Control Collision Prevention */}
        <div className="sk-card p-4">
          <h3 className="mb-3 text-sm font-semibold">5. Form Controls & Chống Đè Icon (.sk-input-wrapper · .has-icon-left)</h3>
          <div className="max-w-md">
            <label className="sk-label" htmlFor="sk-hostname-input">
              <span>TÊN HOSTNAME / MÁY ẢO</span>
              <span style={{ color: 'var(--red)' }}>*</span>
            </label>
            <div className="sk-input-wrapper">
              <span className="sk-input-icon--left">
                <Server className="size-4" />
              </span>
              <input
                id="sk-hostname-input"
                type="text"
                className="sk-input has-icon-left"
                value={hostname}
                onChange={(e) => setHostname(e.target.value)}
                placeholder="vd: debian-server"
              />
            </div>
            <p className="sk-help-text">
              Padding trái bắt buộc 38px + mô tả position: static để không bao giờ đè lên icon hay input.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
