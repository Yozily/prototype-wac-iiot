import React from 'react';
import {
  Cpu,
  Eye,
  GitBranch,
  Lock,
  Network,
  Radio,
  Server,
  ShieldAlert,
  Unlock,
  WifiOff,
} from './Icons';
import type { DeviceRole, EntityStatus } from '../../types/iiot';
import { getRiskVisualLevel, getSignalBars, type RiskLevel } from '../../utils/visualMetrics';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { cn } from '../../lib/utils';

/* === 1. Animated Graphic Status Beacon === */
const BEACON_TONE: Record<
  EntityStatus,
  { core: string; halo: string; ring: string }
> = {
  online: {
    core: 'bg-jewel-emerald',
    halo: 'bg-jewel-emerald/45',
    ring: 'ring-jewel-emerald/25',
  },
  warning: {
    core: 'bg-jewel-amber',
    halo: 'bg-jewel-amber/40',
    ring: 'ring-jewel-amber/25',
  },
  offline: {
    core: 'bg-muted-foreground/55',
    halo: 'bg-transparent',
    ring: 'ring-border',
  },
  error: {
    core: 'bg-destructive',
    halo: 'bg-destructive/45',
    ring: 'ring-destructive/25',
  },
};

export function StatusBeacon({
  status,
  label,
  compact = false,
  className = '',
}: {
  status: EntityStatus;
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useAppPreferences();
  const tone = BEACON_TONE[status];
  const translated = label ? t(label) : undefined;
  const animated = status === 'online' || status === 'error';

  return (
    <span
      title={translated}
      className={cn(
        'inline-flex items-center gap-2 text-[12px] text-muted-foreground whitespace-nowrap select-none',
        className
      )}
    >
      <span className="relative inline-flex h-4 w-4 items-center justify-center shrink-0 overflow-hidden">
        {animated && (
          <span
            className={cn(
              'absolute h-1.5 w-1.5 rounded-full animate-status-beacon',
              tone.halo
            )}
          />
        )}
        {status === 'offline' ? (
          <span className="h-2 w-2 rounded-full border-[1.5px] border-muted-foreground/70 bg-transparent" />
        ) : (
          <span className={cn('relative h-1.5 w-1.5 rounded-full', tone.core)} />
        )}
      </span>
      {!compact && translated && <span className="leading-none">{translated}</span>}
    </span>
  );
}

/* === 2. 4-Bar Link Signal Strength Graphic === */
const SIGNAL_COLORS = {
  emerald: 'bg-jewel-emerald',
  cobalt: 'bg-jewel-cobalt',
  amber: 'bg-jewel-amber',
  muted: 'bg-border',
} as const;

export function SignalStrengthBars({
  latencyMs,
  status,
  showLatency = true,
  className = '',
}: {
  latencyMs: number;
  status: EntityStatus;
  showLatency?: boolean;
  className?: string;
}) {
  const { locale } = useAppPreferences();
  const info = getSignalBars(latencyMs, status);
  const heights = [4, 7, 10, 13];
  const tooltip =
    locale === 'en-US'
      ? `${info.labelEn}${latencyMs > 0 ? ` · ${latencyMs} ms` : ''}`
      : `${info.labelZh}${latencyMs > 0 ? ` · ${latencyMs} ms` : ''}`;

  return (
    <span
      title={tooltip}
      className={cn('inline-flex items-end gap-1.5 select-none', className)}
    >
      <span className="inline-flex items-end gap-[2px] h-[13px]" aria-hidden="true">
        {heights.map((h, i) => {
          const active = i < info.bars;
          return (
            <span
              key={h}
              style={{ height: `${h}px` }}
              className={cn(
                'w-[2.5px] rounded-full transition-all duration-300',
                active ? SIGNAL_COLORS[info.tone] : 'bg-border'
              )}
            />
          );
        })}
      </span>
      {showLatency && (
        <span className="text-[11px] font-num text-muted-foreground leading-none">
          {status === 'offline' || latencyMs <= 0 ? '—' : `${latencyMs}ms`}
        </span>
      )}
    </span>
  );
}

/* === 3. Stepped Graphic Risk Level Meter (L0–L3) === */
const RISK_TONE = {
  emerald: { bar: 'bg-jewel-emerald', text: 'text-jewel-emerald' },
  cobalt: { bar: 'bg-jewel-cobalt', text: 'text-jewel-cobalt' },
  amber: { bar: 'bg-jewel-amber', text: 'text-jewel-amber' },
  red: { bar: 'bg-destructive', text: 'text-destructive' },
} as const;

export function RiskLevelBars({
  level,
  showText = false,
  className = '',
}: {
  level: RiskLevel;
  showText?: boolean;
  className?: string;
}) {
  const { locale } = useAppPreferences();
  const meta = getRiskVisualLevel(level);
  const tone = RISK_TONE[meta.tone];
  const label = locale === 'en-US' ? `${level} · ${meta.shortEn}` : `${level} · ${meta.shortZh}`;

  return (
    <span
      title={label}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[7px] px-2 py-0.5 border border-border bg-secondary/70 select-none',
        className
      )}
    >
      <span className="inline-flex items-center gap-[2px]" aria-hidden="true">
        {[1, 2, 3, 4].map((seg) => (
          <span
            key={seg}
            className={cn(
              'h-2.5 w-[3.5px] rounded-[1.5px] transition-colors',
              seg <= meta.segments ? tone.bar : 'bg-border'
            )}
          />
        ))}
      </span>
      <span className={cn('text-[11px] font-semibold font-num leading-none', tone.text)}>
        {level}
      </span>
      {meta.locked && <Lock className="w-3 h-3 text-destructive shrink-0" />}
      {showText && (
        <span className="text-[11px] text-muted-foreground leading-none">
          {locale === 'en-US' ? meta.shortEn : meta.shortZh}
        </span>
      )}
    </span>
  );
}

