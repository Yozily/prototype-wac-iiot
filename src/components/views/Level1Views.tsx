import React, { useMemo, useState } from 'react';
import {
  Activity,
  Boxes,
  Briefcase,
  Building2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Network,
  PlugZap,
  Search,
  ShieldCheck,
  Star,
  Upload,
} from '../primitives/Icons';
import type {
  AuditLogEntry,
  ProjectSpace,
  PublicProductTemplate,
  SharedEndpoint,
} from '../../types/iiot';
import {
  collectUniqueEntityTags,
  getOrbPreset,
  matchesSelectedKvTags,
  validateIpv4Cidr,
} from '../../utils/iiotLogic';
import { generateDeterministicSparkline } from '../../utils/visualMetrics';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { Textarea } from '../ui/textarea';
import {
  MiniSparkline,
  QuotaRingGauge,
  RiskLevelBars,
  StatusBeacon,
} from '../primitives/GraphicIndicators';
import {
  KvTagFilterBar,
  KvTagInspectorSection,
  KvTagPills,
} from '../primitives/KvTagsPrimitives';
import {
  EntityOrb,
  InspectorHeader,
  KeyValueMetaList,
  MetricBarCard,
  ModalDialog,
  SectionGroupHeader,
  StatusPill,
  ViewToggle,
} from '../primitives/CorePrimitives';

/* ============================================================================
 * 1. Level 1 · 项目空间 (Project Spaces)
 * ============================================================================ */
