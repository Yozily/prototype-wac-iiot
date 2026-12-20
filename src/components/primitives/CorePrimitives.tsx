import React, { useEffect } from 'react';
import { LayoutGrid, List, X } from './Icons';
import type { EntityStatus, OrbPreset } from '../../types/iiot';
import { getOrbPreset } from '../../utils/iiotLogic';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';
import { StatusBeacon } from './GraphicIndicators';
import { cn } from '../../lib/utils';

/* === 1. Deterministic <EntityOrb /> (xs:16, sm:20, md:36, lg:48) === */
const ORB_SIZES = {
  xs: 'w-4 h-4',
  sm: 'w-5 h-5',
  md: 'w-9 h-9',
  lg: 'w-12 h-12',
} as const;

export function EntityOrb({
  preset,
  seed,
  size = 'md',
  className = '',
}: {
  preset?: OrbPreset;
  seed?: string;
  size?: keyof typeof ORB_SIZES;
  className?: string;
}) {
  const resolved = preset ?? getOrbPreset(seed ?? 'wac-iiot');
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block shrink-0 rounded-full ring-1 ring-black/8 dark:ring-white/15 transition-transform duration-200',
        `orb-${resolved}`,
        ORB_SIZES[size],
        className
      )}
    />
  );
}

/* === 2. Minimalist <StatusPill /> (Powered by animated graphic StatusBeacon) === */
export function StatusPill({
  status,
  label,
  compact = false,
  className = '',
}: {
  status: EntityStatus;
  label: string;
  compact?: boolean;
  className?: string;
}) {
  return <StatusBeacon status={status} label={label} compact={compact} className={className} />;
}

