import React, { useMemo, useState } from 'react';
import {
  Cpu,
  FolderTree,
  Search,
  Tag,
} from '../primitives/Icons';
import type { AccessChannel, DeviceItem, DeviceRole, SpaceProduct } from '../../types/iiot';
import {
  collectGenericGroupPaths,
  collectUniqueTags,
  filterDevices,
  getOrbPreset,
} from '../../utils/iiotLogic';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import {
  ControlModeGlyph,
  DeviceRoleGlyph,
  MiniSparkline,
  SignalStrengthBars,
  StatusBeacon,
} from '../primitives/GraphicIndicators';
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

export function DeviceManagementView({
  devices,
  selectedId,
  onSelect,
  onOpenWorkbench,
  viewMode,
  onViewModeChange,
}: {
  devices: DeviceItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  onOpenWorkbench: (id: string) => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (m: 'grid' | 'list') => void;
}) {
  const { t } = useAppPreferences();
  const [query, setQuery] = useState('');
  const [groupPrefix, setGroupPrefix] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'warning' | 'offline'>('all');

  const groupPaths = useMemo(() => collectGenericGroupPaths(devices), [devices]);
  const allTags = useMemo(() => collectUniqueTags(devices), [devices]);

  const filtered = useMemo(
    () =>
      filterDevices(devices, {
        query,
        groupPrefix,
        tagFilter,
        statusFilter,
      }),
    [devices, query, groupPrefix, tagFilter, statusFilter]
  );

  const hasFilters = Boolean(query || groupPrefix || tagFilter || statusFilter !== 'all');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
            {t('设备管理')}
          </h1>
          <span className="text-[12px] font-num text-muted-foreground">
            {devices.filter((d) => d.status === 'online').length}/{devices.length}{' '}
            {t('在线', 'online')}
          </span>
        </div>
        <ViewToggle mode={viewMode} onChange={onViewModeChange} />
      </div>

      {/* Multi-dimensional filter toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[170px] max-w-[240px]">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('搜索设备、编码或通道…', 'Search devices, IDs, channels…')}
            className="pl-8 text-[12px]"
          />
        </div>

        {/* Generic 1-3 level group filter */}
        <Select
          ariaLabel={t('按通用分组筛选', 'Filter by group')}
          value={groupPrefix}
          onValueChange={setGroupPrefix}
          leadingIcon={<FolderTree className="w-3.5 h-3.5 text-jewel-indigo" />}
          className="w-auto min-w-[132px] max-w-[196px]"
          triggerClassName="text-[12px]"
          options={[
            { value: '', label: t('全部分组', 'All Groups') },
            ...groupPaths.map((p) => ({ value: p, label: p })),
          ]}
        />

        {/* KV Tags filter */}
        <Select
          ariaLabel={t('按 KV 标签筛选', 'Filter by tag')}
          value={tagFilter}
          onValueChange={setTagFilter}
          leadingIcon={<Tag className="w-3.5 h-3.5 text-jewel-teal" />}
          className="w-auto min-w-[126px] max-w-[172px]"
          triggerClassName="text-[12px] font-num"
          options={[
            { value: '', label: t('全部标签', 'All Tags') },
            ...allTags.map((tg) => ({ value: tg, label: tg })),
          ]}
        />

        {/* Status segmented filter with live status dots */}
        <div className="inline-flex items-center p-0.5 rounded-[8px] bg-secondary border border-border">
          {(
            [
              { id: 'all', label: '全部', dot: '' },
              { id: 'online', label: '在线', dot: 'bg-jewel-emerald' },
              { id: 'warning', label: '告警', dot: 'bg-jewel-amber' },
              { id: 'offline', label: '离线', dot: 'bg-muted-foreground/60' },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStatusFilter(s.id)}
              className={`h-7 px-2.5 rounded-[6px] text-[12px] font-medium inline-flex items-center gap-1.5 transition-all duration-150 cursor-pointer ${
                statusFilter === s.id
                  ? 'bg-card text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {s.dot && <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />}
              <span>{t(s.label)}</span>
            </button>
          ))}
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setGroupPrefix('');
              setTagFilter('');
              setStatusFilter('all');
            }}
            className="h-8 px-2 text-[12px] text-muted-foreground hover:text-foreground cursor-pointer"
          >
            {t('重置', 'Reset')}
          </button>
        )}
      </div>

      <SectionGroupHeader
        icon={<Cpu className="w-3.5 h-3.5 text-jewel-cobalt" />}
        title="空间设备资产清单"
        count={filtered.length}
      />

      {filtered.length === 0 ? (
        <div className="rounded-[12px] border border-border py-14 text-center text-[13px] text-muted-foreground">
          {t('当前筛选条件下未找到匹配设备', 'No matching devices')}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
          {filtered.map((dev) => {
            const selected = dev.id === selectedId;
            const sparkVals = dev.telemetry15m.map((p) => p.primary);
            const firstMetric = dev.metrics[0];
            return (
              <Card
                key={dev.id}
                interactive
                selected={selected}
                role="button"
                tabIndex={0}
                aria-label={`${t('选择设备', 'Select device')} ${t(dev.name)}`}
                onClick={() => onSelect(dev.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onSelect(dev.id);
                }}
                className="p-5 min-w-0 overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring group"
              >
                {/* Header: Orb + Name + Compact Status Beacon */}
                <div className="flex items-start justify-between gap-2.5 min-w-0">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <EntityOrb preset={dev.orb} size="md" className="group-hover:scale-105 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-semibold text-foreground truncate">
                        {t(dev.name)}
                      </div>
                      <div className="text-[11.5px] text-muted-foreground font-num truncate mt-0.5">
                        {dev.id}
                      </div>
                    </div>
                  </div>
                  <StatusBeacon status={dev.status} label={dev.statusLabel} compact className="mt-1.5 shrink-0" />
                </div>

                {/* Graphic Telemetry Preview Strip */}
                <div className="mt-4 flex items-center justify-between gap-3 rounded-[10px] bg-secondary/50 border border-border/70 px-3.5 py-2.5 overflow-hidden">
                  <div className="min-w-0">
                    <div className="text-[11px] text-muted-foreground truncate">
                      {firstMetric?.label ?? dev.telemetryPrimaryLabel}
                    </div>
                    <div className="text-[15px] font-semibold font-num text-foreground leading-tight mt-0.5 whitespace-nowrap">
                      {firstMetric?.value ?? '—'}{' '}
                      <span className="text-[11px] font-normal text-muted-foreground">
                        {firstMetric?.unit ?? dev.telemetryPrimaryUnit}
                      </span>
                    </div>
                  </div>
                  <MiniSparkline
                    values={sparkVals}
                    tone={
                      dev.status === 'online'
                        ? 'cobalt'
                        : dev.status === 'warning'
                        ? 'amber'
                        : 'muted'
                    }
                    width={76}
                    height={24}
                    className="shrink-0"
                  />
                </div>

                {/* Graphic Visual Badges: Role Glyph + Control Mode + Signal Bars */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <DeviceRoleGlyph role={dev.role} />
                    <ControlModeGlyph mode={dev.controlMode} />
                  </div>
                  <SignalStrengthBars latencyMs={dev.latencyMs} status={dev.status} className="shrink-0" />
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="border-t border-b border-border overflow-x-auto">
          <table className="w-full min-w-[660px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[12px] text-muted-foreground">
                <th className="py-2.5 pr-4 font-medium whitespace-nowrap">{t('设备名称', 'Device')}</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">{t('角色', 'Role')}</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">{t('控制', 'Mode')}</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">{t('绑定接入通道', 'Channel')}</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">{t('信号延迟', 'Signal')}</th>
                <th className="py-2.5 pl-3 font-medium text-right whitespace-nowrap">{t('状态', 'Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((dev) => (
                <tr
                  key={dev.id}
                  onClick={() => onSelect(dev.id)}
                  className={`h-[48px] cursor-pointer transition-colors ${
                    dev.id === selectedId ? 'bg-surface-selected' : 'hover:bg-surface-selected/70'
                  }`}
                >
                  <td className="py-2 pr-4 min-w-[200px]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <EntityOrb preset={dev.orb} size="sm" className="shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-foreground whitespace-nowrap">
                          {t(dev.name)}
                        </div>
                        <div className="text-[11px] font-num text-muted-foreground whitespace-nowrap">
                          {dev.id}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <DeviceRoleGlyph role={dev.role} />
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <ControlModeGlyph mode={dev.controlMode} />
                  </td>
                  <td className="py-2 px-3 text-[12px] text-foreground/80 whitespace-nowrap">
                    {dev.channelName}
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <SignalStrengthBars latencyMs={dev.latencyMs} status={dev.status} />
                  </td>
                  <td className="py-2 pl-3 text-right whitespace-nowrap">
                    <div className="inline-flex justify-end">
                      <StatusBeacon status={dev.status} label={dev.statusLabel} compact />
                    </div>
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

export function DeviceInspector({
  device,
  onOpenWorkbench,
  onOpenDiagnostics,
}: {
  device: DeviceItem;
  onOpenWorkbench: () => void;
  onOpenDiagnostics: () => void;
}) {
  return (
    <div className="space-y-5">
      <InspectorHeader
        orb={device.orb}
        title={device.name}
        subtitle={device.id}
        status={device.status}
        statusLabel={device.statusLabel}
        primaryAction={{ label: '打开设备工作台 →', onClick: onOpenWorkbench }}
        secondaryAction={{ label: '链路诊断', onClick: onOpenDiagnostics }}
      />

      <MetricBarCard
        title="24h 心跳覆盖与采集完整率"
        valueLabel={`${device.heartbeat24h.toFixed(1)}%`}
        percent={device.heartbeat24h}
        subLeft={`最近上报 ${device.lastSeen}`}
        subRight={device.latencyMs > 0 ? `RTT ${device.latencyMs} ms` : '等待重连'}
        markerPercent={95}
      />

      <KeyValueMetaList
        rows={[
          { label: '设备角色', value: device.role },
          { label: '所属产品', value: device.productName },
          { label: '接入通道', value: device.channelName },
          { label: '物理端点', value: device.ipOrAddr, mono: true },
          { label: '现场模式', value: device.controlMode === 'remote' ? 'Remote（远程可控）' : 'Local（本地手动）' },
          { label: '通用分组', value: device.groupPath.join(' / ') },
          {
            label: 'KV 标签',
            value: (
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(device.tags).map(([k, v]) => (
                  <span
                    key={k}
                    className="px-1.5 py-0.5 rounded-[5px] bg-[#F4F4F6] text-[11px] font-num text-[#3F3F46]"
                  >
                    {k}={v}
                  </span>
                ))}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

export function RegisterDeviceModal({
  open,
  spaceId,
  products,
  channels,
  onClose,
  onCreate,
}: {
  open: boolean;
  spaceId: string;
  products: SpaceProduct[];
  channels: AccessChannel[];
  onClose: () => void;
  onCreate: (dev: DeviceItem) => void;
}) {
  const [name, setName] = useState('');
  const [devId, setDevId] = useState('dev-stacker-04-plc');
  const [role, setRole] = useState<DeviceRole>('独立设备');
  const [groupStr, setGroupStr] = useState('东区自动化立库 / B巷道');
  const [channelId, setChannelId] = useState(channels[0]?.id ?? '');
  const [productId, setProductId] = useState(products[0]?.id ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('请输入设备中文可读名称');
      return;
    }
    const ch = channels.find((c) => c.id === channelId) ?? channels[0];
    const prod = products.find((p) => p.id === productId) ?? products[0];
    const cleanId = devId.trim() || `dev-${Date.now().toString().slice(-5)}`;
    const groupPath = groupStr
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);

    onCreate({
      id: cleanId,
      name: name.trim(),
      productId: prod?.id ?? 'prod-default',
      productName: prod?.name ?? '标准工业采集设备',
      spaceId,
      role,
      orb: getOrbPreset(cleanId),
      status: 'online',
      statusLabel: '在线 · 新注册',
      channelId: ch?.id ?? 'ch-default',
      channelName: ch?.name ?? '默认专有通道',
      groupPath: groupPath.length > 0 ? groupPath : ['默认通用分组'],
      tags: { env: 'prod', created: 'manual' },
      controlMode: 'remote',
      ipOrAddr: ch ? `${ch.endpoint} · 站号 12` : '10.20.12.88:502',
      latencyMs: 13,
      heartbeat24h: 100.0,
      lastSeen: '刚刚',
      firmwareVersion: 'v1.0.0',
      metrics: [
        { key: 'curr', label: '主驱运行电流', value: '18.4', unit: 'A', delta: '稳定', updatedAt: '刚刚' },
        { key: 'volt', label: '总线电压', value: '380.2', unit: 'V', delta: '正常', updatedAt: '刚刚' },
        { key: 'temp', label: '柜体温度', value: '34.5', unit: '°C', delta: '正常', updatedAt: '刚刚' },
        { key: 'rtt', label: '采集时延', value: '13', unit: 'ms', delta: '优良', updatedAt: '刚刚' },
      ],
      telemetry15m: [
        { time: '14:20', primary: 18.1, secondary: 380, tertiary: 34 },
        { time: '14:25', primary: 18.5, secondary: 381, tertiary: 34.2 },
        { time: '14:30', primary: 18.4, secondary: 380.2, tertiary: 34.5 },
      ],
      telemetry1h: [
        { time: '13:30', primary: 17.8, secondary: 379, tertiary: 33.8 },
        { time: '14:00', primary: 18.2, secondary: 380, tertiary: 34.1 },
        { time: '14:30', primary: 18.4, secondary: 380.2, tertiary: 34.5 },
      ],
      telemetry24h: [
        { time: '02:00', primary: 15.2, secondary: 381, tertiary: 32.0 },
        { time: '10:00', primary: 18.9, secondary: 380, tertiary: 34.4 },
        { time: '14:30', primary: 18.4, secondary: 380.2, tertiary: 34.5 },
      ],
      telemetryPrimaryLabel: '主驱运行电流',
      telemetryPrimaryUnit: 'A',
      telemetrySecondaryLabel: '总线电压',
      telemetrySecondaryUnit: 'V',
      shadow: [
        { key: 'poll_interval', label: '采集上报周期', desired: '1000', reported: '1000', unit: 'ms', synced: true, updatedAt: '刚刚' },
      ],
      commands: [
        {
          id: 'cmd-ping',
          key: 'sync_clock',
          name: '设备时钟对时',
          riskLevel: 'L1',
          description: '低风险对时指令。',
          paramLabel: '时区',
          unit: 'h',
          min: 8,
          max: 8,
          defaultValue: 8,
          requiresDualApproval: false,
        },
      ],
      sampleRawHex: 'AA 55 0C 03 06 00 B8 0E D9 01 59 7C 40',
    });
    setName('');
    setError(null);
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="注册空间设备"
      description="在当前项目空间内注册新设备，支持 1–3 级自定义通用分组路径"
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
            type="submit"
            form="register-device-form"
            className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12.5px] font-medium hover:bg-[#27272A] cursor-pointer"
          >
            确认注册设备
          </button>
        </>
      }
    >
      <form id="register-device-form" onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="dev-name-input" className="block text-[12px] font-medium text-foreground/80 mb-1">
            设备中文名称
          </label>
          <Input
            id="dev-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder="例如：4号堆垛机主控PLC"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="dev-id-input" className="block text-[12px] font-medium text-foreground/80 mb-1">
              设备唯一标识
            </label>
            <Input
              id="dev-id-input"
              type="text"
              value={devId}
              onChange={(e) => setDevId(e.target.value)}
              className="font-num"
            />
          </div>
          <div>
            <label htmlFor="dev-role-select" className="block text-[12px] font-medium text-foreground/80 mb-1">
              设备角色
            </label>
            <Select
              id="dev-role-select"
              ariaLabel="设备角色"
              value={role}
              onValueChange={(val) => setRole(val as DeviceRole)}
              options={[
                { value: '独立设备', label: '独立设备' },
                { value: '网关汇聚器', label: '网关汇聚器' },
                { value: '子设备', label: '子设备' },
              ]}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="dev-prod-select" className="block text-[12px] font-medium text-foreground/80 mb-1">
              关联产品模型
            </label>
            <Select
              id="dev-prod-select"
              ariaLabel="关联产品模型"
              value={productId}
              onValueChange={setProductId}
              options={products.map((p) => ({ value: p.id, label: p.name }))}
            />
          </div>
          <div>
            <label htmlFor="dev-ch-select" className="block text-[12px] font-medium text-foreground/80 mb-1">
              绑定专有通道
            </label>
            <Select
              id="dev-ch-select"
              ariaLabel="绑定专有通道"
              value={channelId}
              onValueChange={setChannelId}
              options={channels.map((c) => ({ value: c.id, label: `${c.name} (${c.endpoint})` }))}
            />
          </div>
        </div>
        <div>
          <label htmlFor="dev-group-input" className="block text-[12px] font-medium text-foreground/80 mb-1">
            通用 1–3 级分组路径（以 / 分隔）
          </label>
          <Input
            id="dev-group-input"
            type="text"
            value={groupStr}
            onChange={(e) => setGroupStr(e.target.value)}
            placeholder="例如：东区自动化立库 / B巷道 / 4号机位"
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