/* === 4. Control Mode Graphic Indicator (Remote Radio vs Local Lock) === */
export function ControlModeGlyph({
  mode,
  compact = false,
  className = '',
}: {
  mode: 'local' | 'remote';
  compact?: boolean;
  className?: string;
}) {
  const { t } = useAppPreferences();
  const isRemote = mode === 'remote';
  const title = isRemote ? t('远程可控', 'Remote Control') : t('本地锁定', 'Local Lock');

  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium border border-border bg-card transition-colors select-none',
        className
      )}
    >
      {isRemote ? (
        <Radio className="w-3 h-3 text-jewel-emerald shrink-0" />
      ) : (
        <Lock className="w-3 h-3 text-jewel-amber shrink-0" />
      )}
      {!compact && (
        <span className={isRemote ? 'text-foreground' : 'text-muted-foreground'}>
          {isRemote ? 'Remote' : 'Local'}
        </span>
      )}
    </span>
  );
}

/* === 5. Device Role Visual Glyph === */
export function DeviceRoleGlyph({
  role,
  compact = false,
  className = '',
}: {
  role: DeviceRole;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useAppPreferences();
  const config: Record<DeviceRole, { icon: React.ReactNode; shortZh: string; shortEn: string }> = {
    网关汇聚器: {
      icon: <Network className="w-3 h-3 text-jewel-indigo" />,
      shortZh: '网关',
      shortEn: 'Gateway',
    },
    独立设备: {
      icon: <Cpu className="w-3 h-3 text-jewel-cobalt" />,
      shortZh: '直连',
      shortEn: 'Direct',
    },
    子设备: {
      icon: <GitBranch className="w-3 h-3 text-jewel-orchid" />,
      shortZh: '子设备',
      shortEn: 'Sub-Node',
    },
    跨空间共享只读: {
      icon: <Eye className="w-3 h-3 text-jewel-teal" />,
      shortZh: '共享只读',
      shortEn: 'Shared RO',
    },
  };
  const cfg = config[role];

  return (
    <span
      title={t(role)}
      className={cn(
        'inline-flex items-center gap-1 rounded-[6px] px-1.5 py-0.5 bg-secondary/80 border border-border/70 text-[11px] text-muted-foreground whitespace-nowrap select-none',
        className
      )}
    >
      {cfg.icon}
      {!compact && <span>{t(cfg.shortZh, cfg.shortEn)}</span>}
    </span>
  );
}

/* === 6. Crisp Mini Sparkline SVG === */
export function MiniSparkline({
  values,
  tone = 'cobalt',
  width = 88,
  height = 24,
  className = '',
}: {
  values: number[];
  tone?: 'cobalt' | 'emerald' | 'amber' | 'muted';
  width?: number;
  height?: number;
  className?: string;
}) {
  const strokeMap = {
    cobalt: 'var(--jewel-cobalt)',
    emerald: 'var(--jewel-emerald)',
    amber: 'var(--jewel-amber)',
    muted: 'var(--muted-foreground)',
  };

  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const padY = 3;
  const innerH = height - padY * 2;
  const stepX = (width - 6) / (values.length - 1);

  const pts = values.map((v, i) => ({
    x: 2 + i * stepX,
    y: padY + innerH - ((v - min) / span) * innerH,
  }));

  const pathD = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaD = `${pathD} L ${pts[pts.length - 1].x.toFixed(1)} ${height} L ${pts[0].x.toFixed(1)} ${height} Z`;
  const last = pts[pts.length - 1];
  const color = strokeMap[tone];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn('overflow-visible shrink-0', className)}
      aria-hidden="true"
    >
      <path d={areaD} fill={color} fillOpacity={0.1} />
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r={2.2} fill={color} />
    </svg>
  );
}