export function SpacesView({
  spaces,
  selectedId,
  onSelect,
  onEnterSpace,
  viewMode,
  onViewModeChange,
}: {
  spaces: ProjectSpace[];
  selectedId: string;
  onSelect: (id: string) => void;
  onEnterSpace: (id: string) => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (m: 'grid' | 'list') => void;
}) {
  const { t } = useAppPreferences();
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | 'internal' | 'external'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return spaces.filter((sp) => {
      if (catFilter !== 'all' && sp.category !== catFilter) return false;
      if (!q) return true;
      return `${sp.name} ${sp.code} ${sp.cidr} ${sp.regionLabel} ${sp.ownerName}`
        .toLowerCase()
        .includes(q);
    });
  }, [spaces, query, catFilter]);

  const internalSpaces = filtered.filter((s) => s.category === 'internal');
  const externalSpaces = filtered.filter((s) => s.category === 'external');

  const renderGridCards = (list: ProjectSpace[]) => (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
      {list.map((sp) => {
        const selected = sp.id === selectedId;
        const quotaPct = Math.round((sp.totalDevices / sp.deviceQuota) * 100);
        const spark = generateDeterministicSparkline(sp.id, 14, sp.heartbeat24h * 0.72);
        const sparkTone =
          sp.status === 'online' ? 'cobalt' : sp.status === 'warning' ? 'amber' : 'muted';
        return (
          <Card
            key={sp.id}
            interactive
            selected={selected}
            role="button"
            tabIndex={0}
            aria-label={`${t('选择空间', 'Select workspace')} ${t(sp.name)}`}
            onClick={() => onSelect(sp.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSelect(sp.id);
            }}
            className="p-5 min-w-0 overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring group"
          >
            {/* Header: Orb + Name + Compact Graphic Status Beacon (zero title crushing) */}
            <div className="flex items-start justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <EntityOrb preset={sp.orb} size="md" className="group-hover:scale-105 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-semibold text-foreground truncate">
                    {t(sp.name)}
                  </div>
                  <div className="text-[11.5px] text-muted-foreground font-num truncate mt-0.5">
                    {sp.code} · {sp.cidr}
                  </div>
                </div>
              </div>
              <StatusBeacon
                status={sp.status}
                label={sp.statusLabel}
                compact
                className="shrink-0 mt-1.5"
              />
            </div>

            {/* Graphic Telemetry Strip: Live Pulse Sparkline + Circular Quota Gauge */}
            <div className="mt-5 flex items-center justify-between gap-3 rounded-[10px] bg-secondary/50 border border-border/70 px-3.5 py-2.5 overflow-hidden">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <MiniSparkline values={spark} tone={sparkTone} width={76} height={24} className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold font-num text-foreground leading-none whitespace-nowrap">
                    {sp.heartbeat24h.toFixed(1)}%
                  </div>
                  <div className="text-[10.5px] font-num text-muted-foreground mt-1 flex items-center gap-1 whitespace-nowrap">
                    <Activity className="w-3 h-3 text-jewel-cobalt shrink-0" />
                    <span>{sp.throughputMsgSec} msg/s</span>
                  </div>
                </div>
              </div>

              <div
                title={`${t('配额', 'Quota')} ${quotaPct}% (${sp.totalDevices}/${sp.deviceQuota})`}
                className="flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <QuotaRingGauge
                  percent={quotaPct}
                  size={26}
                  tone={quotaPct > 80 ? 'amber' : 'cobalt'}
                />
                <span className="text-[11.5px] font-num font-medium text-muted-foreground">
                  {quotaPct}%
                </span>
              </div>
            </div>

            {/* Compact Graphic Stat Footer */}
            <div className="mt-4 flex items-center justify-between gap-3 text-[12px] text-muted-foreground font-num min-w-0">
              <div className="flex items-center gap-3.5 shrink-0">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Cpu className="w-3.5 h-3.5 text-jewel-cobalt shrink-0" />
                  <span>
                    <strong className="text-foreground font-semibold">{sp.onlineDevices}</strong>/
                    {sp.totalDevices}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <PlugZap className="w-3.5 h-3.5 text-jewel-teal shrink-0" />
                  <span>
                    {sp.channelCount} {t('通道', 'ch')}
                  </span>
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground/80 truncate min-w-0">
                {sp.regionLabel}
              </span>
            </div>
          </Card>
        );
      })}
    </div>
  );

  const renderListTable = (list: ProjectSpace[]) => (
    <div className="border-t border-b border-border overflow-x-auto">
      <table className="w-full min-w-[600px] text-left border-collapse">
        <thead>
          <tr className="border-b border-border text-[12px] text-muted-foreground">
            <th className="py-2.5 pr-4 font-medium whitespace-nowrap">{t('项目空间')}</th>
            <th className="py-2.5 px-3 font-medium whitespace-nowrap">CIDR</th>
            <th className="py-2.5 px-3 font-medium whitespace-nowrap">{t('设备在线', 'Online')}</th>
            <th className="py-2.5 px-3 font-medium whitespace-nowrap">{t('专有通道')}</th>
            <th className="py-2.5 px-3 font-medium whitespace-nowrap">{t('24h 心跳', '24h Pulse')}</th>
            <th className="py-2.5 pl-3 pr-1 font-medium text-right whitespace-nowrap">{t('状态', 'Status')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {list.map((sp) => {
            const selected = sp.id === selectedId;
            return (
              <tr
                key={sp.id}
                onClick={() => onSelect(sp.id)}
                className={`h-[48px] cursor-pointer transition-colors ${
                  selected ? 'bg-surface-selected' : 'hover:bg-surface-selected/70'
                }`}
              >
                <td className="py-2 pr-4 min-w-[190px]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <EntityOrb preset={sp.orb} size="sm" className="shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-foreground whitespace-nowrap">
                        {t(sp.name)}
                      </div>
                      <div className="text-[11px] text-muted-foreground font-num whitespace-nowrap">
                        {sp.code}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-2 px-3 text-[12px] font-num text-foreground/80 whitespace-nowrap">
                  {sp.cidr}
                </td>
                <td className="py-2 px-3 text-[12px] font-num text-foreground whitespace-nowrap">
                  {sp.onlineDevices} / {sp.totalDevices}
                </td>
                <td className="py-2 px-3 text-[12px] font-num text-foreground/80 whitespace-nowrap">
                  {sp.channelCount} / {sp.channelQuota}
                </td>
                <td className="py-2 px-3 text-[12px] font-num text-foreground whitespace-nowrap">
                  {sp.heartbeat24h.toFixed(1)}%
                </td>
                <td className="py-2 pl-3 pr-1 text-right whitespace-nowrap">
                  <div className="inline-flex justify-end">
                    <StatusBeacon status={sp.status} label={sp.statusLabel} compact />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
            {t('项目空间')}
          </h1>
          <span className="text-[12px] font-num text-muted-foreground">
            {spaces.length} {t('个隔离域', 'isolated domains')}
          </span>
        </div>
        <ViewToggle mode={viewMode} onChange={onViewModeChange} />
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-[340px]">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('筛选空间、CIDR 或负责人…', 'Filter space, CIDR, owner…')}
            className="pl-8"
          />
        </div>
        <div className="inline-flex items-center p-0.5 rounded-[8px] bg-secondary border border-border">
          {(
            [
              { id: 'all', label: '全部空间' },
              { id: 'internal', label: '内部生产空间' },
              { id: 'external', label: '外部租用空间' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setCatFilter(opt.id)}
              className={`h-7 px-2.5 rounded-[6px] text-[12px] font-medium transition-all duration-150 cursor-pointer ${
                catFilter === opt.id
                  ? 'bg-card text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t(opt.label)}
            </button>
          ))}
        </div>
        {(query || catFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCatFilter('all');
            }}
            className="h-8 px-2.5 text-[12px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            {t('重置', 'Reset')}
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[12px] border border-border py-14 text-center text-[13px] text-muted-foreground">
          {t('暂无匹配的项目空间', 'No matching workspaces')}
        </div>
      ) : (
        <div className="space-y-2">
          {internalSpaces.length > 0 && (
            <section>
              <SectionGroupHeader
                icon={<Building2 className="w-3.5 h-3.5 text-jewel-indigo" />}
                title="内部生产空间"
                count={internalSpaces.length}
              />
              {viewMode === 'grid'
                ? renderGridCards(internalSpaces)
                : renderListTable(internalSpaces)}
            </section>
          )}
          {externalSpaces.length > 0 && (
            <section>
              <SectionGroupHeader
                icon={<Briefcase className="w-3.5 h-3.5 text-jewel-amber" />}
                title="外部租用空间"
                count={externalSpaces.length}
              />
              {viewMode === 'grid'
                ? renderGridCards(externalSpaces)
                : renderListTable(externalSpaces)}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export function SpaceInspector({
  space,
  isPinned,
  onTogglePin,
  onEnterSpace,
  onEditQuota,
}: {
  space: ProjectSpace;
  isPinned: boolean;
  onTogglePin: () => void;
  onEnterSpace: () => void;
  onEditQuota: () => void;
}) {
  const devicePct = Math.round((space.totalDevices / space.deviceQuota) * 100);
  return (
    <div className="space-y-5">
      <InspectorHeader
        orb={space.orb}
        title={space.name}
        subtitle={space.code}
        status={space.status}
        statusLabel={space.statusLabel}
        primaryAction={{ label: '进入空间 →', onClick: onEnterSpace }}
        secondaryAction={{ label: '编辑配额', onClick: onEditQuota }}
        iconAction={{
          label: isPinned ? '取消星标关注' : '星标关注空间',
          icon: (
            <Star
              weight={isPinned ? 'Filled' : 'Outline'}
              className={`w-3.5 h-3.5 ${isPinned ? 'text-[#D97706]' : ''}`}
            />
          ),
          onClick: onTogglePin,
          active: isPinned,
        }}
      />

      <div className="space-y-2.5">
        <MetricBarCard
          title="24h 设备心跳覆盖率"
          valueLabel={`${space.heartbeat24h.toFixed(1)}%`}
          percent={space.heartbeat24h}
          subLeft={`${space.onlineDevices}/${space.totalDevices} 台在线`}
          subRight={`${space.throughputMsgSec} msg/s`}
          markerPercent={95}
        />
        <MetricBarCard
          title="空间设备配额使用"
          valueLabel={`${space.totalDevices} / ${space.deviceQuota}`}
          percent={devicePct}
          subLeft={`通道 ${space.channelCount}/${space.channelQuota}`}
          subRight={`${devicePct}%`}
        />
      </div>

      <KeyValueMetaList
        rows={[
          { label: '空间归属', value: space.category === 'internal' ? '内部生产空间' : '外部租用空间' },
          { label: '工业网段', value: space.cidr, mono: true },
          { label: '部署机房', value: space.regionLabel },
          { label: '空间负责人', value: `${space.ownerName} (${space.ownerEmail})` },
          { label: '创建时间', value: space.createdAt, mono: true },
          { label: '架构说明', value: space.description },
        ]}
      />
    </div>
  );
}

/* === New Space Modal with strict IPv4 CIDR validation === */
export function NewSpaceModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (space: ProjectSpace) => void;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('SP-HZ-LINE3');
  const [cidr, setCidr] = useState('10.40.16.0/24');
  const [category, setCategory] = useState<'internal' | 'external'>('internal');
  const [regionLabel, setRegionLabel] = useState('杭州萧山制造中心');
  const [deviceQuota, setDeviceQuota] = useState('100');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('请输入空间中文名称（禁止仅使用裸编号）');
      return;
    }
    const cidrRes = validateIpv4Cidr(cidr);
    if (!cidrRes.valid) {
      setError(cidrRes.message ?? 'CIDR 校验失败');
      return;
    }
    const cleanCode = code.trim().toUpperCase() || `SP-${Date.now().toString().slice(-4)}`;
    onCreate({
      id: cleanCode,
      code: cleanCode,
      name: name.trim(),
      category,
      orb: getOrbPreset(cleanCode),
      status: 'online',
      statusLabel: '新建就绪',
      cidr: cidr.trim(),
      onlineDevices: 0,
      totalDevices: 0,
      deviceQuota: Math.max(10, Number(deviceQuota) || 100),
      channelCount: 0,
      channelQuota: 12,
      heartbeat24h: 100,
      throughputMsgSec: 0,
      ownerName: '刘博阳',
      ownerEmail: 'liuboyang@wac.io',
      regionLabel: regionLabel.trim() || '华东核心机房',
      createdAt: '2026-12-19',
      description: '新建工业物联网隔离工作空间，支持 1:1 专有轮询通道与跨空间只读共享。',
    });
    setName('');
    setError(null);
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="新建项目空间"
      description="配置空间隔离边界与合法的工业子网 IPv4 CIDR 网段"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white text-[12.5px] text-[#3F3F46] hover:bg-[#FAFAFA] cursor-pointer"
          >
            取消
          </button>
          <button
            type="submit"
            form="new-space-form"
            className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12.5px] font-medium hover:bg-[#27272A] cursor-pointer"
          >
            确认创建空间
          </button>
        </>
      }
    >
      <form id="new-space-form" onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="space-name-input" className="block text-[12px] font-medium text-foreground/80 mb-1">
            空间中文名称
          </label>
          <Input
            id="space-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder="例如：杭州三期 · 包装产线专网"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="space-code-input" className="block text-[12px] font-medium text-foreground/80 mb-1">
              空间唯一标识码
            </label>
            <Input
              id="space-code-input"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="font-num"
            />
          </div>
          <div>
            <label htmlFor="space-cidr-input" className="block text-[12px] font-medium text-foreground/80 mb-1">
              工业子网网段（IPv4 CIDR）
            </label>
            <Input
              id="space-cidr-input"
              type="text"
              value={cidr}
              onChange={(e) => {
                setCidr(e.target.value);
                setError(null);
              }}
              placeholder="10.40.16.0/24"
              className="font-num"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="space-cat-select" className="block text-[12px] font-medium text-foreground/80 mb-1">
              空间归属分类
            </label>
            <Select
              id="space-cat-select"
              ariaLabel="空间归属分类"
              value={category}
              onValueChange={(val) => setCategory(val as 'internal' | 'external')}
              options={[
                { value: 'internal', label: '内部生产空间' },
                { value: 'external', label: '外部租用空间' },
              ]}
            />
          </div>
          <div>
            <label htmlFor="space-quota-input" className="block text-[12px] font-medium text-foreground/80 mb-1">
              初始设备配额上限
            </label>
            <Input
              id="space-quota-input"
              type="number"
              min={10}
              max={1000}
              value={deviceQuota}
              onChange={(e) => setDeviceQuota(e.target.value)}
              className="font-num"
            />
          </div>
        </div>
        <div>
          <label htmlFor="space-region-input" className="block text-[12px] font-medium text-foreground/80 mb-1">
            部署机房 / 物理位置说明
          </label>
          <Input
            id="space-region-input"
            type="text"
            value={regionLabel}
            onChange={(e) => setRegionLabel(e.target.value)}
          />
        </div>

        {error && (
          <div role="alert" className="rounded-[8px] border border-[#DC2626]/30 bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#DC2626]">
            {error}
          </div>
        )}
      </form>
    </ModalDialog>
  );
}

/* ============================================================================
 * 2. Level 1 · 共享接入端点 (Shared Access Endpoints)
 * ============================================================================ */
export function SharedEndpointsView({
  endpoints,
  spaces,
  selectedId,
  onSelect,
}: {
  endpoints: SharedEndpoint[];
  spaces: ProjectSpace[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          共享接入端点
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {endpoints.length} 个共享通道
        </span>
      </div>

      <SectionGroupHeader
        icon={<Network className="w-3.5 h-3.5 text-[#0D9488]" />}
        title="平台级共享监听端点"
        count={endpoints.length}
      />

      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
        {endpoints.map((ep) => {
          const selected = ep.id === selectedId;
          const mountedNames = ep.mountedSpaceIds
            .map((id) => spaces.find((s) => s.id === id)?.name ?? id)
            .join('、');
          return (
            <div
              key={ep.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(ep.id)}
              onKeyDown={(e) => e.key === 'Enter' && onSelect(ep.id)}
              className={`rounded-[12px] border px-4 py-4 min-w-0 overflow-hidden transition-colors cursor-pointer ${
                selected
                  ? 'bg-[#FAFAFA] border-[#D4D4DC]'
                  : 'bg-white border-[#EAEAEF] hover:border-[#D4D4DC]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <EntityOrb preset={ep.orb} size="md" className="shrink-0" />
                <StatusBeacon status={ep.status} label={ep.statusLabel} compact className="mt-1 shrink-0" />
              </div>

              <div className="mt-3">
                <div className="text-[14px] font-semibold text-[#111113]">{ep.name}</div>
                <div className="text-[12px] text-[#71717A] font-num mt-0.5 break-all">
                  {ep.endpointUrl}
                </div>
              </div>

              <div className="mt-3.5">
                <div className="flex items-center justify-between text-[11.5px] mb-1.5">
                  <span className="text-[#71717A]">24h 峰值吞吐负载</span>
                  <span className="font-num font-medium text-[#111113]">{ep.throughputLabel}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#EFEFF2] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2563EB]"
                    style={{ width: `${ep.throughputPercent}%` }}
                  />
                </div>
              </div>

              <div className="mt-3.5 pt-3 border-t border-[#EAEAEF] text-[11.5px] text-[#71717A] truncate">
                挂载空间 ({ep.mountedSpaceIds.length})：{mountedNames}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SharedEndpointInspector({
  endpoint,
  spaces,
  onEnterSpace,
  onCopyUrl,
  onTestAcl,
}: {
  endpoint: SharedEndpoint;
  spaces: ProjectSpace[];
  onEnterSpace: (spaceId: string) => void;
  onCopyUrl: (url: string) => void;
  onTestAcl: () => void;
}) {
  const connPct = Math.round((endpoint.activeConnections / endpoint.maxConnections) * 100);
  return (
    <div className="space-y-5">
      <InspectorHeader
        orb={endpoint.orb}
        title={endpoint.name}
        subtitle={endpoint.endpointUrl}
        status={endpoint.status}
        statusLabel={endpoint.statusLabel}
        primaryAction={{ label: '验证 ACL 隔离规则', onClick: onTestAcl }}
        secondaryAction={{ label: '复制接入地址', onClick: () => onCopyUrl(endpoint.endpointUrl) }}
      />

      <MetricBarCard
        title="24h 吞吐与连接负载"
        valueLabel={endpoint.throughputLabel}
        percent={endpoint.throughputPercent}
        subLeft={`活跃连接 ${endpoint.activeConnections}/${endpoint.maxConnections}`}
        subRight={`P99 ${endpoint.p99LatencyMs} ms`}
        markerPercent={connPct}
      />

      <KeyValueMetaList
        rows={[
          { label: '监听协议', value: endpoint.protocol },
          { label: '传输加密', value: endpoint.tlsMode },
          { label: '逻辑隔离策略', value: endpoint.isolationRule },
          { label: 'P99 接入延迟', value: `${endpoint.p99LatencyMs} ms`, mono: true },
        ]}
      />

      <div>
        <div className="text-[12px] font-semibold text-[#111113] mb-2">
          已挂载项目空间（{endpoint.mountedSpaceIds.length}）
        </div>
        <div className="space-y-1.5">
          {endpoint.mountedSpaceIds.map((spId) => {
            const sp = spaces.find((s) => s.id === spId);
            if (!sp) return null;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => onEnterSpace(sp.id)}
                className="w-full px-3 py-2 rounded-[8px] border border-[#EAEAEF] hover:border-[#D4D4DC] hover:bg-[#FAFAFA] flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <EntityOrb preset={sp.orb} size="xs" />
                  <span className="text-[12px] font-medium text-[#111113] truncate">{sp.name}</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-[#71717A] shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. Level 1 · 公共产品模板库 (Public Product Template Library - 12 Templates)
 * ============================================================================ */
export function PublicTemplatesView({
  templates,
  selectedId,
  onSelect,
  viewMode,
  onViewModeChange,
  onOpenImport,
}: {
  templates: PublicProductTemplate[];
  selectedId: string;
  onSelect: (id: string) => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (m: 'grid' | 'list') => void;
  onOpenImport: () => void;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('全部');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const categories = ['全部', '物流自动化', '冷链温控', '电力计量', '工业PLC', '环境传感'];
  const allTags = useMemo(() => collectUniqueEntityTags(templates), [templates]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return templates.filter((t) => {
      if (category !== '全部' && t.category !== category) return false;
      if (!matchesSelectedKvTags(t.tags, selectedTags)) return false;
      if (!q) return true;
      const tagStr = Object.entries(t.tags)
        .map(([k, v]) => `${k}=${v}`)
        .join(' ');
      return `${t.name} ${t.code} ${t.protocol} ${t.category} ${tagStr}`
        .toLowerCase()
        .includes(q);
    });
  }, [templates, query, category, selectedTags]);

  const hasFilters = Boolean(query || category !== '全部' || selectedTags.length > 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
            公共产品模板库
          </h1>
          <span className="text-[12px] font-num text-muted-foreground">
            {templates.length} 套标准包
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenImport}
            className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white hover:bg-[#FAFAFA] text-[12px] font-medium text-[#111113] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#9333EA]" />
            <span>导入模板包</span>
          </button>
          <ViewToggle mode={viewMode} onChange={onViewModeChange} />
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-[300px]">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索模板名称、编号、规约或标签…"
              className="pl-8 text-[12px]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-[8px] bg-secondary border border-border">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`h-7 px-2.5 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  category === cat
                    ? 'bg-card text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('全部');
                setSelectedTags([]);
              }}
              className="h-8 px-2 text-[12px] text-muted-foreground hover:text-foreground cursor-pointer whitespace-nowrap"
            >
              重置
            </button>
          )}
        </div>

        <KvTagFilterBar
          allTags={allTags}
          selectedTags={selectedTags}
          onToggleTag={toggleTag}
          onClear={() => setSelectedTags([])}
        />
      </div>

      <SectionGroupHeader
        icon={<Boxes className="w-3.5 h-3.5 text-[#9333EA]" />}
        title="标准物模型与点位模板包"
        count={filtered.length}
      />

      {filtered.length === 0 ? (
        <div className="rounded-[12px] border border-border py-14 text-center text-[13px] text-muted-foreground">
          当前筛选条件下未找到匹配模板
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
          {filtered.map((tpl) => {
            const selected = tpl.id === selectedId;
            return (
              <div
                key={tpl.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(tpl.id)}
                onKeyDown={(e) => e.key === 'Enter' && onSelect(tpl.id)}
                className={`rounded-[12px] border px-4 py-3.5 min-w-0 overflow-hidden transition-colors cursor-pointer ${
                  selected
                    ? 'bg-surface-selected border-border-hover'
                    : 'bg-card border-border hover:border-border-hover'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <EntityOrb preset={tpl.orb} size="md" className="shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold text-foreground truncate">
                      {tpl.name}
                    </div>
                    <div className="text-[11.5px] text-muted-foreground font-num truncate">
                      {tpl.code} · {tpl.version}
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-[12px] text-muted-foreground line-clamp-2 min-h-[36px]">
                  {tpl.description}
                </p>
                <KvTagPills tags={tpl.tags} maxVisible={3} className="mt-2.5" />
                <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
                  <span className="truncate">
                    {tpl.category} · {tpl.protocol}
                  </span>
                  <span className="font-num text-foreground/80 whitespace-nowrap shrink-0">
                    {tpl.propertyCount} 属性 / {tpl.commandCount} 指令
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="border-t border-b border-border overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[12px] text-muted-foreground">
                <th className="py-2.5 pr-4 font-medium whitespace-nowrap">模板名称</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">分类</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">接入规约</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">KV 标签</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">版本</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">属性 / 指令</th>
                <th className="py-2.5 pl-3 font-medium text-right whitespace-nowrap">复用空间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((tpl) => (
                <tr
                  key={tpl.id}
                  onClick={() => onSelect(tpl.id)}
                  className={`h-[46px] cursor-pointer transition-colors ${
                    tpl.id === selectedId ? 'bg-surface-selected' : 'hover:bg-surface-selected/70'
                  }`}
                >
                  <td className="py-2 pr-4 min-w-[200px]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <EntityOrb preset={tpl.orb} size="sm" className="shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-foreground whitespace-nowrap">
                          {tpl.name}
                        </div>
                        <div className="text-[11px] font-num text-muted-foreground whitespace-nowrap">
                          {tpl.code}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2 px-3 text-[12px] text-foreground/80 whitespace-nowrap">{tpl.category}</td>
                  <td className="py-2 px-3 text-[12px] font-num text-foreground/80 whitespace-nowrap">{tpl.protocol}</td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <KvTagPills tags={tpl.tags} maxVisible={3} nowrap />
                  </td>
                  <td className="py-2 px-3 text-[12px] font-num text-muted-foreground whitespace-nowrap">{tpl.version}</td>
                  <td className="py-2 px-3 text-[12px] font-num text-foreground whitespace-nowrap">
                    {tpl.propertyCount} / {tpl.commandCount}
                  </td>
                  <td className="py-2 pl-3 text-[12px] font-num text-right text-foreground/80 whitespace-nowrap">
                    {tpl.usageSpaces} 个空间
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function PublicTemplateInspector({
  template,
  onExportJson,
  onSyncToSpace,
  onUpdateTags,
}: {
  template: PublicProductTemplate;
  onExportJson: () => void;
  onSyncToSpace: () => void;
  onUpdateTags: (nextTags: Record<string, string>) => void;
}) {
  return (
    <div className="space-y-5">
      <InspectorHeader
        orb={template.orb}
        title={template.name}
        subtitle={`${template.code} · ${template.version}`}
        status="online"
        statusLabel={`已被 ${template.usageSpaces} 个空间引用`}
        primaryAction={{ label: '导出产品包 (.json)', onClick: onExportJson }}
        secondaryAction={{ label: '同步至空间', onClick: onSyncToSpace }}
      />

      <MetricBarCard
        title="物模型完备度"
        valueLabel={`${template.propertyCount} 属性 · ${template.commandCount} 指令`}
        percent={Math.min(100, template.propertyCount * 2 + 24)}
        subLeft={`包含 ${template.registers.length} 组标准寄存器点表`}
        subRight={template.protocol}
      />

      <KeyValueMetaList
        rows={[
          { label: '模板分类', value: template.category },
          { label: '默认规约', value: template.protocol, mono: true },
          { label: '维护团队', value: template.maintainer },
          { label: '最近更新', value: template.updatedAt, mono: true },
          { label: '模板说明', value: template.description },
        ]}
      />

      <KvTagInspectorSection tags={template.tags} onUpdateTags={onUpdateTags} />
    </div>
  );
}

export function TemplatePackageModal({
  mode,
  template,
  onClose,
  onImportConfirm,
  onCopySuccess,
}: {
  mode: 'export' | 'import' | null;
  template: PublicProductTemplate | null;
  onClose: () => void;
  onImportConfirm: (tpl: PublicProductTemplate) => void;
  onCopySuccess: (msg: string) => void;
}) {
  const [importText, setImportText] = useState(
    JSON.stringify(
      {
        code: 'TPL-AGV-LIFT-V1',
        name: '重载顶升式 AGV 调度终端（导入包）',
        category: '物流自动化',
        protocol: 'MQTT-JSON',
        version: 'v1.0.0',
        propertyCount: 16,
        commandCount: 3,
        tags: { category: 'DTU网关', vendor: '塔石', protocol: 'MQTT-JSON' },
        description: '从外部产品包 JSON 导入的重载顶升 AGV 物模型与状态点表。',
      },
      null,
      2
    )
  );
  const [importError, setImportError] = useState<string | null>(null);

  const exportJson = useMemo(() => {
    if (!template) return '';
    return JSON.stringify(
      {
        schemaVersion: 'wac-iiot/product-package/v1',
        code: template.code,
        name: template.name,
        category: template.category,
        protocol: template.protocol,
        version: template.version,
        tags: template.tags,
        properties: template.propertyCount,
        commands: template.commandCount,
        registers: template.registers,
      },
      null,
      2
    );
  }, [template]);

  if (!mode) return null;

  if (mode === 'export' && template) {
    return (
      <ModalDialog
        open
        onClose={onClose}
        title={`导出产品包 · ${template.name}`}
        description="标准 NexIoT 兼容 JSON 产品包，包含物模型与寄存器点表定义"
        maxWidth="max-w-[600px]"
        footer={
          <>
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white text-[12.5px] text-[#3F3F46] cursor-pointer"
            >
              关闭
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(exportJson);
                onCopySuccess(`已复制 ${template.code}.json 到剪贴板`);
              }}
              className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white text-[12.5px] text-[#111113] inline-flex items-center gap-1.5 hover:bg-[#FAFAFA] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>复制 JSON</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([exportJson], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${template.code}.json`;
                a.click();
                URL.revokeObjectURL(url);
                onCopySuccess(`已导出产品包 ${template.code}.json`);
                onClose();
              }}
              className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:bg-[#27272A] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>下载 .json 文件</span>
            </button>
          </>
        }
      >
        <pre className="rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEF] p-3.5 text-[11.5px] font-num text-[#27272A] overflow-x-auto max-h-[340px]">
          {exportJson}
        </pre>
      </ModalDialog>
    );
  }

  return (
    <ModalDialog
      open
      onClose={onClose}
      title="导入标准产品模板包 (.json)"
      description="粘贴或编辑产品包 JSON，校验通过后将立即入库至公共产品模板库"
      maxWidth="max-w-[580px]"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white text-[12.5px] text-[#3F3F46] cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                const parsed = JSON.parse(importText);
                if (!parsed.name || !parsed.code) {
                  setImportError('JSON 必须包含 name（中文名称）与 code（模板编码）字段');
                  return;
                }
                const newTpl: PublicProductTemplate = {
                  id: `tpl-${Date.now()}`,
                  code: String(parsed.code),
                  name: String(parsed.name),
                  category: parsed.category ?? '工业PLC',
                  protocol: parsed.protocol ?? 'Modbus-TCP',
                  orb: getOrbPreset(String(parsed.code)),
                  version: parsed.version ?? 'v1.0.0',
                  propertyCount: Number(parsed.propertyCount ?? 12),
                  commandCount: Number(parsed.commandCount ?? 2),
                  usageSpaces: 0,
                  maintainer: '刘博阳',
                  updatedAt: '2026-12-19',
                  description: String(parsed.description ?? '通过 JSON 产品包导入的工业物模型模板。'),
                  tags:
                    parsed.tags && typeof parsed.tags === 'object' && !Array.isArray(parsed.tags)
                      ? Object.fromEntries(
                          Object.entries(parsed.tags).map(([k, v]) => [String(k), String(v)])
                        )
                      : { category: String(parsed.category ?? 'PLC'), protocol: String(parsed.protocol ?? 'Modbus-TCP') },
                  registers: template?.registers ?? [],
                };
                onImportConfirm(newTpl);
                setImportError(null);
                onClose();
              } catch {
                setImportError('JSON 语法解析失败，请检查括号与引号格式');
              }
            }}
            className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12.5px] font-medium hover:bg-[#27272A] cursor-pointer"
          >
            校验并导入模板
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <Textarea
          aria-label="产品模板 JSON 内容"
          value={importText}
          onChange={(e) => {
            setImportText(e.target.value);
            setImportError(null);
          }}
          rows={11}
          className="rounded-[10px] bg-secondary/40 p-3 text-[12px] font-num"
        />
        {importError && (
          <div role="alert" className="rounded-[8px] border border-[#DC2626]/30 bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#DC2626]">
            {importError}
          </div>
        )}
      </div>
    </ModalDialog>
  );
}

/* ============================================================================
 * 4. Level 1 · 全平台审计 (Cross-Space Immutable Audit Log)
 * ============================================================================ */
export function PlatformAuditView({
  logs,
  selectedId,
  onSelect,
  title = '全平台审计',
  subtitle = '跨空间操作、通道变更、跨空间共享与反控审批的不可篡改审计流水（按时间倒序）。',
}: {
  logs: AuditLogEntry[];
  selectedId: string;
  onSelect: (id: string) => void;
  title?: string;
  subtitle?: string;
}) {
  const [query, setQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'L0' | 'L1' | 'L2' | 'L3'>('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((item) => {
      if (riskFilter !== 'ALL' && item.riskLevel !== riskFilter) return false;
      if (!q) return true;
      return `${item.spaceName} ${item.actor} ${item.action} ${item.targetName} ${item.traceId}`
        .toLowerCase()
        .includes(q);
    });
  }, [logs, query, riskFilter]);

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">{title}</h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {logs.length} 条记录
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-[340px]">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索操作人、目标设备、动作或 TraceID…"
            className="pl-8"
          />
        </div>
        <div className="inline-flex items-center p-0.5 rounded-[8px] bg-secondary border border-border">
          {(['ALL', 'L0', 'L1', 'L2', 'L3'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setRiskFilter(lvl)}
              className={`h-7 px-2.5 rounded-[6px] text-[12px] font-medium font-num transition-colors cursor-pointer whitespace-nowrap ${
                riskFilter === lvl
                  ? 'bg-card text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {lvl === 'ALL' ? '全部级别' : lvl}
            </button>
          ))}
        </div>
      </div>

      <SectionGroupHeader
        icon={<ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />}
        title="不可篡改审计流水"
        count={filtered.length}
      />

      <div className="border-t border-b border-border overflow-x-auto">
        <table className="w-full min-w-[680px] text-left border-collapse">
          <thead>
            <tr className="border-b border-border text-[12px] text-muted-foreground">
              <th className="py-2.5 pr-3 font-medium whitespace-nowrap">时间</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">所属空间</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">操作人</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">动作与目标实体</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">风险级</th>
              <th className="py-2.5 pl-3 font-medium text-right whitespace-nowrap">结果</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((item) => {
              const status =
                item.result === '成功'
                  ? 'online'
                  : item.result === '待复核'
                  ? 'warning'
                  : 'error';
              return (
                <tr
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  className={`h-[48px] cursor-pointer transition-colors ${
                    item.id === selectedId ? 'bg-surface-selected' : 'hover:bg-surface-selected/70'
                  }`}
                >
                  <td className="py-2 pr-3 text-[12px] font-num text-muted-foreground whitespace-nowrap">
                    {item.timestamp}
                  </td>
                  <td className="py-2 px-3 text-[12px] text-foreground/80 whitespace-nowrap">
                    {item.spaceName}
                  </td>
                  <td className="py-2 px-3 text-[12px] text-foreground whitespace-nowrap">
                    {item.actor}
                  </td>
                  <td className="py-2 px-3 min-w-[200px]">
                    <div className="text-[12.5px] font-medium text-foreground whitespace-nowrap">
                      {item.action}
                    </div>
                    <div className="text-[11px] text-muted-foreground whitespace-nowrap">
                      {item.targetName} · <span className="font-num">{item.traceId}</span>
                    </div>
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <RiskLevelBars level={item.riskLevel} />
                  </td>
                  <td className="py-2 pl-3 text-right whitespace-nowrap">
                    <div className="inline-flex justify-end">
                      <StatusBeacon status={status} label={item.result} compact />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AuditLogInspector({
  entry,
  onCopyTrace,
  onJumpSpace,
}: {
  entry: AuditLogEntry;
  onCopyTrace: () => void;
  onJumpSpace: () => void;
}) {
  const status =
    entry.result === '成功' ? 'online' : entry.result === '待复核' ? 'warning' : 'error';
  return (
    <div className="space-y-5">
      <InspectorHeader
        seed={entry.traceId}
        title={entry.action}
        subtitle={`TraceID: ${entry.traceId}`}
        status={status}
        statusLabel={`${entry.riskLevel} · ${entry.result}`}
        primaryAction={{ label: '进入关联空间', onClick: onJumpSpace }}
        secondaryAction={{ label: '复制存证号', onClick: onCopyTrace }}
      />

      <MetricBarCard
        title="存证链哈希完整性"
        valueLabel="SHA-256 已签名"
        percent={100}
        subLeft="WORM 不可篡改存储"
        subRight={entry.timestamp}
      />

      <KeyValueMetaList
        rows={[
          { label: '所属空间', value: entry.spaceName },
          { label: '操作分类', value: entry.category },
          { label: '执行账号', value: `${entry.actor}（${entry.actorRole}）` },
          { label: '目标实体', value: `${entry.targetName} (${entry.targetId})` },
          { label: '风险等级', value: entry.riskLevel, mono: true },
          { label: '存证详情', value: entry.detail },
        ]}
      />
    </div>
  );
}
