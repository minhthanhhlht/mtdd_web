import { useId, type ReactNode } from 'react';
import { Card, CardContent, cn } from '../components/ui';

export type MetricTone = 'primary' | 'success' | 'info' | 'warning';

export interface MetricChartCardProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: ReactNode;
  data: number[];
  max?: number;
  tone?: MetricTone;
  unit?: string;
  className?: string;
}

const TONE_COLOR: Record<MetricTone, string> = {
  primary: 'var(--primary)',
  success: 'var(--success)',
  info: 'var(--info)',
  warning: 'var(--warning)',
};

export default function MetricChartCard({
  label,
  value,
  subValue,
  icon,
  data,
  max,
  tone = 'primary',
  className,
}: MetricChartCardProps) {
  const gradId = useId();
  const strokeColor = TONE_COLOR[tone];
  const pointsData = data.length > 0 ? data : [0];
  const computedMax = max ?? Math.max(1, ...pointsData) * 1.15;

  const width = 240;
  const height = 56;
  const padY = 4;
  const innerH = height - padY * 2;

  const coords = pointsData.map((val, idx) => {
    const x = pointsData.length === 1 ? width : (idx / (pointsData.length - 1)) * width;
    const ratio = Math.max(0, Math.min(1, val / computedMax));
    const y = padY + innerH - ratio * innerH;
    return { x, y };
  });

  const linePath = coords.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const last = coords[coords.length - 1];

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="p-4 pb-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-fg-muted">
          <span className="truncate">{label}</span>
          {icon && <span className="text-fg-subtle shrink-0">{icon}</span>}
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <div className="text-2xl font-bold tracking-tight tabular-nums text-fg">{value}</div>
          {subValue && <span className="text-xs text-fg-muted tabular-nums truncate">{subValue}</span>}
        </div>

        <div className="pt-1">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            className="w-full h-14 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            <line x1="0" y1={height / 2} x2={width} y2={height / 2} stroke="var(--border)" strokeDasharray="3 3" strokeWidth="1" />
            <line x1="0" y1={height - 1} x2={width} y2={height - 1} stroke="var(--border)" strokeWidth="1" />

            <path d={areaPath} fill={`url(#${gradId})`} />
            <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            {last && <circle cx={last.x} cy={last.y} r="3" fill={strokeColor} />}
          </svg>
        </div>
      </CardContent>
    </Card>
  );
}
