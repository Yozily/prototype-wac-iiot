import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Download,
  FileCode2,
  Play,
  PlugZap,
  Search,
  Share2,
  ShieldCheck,
  TableProperties,
  Upload,
} from '../primitives/Icons';
import type {
  AccessChannel,
  ParserDriver,
  PointRegisterDef,
  SpaceProduct,
} from '../../types/iiot';
import {
  collectUniqueEntityTags,
  decodeM3Pipeline,
  detectChannelConflict,
  getOrbPreset,
  matchesSelectedKvTags,
} from '../../utils/iiotLogic';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { StatusBeacon } from '../primitives/GraphicIndicators';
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
} from '../primitives/CorePrimitives';

/* ============================================================================
 * 1. 产品管理 (Products)
 * ============================================================================ */
export function ProductsView({
  products,
  selectedId,
  onSelect,
}: {
  products: SpaceProduct[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const allTags = useMemo(() => collectUniqueEntityTags(products), [products]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (!matchesSelectedKvTags(p.tags, selectedTags)) return false;
      if (!q) return true;
      const tagStr = Object.entries(p.tags)
        .map(([k, v]) => `${k}=${v}`)
        .join(' ');
      return `${p.name} ${p.code} ${p.protocol} ${p.nodeType} ${p.driverName} ${tagStr}`
        .toLowerCase()
        .includes(q);
    });
  }, [products, query, selectedTags]);

  const hasFilters = Boolean(query || selectedTags.length > 0);

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">产品管理</h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {products.length} 个物模型
        </span>
      </div>

      {/* Toolbar: Search + KV Tags multi-select filter capsules */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px] max-w-[280px]">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索产品名称、编码、规约或标签…"
              className="pl-8 text-[12px]"
            />
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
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
        title="空间产品物模型"
        count={filtered.length}
      />

      {filtered.length === 0 ? (
        <div className="rounded-[12px] border border-border py-14 text-center text-[13px] text-muted-foreground">
          当前筛选条件下未找到匹配产品
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
          {filtered.map((p) => {
            const selected = p.id === selectedId;
            return (
              <div
                key={p.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(p.id)}
                onKeyDown={(e) => e.key === 'Enter' && onSelect(p.id)}
                className={`rounded-[12px] border px-4 py-3.5 min-w-0 overflow-hidden transition-colors cursor-pointer ${
                  selected
                    ? 'bg-surface-selected border-border-hover'
                    : 'bg-card border-border hover:border-border-hover'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5 min-w-0">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <EntityOrb preset={p.orb} size="md" className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold text-foreground truncate">
                        {p.name}
                      </div>
                      <div className="text-[11.5px] text-muted-foreground font-num truncate">{p.code}</div>
                    </div>
                  </div>
                  <StatusBeacon
                    status={p.status}
                    label={p.status === 'online' ? '已发布' : '需巡检'}
                    compact
                    className="mt-1 shrink-0"
                  />
                </div>

                <div className="mt-3 text-[12px] text-foreground/80 space-y-1">
                  <div>
                    <span className="text-muted-foreground">节点类型：</span>
                    {p.nodeType} · <span className="font-num">{p.protocol}</span>
                  </div>
                  <div className="truncate">
                    <span className="text-muted-foreground">绑定驱动：</span>
                    {p.driverName}
                  </div>
                </div>

                <KvTagPills tags={p.tags} maxVisible={3} className="mt-3" />

                <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between gap-2 text-[11.5px] font-num text-muted-foreground">
                  <span className="whitespace-nowrap">
                    {p.propertyCount} 属性 · {p.eventCount} 事件 · {p.commandCount} 指令
                  </span>
                  <span className="text-foreground font-medium whitespace-nowrap">{p.deviceCount} 台</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ProductInspector({
  product,
  onJumpPointTemplate,
  onJumpDevices,
  onUpdateTags,
}: {
  product: SpaceProduct;
  onJumpPointTemplate: () => void;
  onJumpDevices: () => void;
  onUpdateTags: (nextTags: Record<string, string>) => void;
}) {
  return (
    <div className="space-y-5">
      <InspectorHeader
        orb={product.orb}
        title={product.name}
        subtitle={product.code}
        status={product.status}
        statusLabel={`${product.nodeType} · ${product.deviceCount} 台实例`}
        primaryAction={{ label: '查看工业点表', onClick: onJumpPointTemplate }}
        secondaryAction={{ label: '查看关联设备', onClick: onJumpDevices }}
      />
      <MetricBarCard
        title="物模型覆盖完整度"
        valueLabel={`${product.propertyCount} 属性 / ${product.commandCount} 指令`}
        percent={Math.min(100, 45 + product.propertyCount)}
        subLeft={`事件定义 ${product.eventCount} 项`}
        subRight={product.protocol}
      />
      <KeyValueMetaList
        rows={[
          { label: '接入协议', value: product.protocol, mono: true },
          { label: '节点角色', value: product.nodeType },
          { label: '解析驱动', value: product.driverName },
          { label: '已绑定设备', value: `${product.deviceCount} 台`, mono: true },
          { label: '最近更新', value: product.updatedAt, mono: true },
        ]}
      />
      <KvTagInspectorSection tags={product.tags} onUpdateTags={onUpdateTags} />
    </div>
  );
}

/* ============================================================================
 * 2. 驱动与解析 (Jint JS Sandbox ≤50ms / ≤4MB / 零网络 IO)
 * ============================================================================ */
export function DriversView({
  drivers,
  selectedId,
  onSelect,
}: {
  drivers: ParserDriver[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const active = drivers.find((d) => d.id === selectedId) ?? drivers[0];
  const [testHex, setTestHex] = useState(active?.sampleInputHex ?? 'AA 55 01 03 06 00 F6 01 5E 04 B0 8A 9C');
  const [runCount, setRunCount] = useState(1);

  const result = useMemo(() => decodeM3Pipeline(testHex), [testHex, runCount]);

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          驱动与解析
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">
          Jint JS · ≤50ms · ≤4MB · 零网络 IO
        </span>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
        {drivers.map((drv) => {
          const selected = drv.id === active?.id;
          return (
            <div
              key={drv.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                onSelect(drv.id);
                setTestHex(drv.sampleInputHex);
              }}
              onKeyDown={(e) => e.key === 'Enter' && onSelect(drv.id)}
              className={`rounded-[12px] border px-4 py-3.5 min-w-0 overflow-hidden cursor-pointer transition-colors ${
                selected
                  ? 'bg-[#FAFAFA] border-[#D4D4DC]'
                  : 'bg-white border-[#EAEAEF] hover:border-[#D4D4DC]'
              }`}
            >
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold text-[#111113] truncate">{drv.name}</div>
                  <div className="text-[11.5px] text-[#71717A] font-num truncate">
                    {drv.code} · {drv.stage}
                  </div>
                </div>
                <StatusBeacon status={drv.status} label="沙箱守卫通过" compact className="mt-1 shrink-0" />
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#EAEAEF] flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-num text-[#52525B]">
                <span className="whitespace-nowrap">耗时 {drv.lastExecMs}/{drv.maxExecMs} ms</span>
                <span className="whitespace-nowrap">内存 {drv.lastMemoryMb}/{drv.maxMemoryMb} MB</span>
                <span className="whitespace-nowrap">零网络 IO</span>
              </div>
            </div>
          );
        })}
      </div>

      {active && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
          <div className="rounded-[12px] border border-[#EAEAEF] bg-white p-4 space-y-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[13px] font-semibold text-[#111113] flex items-center gap-1.5 min-w-0">
                <FileCode2 className="w-4 h-4 text-[#9333EA] shrink-0" />
                <span className="truncate">脚本源码 · {active.code}</span>
              </div>
              <span className="text-[11.5px] font-num text-[#71717A] whitespace-nowrap">Jint ES6 Strict</span>
            </div>
            <pre className="rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEF] p-3.5 text-[11.5px] font-num text-[#27272A] overflow-x-auto leading-relaxed">
              {active.script}
            </pre>
          </div>

          <div className="rounded-[12px] border border-[#EAEAEF] bg-white p-4 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#111113] whitespace-nowrap">沙箱在线演练</span>
              <span className="text-[11.5px] font-num text-[#10B981] whitespace-nowrap">
                ≤50ms · ≤4MB
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="text"
                aria-label="测试原始报文 Hex"
                value={testHex}
                onChange={(e) => setTestHex(e.target.value)}
                className="flex-1 font-num text-[12px]"
              />
              <button
                type="button"
                onClick={() => setRunCount((c) => c + 1)}
                className="h-8 px-3 rounded-[8px] bg-[#111113] text-white text-[12px] font-medium inline-flex items-center gap-1.5 hover:bg-[#27272A] cursor-pointer shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                <span>运行验证</span>
              </button>
            </div>
            {result.valid ? (
              <div className="rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEF] p-3 space-y-2 text-[12px]">
                <div className="flex items-center justify-between font-num text-[11.5px]">
                  <span className="text-[#10B981] font-medium">
                    执行成功 ({result.execTimeMs} ms / {result.memoryMb} MB)
                  </span>
                  <span className="text-[#71717A]">第 {runCount} 次验证</span>
                </div>
                <div className="text-[#52525B]">{result.stage1HeaderNote}</div>
                <div className="font-num text-[#2563EB] bg-white border border-[#EAEAEF] rounded-[8px] px-2.5 py-2">
                  Payload: {result.stage1StrippedPayload}
                </div>
              </div>
            ) : (
              <div className="rounded-[8px] border border-[#DC2626]/30 bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#DC2626]">
                {result.error}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function DriverInspector({
  driver,
  onVerifySandbox,
}: {
  driver: ParserDriver;
  onVerifySandbox: () => void;
}) {
  return (
    <div className="space-y-5">
      <InspectorHeader
        seed={driver.code}
        title={driver.name}
        subtitle={driver.code}
        status={driver.status}
        statusLabel="沙箱运行安全"
        primaryAction={{ label: '执行沙箱合规巡检', onClick: onVerifySandbox }}
      />
      <MetricBarCard
        title="沙箱单帧耗时占用"
        valueLabel={`${driver.lastExecMs} / ${driver.maxExecMs} ms`}
        percent={Math.round((driver.lastExecMs / driver.maxExecMs) * 100)}
        subLeft={`内存 ${driver.lastMemoryMb}/${driver.maxMemoryMb} MB`}
        subRight="零网络 IO 强隔离"
      />
      <KeyValueMetaList
        rows={[
          { label: '执行引擎', value: driver.runtime },
          { label: '解码阶段', value: driver.stage },
          { label: '超时红线', value: `${driver.maxExecMs} ms`, mono: true },
          { label: '内存红线', value: `${driver.maxMemoryMb} MB`, mono: true },
          { label: '网络 IO 权限', value: driver.networkIoAllowed ? '允许' : '永久禁用（安全）' },
          { label: '关联产品数', value: `${driver.boundProducts} 个产品`, mono: true },
        ]}
      />
    </div>
  );
}

/* ============================================================================
 * 3. 工业点位模板 (NexIoT-style Register Table + JSON Import/Export)
 * ============================================================================ */
export function PointTemplatesView({
  registers,
  onOpenExport,
  onOpenImport,
}: {
  registers: PointRegisterDef[];
  onOpenExport: () => void;
  onOpenImport: () => void;
}) {
  const [pollFilter, setPollFilter] = useState<'ALL' | '高频 500ms' | '标准 2s' | '低频 10s'>('ALL');
  const filtered = registers.filter((r) => pollFilter === 'ALL' || r.pollGroup === pollFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
            工业点位模板
          </h1>
          <span className="text-[12px] font-num text-muted-foreground">
            {registers.length} 项寄存器
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenImport}
            className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white hover:bg-[#FAFAFA] text-[12px] font-medium text-[#111113] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[#9333EA]" />
            <span>导入 JSON 点表</span>
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white hover:bg-[#FAFAFA] text-[12px] font-medium text-[#111113] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>导出产品包 (.json)</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="inline-flex items-center p-0.5 rounded-[8px] bg-[#F4F4F6] border border-[#EAEAEF]">
          {(['ALL', '高频 500ms', '标准 2s', '低频 10s'] as const).map((pg) => (
            <button
              key={pg}
              type="button"
              onClick={() => setPollFilter(pg)}
              className={`h-7 px-2.5 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                pollFilter === pg
                  ? 'bg-white text-[#111113] shadow-2xs'
                  : 'text-[#71717A] hover:text-[#111113]'
              }`}
            >
              {pg === 'ALL' ? '全部轮询组' : pg}
            </button>
          ))}
        </div>
      </div>

      <SectionGroupHeader
        icon={<TableProperties className="w-3.5 h-3.5 text-[#4F46E5]" />}
        title="堆垛机主控 PLC · 寄存器映射点表"
        count={filtered.length}
      />

      <div className="border-t border-b border-border overflow-x-auto">
        <table className="w-full min-w-[660px] text-left border-collapse">
          <thead>
            <tr className="border-b border-border text-[12px] text-muted-foreground">
              <th className="py-2.5 pr-3 font-medium whitespace-nowrap">点位中文名 / Key</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">寄存器地址</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">功能码</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">数据类型</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">缩放系数</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">读写</th>
              <th className="py-2.5 pl-3 font-medium text-right whitespace-nowrap">Poll Group</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((reg) => (
              <tr key={reg.id} className="h-[46px] hover:bg-surface-selected/70">
                <td className="py-2 pr-3 min-w-[180px]">
                  <div className="text-[13px] font-medium text-foreground whitespace-nowrap">
                    {reg.registerName}
                  </div>
                  <div className="text-[11px] font-num text-muted-foreground whitespace-nowrap">
                    {reg.propertyKey}
                  </div>
                </td>
                <td className="py-2 px-3 font-num text-[12.5px] font-semibold text-jewel-cobalt whitespace-nowrap">
                  {reg.address}
                </td>
                <td className="py-2 px-3 text-[12px] text-foreground/80 whitespace-nowrap">
                  {reg.functionCode}
                </td>
                <td className="py-2 px-3 font-num text-[12px] text-foreground whitespace-nowrap">
                  {reg.dataType}
                </td>
                <td className="py-2 px-3 font-num text-[12px] text-foreground/80 whitespace-nowrap">
                  ×{reg.scale} {reg.unit}
                </td>
                <td className="py-2 px-3 font-num text-[12px] text-foreground/80 whitespace-nowrap">
                  {reg.rw}
                </td>
                <td className="py-2 pl-3 text-right font-num text-[12px] text-foreground whitespace-nowrap">
                  {reg.pollGroup}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. 接入通道 (Space-Exclusive 1:1 Polling Channels + 10.20.12.15:502 Conflict Modal)
 * ============================================================================ */
export function ChannelsView({
  channels,
  selectedId,
  onSelect,
}: {
  channels: AccessChannel[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          接入通道
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {channels.length} 条 1:1 专有轮询通道
        </span>
      </div>

      <SectionGroupHeader
        icon={<PlugZap className="w-3.5 h-3.5 text-[#0D9488]" />}
        title="当前空间独占轮询通道"
        count={channels.length}
      />

      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
        {channels.map((ch) => {
          const selected = ch.id === selectedId;
          return (
            <div
              key={ch.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(ch.id)}
              onKeyDown={(e) => e.key === 'Enter' && onSelect(ch.id)}
              className={`rounded-[12px] border px-4 py-3.5 min-w-0 overflow-hidden transition-colors cursor-pointer ${
                selected
                  ? 'bg-[#FAFAFA] border-[#D4D4DC]'
                  : 'bg-white border-[#EAEAEF] hover:border-[#D4D4DC]'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5 min-w-0">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <EntityOrb preset={ch.orb} size="md" className="shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold text-[#111113] truncate">
                      {ch.name}
                    </div>
                    <div className="text-[12px] font-num text-[#71717A] truncate">
                      {ch.endpoint} · {ch.protocol}
                    </div>
                  </div>
                </div>
                <StatusBeacon status={ch.status} label={ch.statusLabel} compact className="mt-1 shrink-0" />
              </div>

              {ch.lastError && (
                <div className="mt-2.5 rounded-[8px] border border-[#DC2626]/20 bg-[#FEF2F2] px-3 py-2 text-[11.5px] text-[#DC2626]">
                  {ch.lastError}
                </div>
              )}

              <div className="mt-3 pt-2.5 border-t border-[#EAEAEF] flex items-center justify-between text-[11.5px] font-num text-[#71717A]">
                <span>
                  {ch.exclusivity} · 周期 {ch.pollIntervalMs}ms
                </span>
                <span className="text-[#111113]">
                  {ch.deviceCount} 台设备 · {ch.latencyMs > 0 ? `${ch.latencyMs}ms` : '离线'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ChannelInspector({
  channel,
  onReconnect,
  onJumpAlarms,
}: {
  channel: AccessChannel;
  onReconnect: () => void;
  onJumpAlarms: () => void;
}) {
  return (
    <div className="space-y-5">
      <InspectorHeader
        orb={channel.orb}
        title={channel.name}
        subtitle={channel.endpoint}
        status={channel.status}
        statusLabel={channel.statusLabel}
        primaryAction={{
          label: channel.status === 'error' ? '尝试重连通道' : '立即链路探测',
          onClick: onReconnect,
        }}
        secondaryAction={{ label: '查看关联告警', onClick: onJumpAlarms }}
      />

      <MetricBarCard
        title="24h 轮询心跳覆盖率"
        valueLabel={`${channel.heartbeat24h.toFixed(1)}%`}
        percent={channel.heartbeat24h}
        subLeft={`下挂 ${channel.deviceCount} 台设备`}
        subRight={
          channel.suppressedChildCount > 0
            ? `已收敛 ${channel.suppressedChildCount} 台离线`
            : `RTT ${channel.latencyMs} ms`
        }
        markerPercent={95}
      />

      <KeyValueMetaList
        rows={[
          { label: '物理端点', value: channel.endpoint, mono: true },
          { label: '轮询协议', value: channel.protocol },
          { label: '防冲突策略', value: channel.exclusivity },
          { label: '基准周期', value: `${channel.pollIntervalMs} ms`, mono: true },
          { label: '归属空间', value: channel.spaceName },
          ...(channel.lastError ? [{ label: '异常诊断', value: channel.lastError }] : []),
        ]}
      />
    </div>
  );
}

export function NewChannelModal({
  open,
  currentSpaceId,
  currentSpaceName,
  allChannels,
  onClose,
  onCreateChannel,
  onRequestCrossSpaceShare,
}: {
  open: boolean;
  currentSpaceId: string;
  currentSpaceName: string;
  allChannels: AccessChannel[];
  onClose: () => void;
  onCreateChannel: (ch: AccessChannel) => void;
  onRequestCrossSpaceShare: (conflictChannel: AccessChannel) => void;
}) {
  const [name, setName] = useState('东区备用PLC轮询通道');
  const [protocol, setProtocol] = useState<'Modbus-TCP' | 'Modbus-RTU/串口服务器' | 'OPC UA'>(
    'Modbus-TCP'
  );
  const [endpoint, setEndpoint] = useState('10.20.12.15:502');
  const [pollMs, setPollMs] = useState('500');
  const [formError, setFormError] = useState<string | null>(null);

  const conflict = useMemo(
    () => detectChannelConflict(endpoint, allChannels, currentSpaceId),
    [endpoint, allChannels, currentSpaceId]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('请输入通道中文名称');
      return;
    }
    if (!endpoint.trim() || !endpoint.includes(':')) {
      setFormError('请输入合法的 IP:端口 地址，例如 10.20.12.88:502');
      return;
    }
    if (conflict.hasConflict) {
      setFormError('物理端点存在 1:1 独占冲突，无法重复建立主动轮询连接。');
      return;
    }
    const id = `ch-${Date.now().toString().slice(-5)}`;
    onCreateChannel({
      id,
      spaceId: currentSpaceId,
      spaceName: currentSpaceName,
      name: name.trim(),
      protocol,
      endpoint: endpoint.trim(),
      orb: getOrbPreset(id),
      status: 'online',
      statusLabel: `通道畅通 · ${pollMs}ms`,
      exclusivity: '1:1 空间独占',
      pollIntervalMs: Math.max(100, Number(pollMs) || 500),
      deviceCount: 0,
      suppressedChildCount: 0,
      heartbeat24h: 100.0,
      latencyMs: 12,
    });
    setFormError(null);
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="新建空间专有接入通道"
      description="主动轮询通道遵循全平台 1:1 物理端点防冲突校验（可输入 10.20.12.15:502 演示冲突拦截）"
      maxWidth="max-w-[560px]"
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
            form="new-channel-form"
            disabled={conflict.hasConflict}
            className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12.5px] font-medium hover:bg-[#27272A] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            确认创建通道
          </button>
        </>
      }
    >
      <form id="new-channel-form" onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="ch-name-input" className="block text-[12px] font-medium text-foreground/80 mb-1">
            通道中文名称
          </label>
          <Input
            id="ch-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setFormError(null);
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ch-proto-select" className="block text-[12px] font-medium text-foreground/80 mb-1">
              主动轮询协议
            </label>
            <Select
              id="ch-proto-select"
              ariaLabel="主动轮询协议"
              value={protocol}
              onValueChange={(val) => setProtocol(val as AccessChannel['protocol'])}
              options={[
                { value: 'Modbus-TCP', label: 'Modbus-TCP' },
                { value: 'Modbus-RTU/串口服务器', label: 'Modbus-RTU/串口服务器' },
                { value: 'OPC UA', label: 'OPC UA' },
              ]}
            />
          </div>
          <div>
            <label htmlFor="ch-poll-input" className="block text-[12px] font-medium text-foreground/80 mb-1">
              基准轮询周期 (ms)
            </label>
            <Input
              id="ch-poll-input"
              type="number"
              min={100}
              max={60000}
              value={pollMs}
              onChange={(e) => setPollMs(e.target.value)}
              className="font-num"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="ch-endpoint-input" className="text-[12px] font-medium text-foreground/80">
              物理端点地址（IP:端口）
            </label>
            <button
              type="button"
              onClick={() => setEndpoint('10.20.12.88:502')}
              className="text-[11.5px] text-jewel-cobalt hover:underline cursor-pointer"
            >
              切换至空闲端点 10.20.12.88:502
            </button>
          </div>
          <Input
            id="ch-endpoint-input"
            type="text"
            value={endpoint}
            onChange={(e) => {
              setEndpoint(e.target.value);
              setFormError(null);
            }}
            placeholder="例如：10.20.12.15:502"
            className="font-num"
          />
        </div>

        {/* 1:1 Physical Endpoint Conflict Detection Box */}
        {conflict.hasConflict && conflict.conflictChannel ? (
          <div
            role="alert"
            className="rounded-[10px] border border-[#D97706]/35 bg-[#FFFBEB] p-3.5 space-y-2.5"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
              <div className="space-y-1 text-[12px]">
                <div className="font-semibold text-[#111113]">
                  检测到 1:1 物理端点独占冲突（{conflict.conflictChannel.endpoint}）
                </div>
                <p className="text-[#52525B]">
                  该物理端点已被「{conflict.conflictChannel.spaceName}」的通道「
                  {conflict.conflictChannel.name}」独占轮询。为防止多主站并发轮询击穿 PLC 连接句柄，系统已禁止重复建链。
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#D97706]/20">
              <span className="text-[11.5px] text-[#71717A]">
                推荐方案：零额外连接开销复用遥测数据流
              </span>
              <button
                type="button"
                onClick={() => {
                  onRequestCrossSpaceShare(conflict.conflictChannel!);
                  onClose();
                }}
                className="h-8 px-3 rounded-[8px] bg-[#111113] text-white text-[12px] font-medium inline-flex items-center gap-1.5 hover:bg-[#27272A] cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>申请跨空间只读共享</span>
              </button>
            </div>
          </div>
        ) : (
          endpoint.includes(':') && (
            <div className="rounded-[8px] border border-[#10B981]/30 bg-[#ECFDF5] px-3 py-2 text-[12px] text-[#065F46] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>1:1 物理端点防冲突校验通过：全平台暂无其他通道占用 {endpoint}。</span>
            </div>
          )
        )}

        {formError && (
          <div className="text-[12px] text-[#DC2626] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{formError}</span>
          </div>
        )}
      </form>
    </ModalDialog>
  );
}