/* === 7. Minimalist Circular Quota / Health Ring === */
export function QuotaRingGauge({
  percent,
  size = 28,
  tone = 'cobalt',
}: {
  percent: number;
  size?: number;
  tone?: 'cobalt' | 'emerald' | 'amber';
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const stroke = 2.6;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (clamped / 100) * circ;
  const color =
    tone === 'emerald'
      ? 'var(--jewel-emerald)'
      : tone === 'amber'
      ? 'var(--jewel-amber)'
      : 'var(--jewel-cobalt)';

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0 -rotate-90"
      aria-hidden="true"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={dashOffset}
        className="transition-all duration-500 ease-out"
      />
    </svg>
  );
}

/* === 8. Interactive Topology Link Graphic (Channel -> Gateway -> Device) === */
export function TopologyFlowDiagram({
  channelName,
  endpoint,
  deviceName,
  protocol,
  status,
  latencyMs,
}: {
  channelName: string;
  endpoint: string;
  deviceName: string;
  protocol: string;
  status: EntityStatus;
  latencyMs: number;
}) {
  const { t } = useAppPreferences();
  const broken = status === 'offline' || status === 'error';

  return (
    <div className="rounded-[12px] border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-[12.5px] font-semibold text-foreground">
          <Server className="w-3.5 h-3.5 text-jewel-teal" />
          <span>{t('物理链路拓扑示意', 'Physical Link Topology')}</span>
        </div>
        <SignalStrengthBars latencyMs={latencyMs} status={status} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_64px_minmax(0,1fr)_64px_minmax(0,1fr)] items-center gap-2">
        {/* Node 1: Physical Channel */}
        <div className="rounded-[10px] border border-border bg-secondary/50 px-3 py-2.5 min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Server className="w-3 h-3 text-jewel-teal shrink-0" />
            <span>{t('专有通道', 'Channel')}</span>
          </div>
          <div className="text-[12.5px] font-semibold text-foreground truncate mt-1">
            {channelName}
          </div>
          <div className="text-[11px] font-num text-muted-foreground truncate">{endpoint}</div>
        </div>

        {/* Animated Link 1 */}
        <div className="flex flex-col items-center justify-center">
          <svg width="68" height="20" viewBox="0 0 68 20" aria-hidden="true">
            <line
              x1="4"
              y1="10"
              x2="64"
              y2="10"
              stroke={broken ? 'var(--destructive)' : 'var(--jewel-cobalt)'}
              strokeWidth="1.75"
              strokeDasharray="4 4"
              className={broken ? '' : 'animate-flow-dash'}
            />
            {broken ? (
              <circle cx="34" cy="10" r="6" fill="var(--card)" stroke="var(--destructive)" strokeWidth="1.5" />
            ) : (
              <circle cx="62" cy="10" r="2.5" fill="var(--jewel-cobalt)" />
            )}
          </svg>
          <span className="text-[10px] font-num text-muted-foreground">{protocol}</span>
        </div>

        {/* Node 2: Edge / Jint Pipeline */}
        <div className="rounded-[10px] border border-border bg-secondary/50 px-3 py-2.5 min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            {broken ? (
              <WifiOff className="w-3 h-3 text-destructive shrink-0" />
            ) : (
              <Unlock className="w-3 h-3 text-jewel-orchid shrink-0" />
            )}
            <span>{t('解码网关', 'Decode Edge')}</span>
          </div>
          <div className="text-[12.5px] font-semibold text-foreground truncate mt-1">
            {t('Jint + 物模型管道', 'Jint + Thing Model')}
          </div>
          <div className="text-[11px] font-num text-muted-foreground truncate">
            {broken ? t('上游断链', 'Link Lost') : 'Stage-1 · 1.8 ms'}
          </div>
        </div>

        {/* Animated Link 2 */}
        <div className="flex flex-col items-center justify-center">
          <svg width="68" height="20" viewBox="0 0 68 20" aria-hidden="true">
            <line
              x1="4"
              y1="10"
              x2="64"
              y2="10"
              stroke={broken ? 'var(--border)' : 'var(--jewel-emerald)'}
              strokeWidth="1.75"
              strokeDasharray="4 4"
              className={broken ? '' : 'animate-flow-dash'}
            />
            {!broken && <circle cx="62" cy="10" r="2.5" fill="var(--jewel-emerald)" />}
          </svg>
          <span className="text-[10px] font-num text-muted-foreground">
            {broken ? '—' : 'TSDB'}
          </span>
        </div>

        {/* Node 3: Target Device */}
        <div className="rounded-[10px] border border-border bg-secondary/50 px-3 py-2.5 min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            {broken ? (
              <ShieldAlert className="w-3 h-3 text-destructive shrink-0" />
            ) : (
              <Cpu className="w-3 h-3 text-jewel-cobalt shrink-0" />
            )}
            <span>{t('目标设备', 'Device')}</span>
          </div>
          <div className="text-[12.5px] font-semibold text-foreground truncate mt-1">
            {t(deviceName)}
          </div>
          <div className="mt-0.5">
            <StatusBeacon status={status} label={broken ? '离线' : '在线'} />
          </div>
        </div>
      </div>
    </div>
  );
}