/* === 3. <SectionGroupHeader /> === */
export function SectionGroupHeader({
  icon,
  title,
  count,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  count?: number | string;
  action?: React.ReactNode;
}) {
  const { t } = useAppPreferences();
  return (
    <div className="flex items-center justify-between pt-6 pb-3 first:pt-1">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center justify-center shrink-0">{icon}</span>
        <h2 className="text-[13px] font-semibold text-foreground tracking-[-0.01em]">
          {t(title)}
        </h2>
        {count !== undefined && (
          <span className="text-[12px] text-muted-foreground font-num">{count}</span>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

/* === 4. <MetricBarCard /> (shadcn Progress + semantic card) === */
export function MetricBarCard({
  title,
  valueLabel,
  percent,
  subLeft,
  subRight,
  markerPercent,
}: {
  title: string;
  valueLabel: string;
  percent: number;
  subLeft?: string;
  subRight?: string;
  markerPercent?: number;
}) {
  const { t } = useAppPreferences();
  return (
    <div className="rounded-[12px] border border-border bg-card p-4 transition-colors duration-200 hover:border-border-hover">
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <span className="text-[12px] font-medium text-muted-foreground">{t(title)}</span>
        <span className="text-[13.5px] font-semibold text-foreground font-num">{valueLabel}</span>
      </div>
      <Progress value={percent} markerPercent={markerPercent} />
      {(subLeft || subRight) && (
        <div className="flex items-center justify-between mt-2.5 text-[11px] text-muted-foreground">
          <span>{subLeft ? t(subLeft) : ''}</span>
          <span className="font-num">{subRight}</span>
        </div>
      )}
    </div>
  );
}

/* === 5. <KeyValueMetaList /> === */
export interface KeyValueRow {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}

export function KeyValueMetaList({ rows }: { rows: KeyValueRow[] }) {
  const { t } = useAppPreferences();
  return (
    <dl className="divide-y divide-border border-t border-b border-border">
      {rows.map((row) => (
        <div key={row.label} className="flex items-start gap-3 py-2.5 text-[12px]">
          <dt className="w-[88px] shrink-0 text-muted-foreground leading-[1.45]">{t(row.label)}</dt>
          <dd
            className={cn(
              'flex-1 min-w-0 text-foreground leading-[1.45] break-words',
              row.mono && 'font-num'
            )}
          >
            {typeof row.value === 'string' ? t(row.value) : row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* === 6. Shared <InspectorHeader /> (shadcn Button + animated transitions) === */
export function InspectorHeader({
  orb,
  seed,
  title,
  subtitle,
  status,
  statusLabel,
  primaryAction,
  secondaryAction,
  iconAction,
}: {
  orb?: OrbPreset;
  seed?: string;
  title: string;
  subtitle?: string;
  status: EntityStatus;
  statusLabel: string;
  primaryAction: { label: string; onClick: () => void; disabled?: boolean };
  secondaryAction?: { label: string; onClick: () => void; disabled?: boolean };
  iconAction?: { label: string; icon: React.ReactNode; onClick: () => void; active?: boolean };
}) {
  const { t } = useAppPreferences();
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start gap-2.5">
        <EntityOrb preset={orb} seed={seed} size="lg" />
        <div className="w-full min-w-0">
          <h3 className="text-[16px] font-semibold text-foreground leading-snug tracking-[-0.015em] break-words">
            {t(title)}
          </h3>
          {subtitle && (
            <p className="text-[12px] text-muted-foreground font-num mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
        <StatusPill status={status} label={statusLabel} />
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="default"
          onClick={primaryAction.onClick}
          disabled={primaryAction.disabled}
          className="flex-1 text-[12px]"
        >
          {t(primaryAction.label)}
        </Button>
        {secondaryAction && (
          <Button
            type="button"
            variant="outline"
            onClick={secondaryAction.onClick}
            disabled={secondaryAction.disabled}
            className="flex-1 text-[12px]"
          >
            {t(secondaryAction.label)}
          </Button>
        )}
        {iconAction && (
          <Button
            type="button"
            variant="icon-ghost"
            size="icon"
            aria-label={t(iconAction.label)}
            title={t(iconAction.label)}
            onClick={iconAction.onClick}
            className={cn(iconAction.active && 'bg-accent text-foreground border-border-hover')}
          >
            {iconAction.icon}
          </Button>
        )}
      </div>
    </div>
  );
}

/* === 7. Shared <ViewToggle /> (Grid / List with smooth transition) === */
export function ViewToggle({
  mode,
  onChange,
}: {
  mode: 'grid' | 'list';
  onChange: (next: 'grid' | 'list') => void;
}) {
  const { t } = useAppPreferences();
  return (
    <div
      role="group"
      aria-label={t('切换视图模式', 'Switch view mode')}
      className="inline-flex items-center p-0.5 rounded-[8px] bg-secondary border border-border"
    >
      <button
        type="button"
        aria-label={t('卡片网格视图', 'Grid view')}
        aria-pressed={mode === 'grid'}
        onClick={() => onChange('grid')}
        className={cn(
          'h-7 px-2.5 rounded-[6px] inline-flex items-center gap-1.5 text-[12px] font-medium transition-all duration-150 cursor-pointer',
          mode === 'grid'
            ? 'bg-card text-foreground shadow-2xs'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <LayoutGrid className="w-3.5 h-3.5" />
        <span>{t('网格', 'Grid')}</span>
      </button>
      <button
        type="button"
        aria-label={t('紧凑列表视图', 'List view')}
        aria-pressed={mode === 'list'}
        onClick={() => onChange('list')}
        className={cn(
          'h-7 px-2.5 rounded-[6px] inline-flex items-center gap-1.5 text-[12px] font-medium transition-all duration-150 cursor-pointer',
          mode === 'list'
            ? 'bg-card text-foreground shadow-2xs'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <List className="w-3.5 h-3.5" />
        <span>{t('列表', 'List')}</span>
      </button>
    </div>
  );
}

/* === 8. Shared Accessible <ModalDialog /> (smooth modal entrance + backdrop blur) === */
export function ModalDialog({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  maxWidth = 'max-w-[520px]',
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
}) {
  const { t } = useAppPreferences();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 dark:bg-black/60 backdrop-blur-[2px] p-4 transition-opacity duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={t(title)}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full rounded-[14px] bg-popover border border-border shadow-xs overflow-hidden flex flex-col max-h-[86vh] animate-modal-in',
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border">
          <div>
            <h3 className="text-[15px] font-semibold text-foreground">{t(title)}</h3>
            {description && (
              <p className="text-[12px] text-muted-foreground mt-0.5">{t(description)}</p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t('关闭弹窗', 'Close dialog')}
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="px-5 py-4 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="px-5 py-3 border-t border-border bg-secondary/40 flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
