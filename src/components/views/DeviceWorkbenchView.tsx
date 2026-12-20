import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Cpu,
  GitCompare,
  Lock,
  Play,
  Plus,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Tag,
  Terminal,
  Trash2,
  XCircle,
} from '../primitives/Icons';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AlarmRecord,
  ControlCommandDef,
  DeviceItem,
  WorkbenchTab,
} from '../../types/iiot';
import { decodeM3Pipeline, evaluateControlGuardrail } from '../../utils/iiotLogic';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { Textarea } from '../ui/textarea';
import {
  RiskLevelBars,
  SignalStrengthBars,
  StatusBeacon,
  TopologyFlowDiagram,
} from '../primitives/GraphicIndicators';
import {
  EntityOrb,
  InspectorHeader,
  KeyValueMetaList,
  MetricBarCard,
  ModalDialog,
  SectionGroupHeader,
  StatusPill,
} from '../primitives/CorePrimitives';

const WORKBENCH_TABS: { id: WorkbenchTab; label: string; icon: React.ReactNode }[] = [
  { id: 'telemetry', label: '实时遥测与时序', icon: <Activity className="w-3.5 h-3.5 text-[#2563EB]" /> },
  { id: 'shadow', label: '设备影子', icon: <GitCompare className="w-3.5 h-3.5 text-[#9333EA]" /> },
  { id: 'control', label: '反控调试', icon: <SlidersHorizontal className="w-3.5 h-3.5 text-[#D97706]" /> },
  { id: 'alarms', label: '告警记录', icon: <BellRing className="w-3.5 h-3.5 text-[#D97706]" /> },
  { id: 'diagnostics', label: '链路诊断', icon: <Terminal className="w-3.5 h-3.5 text-[#0D9488]" /> },
  { id: 'info', label: '基础信息与标签', icon: <Tag className="w-3.5 h-3.5 text-[#4F46E5]" /> },
];

export function DeviceWorkbenchView({
  device,
  activeTab,
  onTabChange,
  onBackToList,
  deviceAlarms,
  onToggleControlMode,
  onUpdateShadowDesired,
  onSyncShadowNow,
  onExecuteDirectCommand,
  onSubmitL2Approval,
  onUpdateDeviceTags,
  onAckAlarm,
}: {
  device: DeviceItem;
  activeTab: WorkbenchTab;
  onTabChange: (tab: WorkbenchTab) => void;
  onBackToList: () => void;
  deviceAlarms: AlarmRecord[];
  onToggleControlMode: (mode: 'local' | 'remote') => void;
  onUpdateShadowDesired: (key: string, nextVal: string) => void;
  onSyncShadowNow: () => void;
  onExecuteDirectCommand: (cmd: ControlCommandDef, value: number) => void;
  onSubmitL2Approval: (cmd: ControlCommandDef, value: number, reason: string) => void;
  onUpdateDeviceTags: (nextTags: Record<string, string>) => void;
  onAckAlarm: (alarmId: string) => void;
}) {
  const { t } = useAppPreferences();
  const [range, setRange] = useState<'15m' | '1h' | '24h'>('15m');

  // Shadow edit state
  const [shadowKey, setShadowKey] = useState(device.shadow[0]?.key ?? '');
  const [shadowVal, setShadowVal] = useState(device.shadow[0]?.desired ?? '');

  // Control state
  const [paramValues, setParamValues] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const c of device.commands) {
      map[c.id] = String(c.defaultValue);
    }
    return map;
  });
  const [controlFeedback, setControlFeedback] = useState<{
    type: 'ok' | 'blocked' | 'pending';
    text: string;
  } | null>(null);
  const [l2ModalCmd, setL2ModalCmd] = useState<{ cmd: ControlCommandDef; value: number } | null>(
    null
  );
  const [l2Reason, setL2Reason] = useState('工艺节拍调整，申请双人复核下发参数。');

  // M3 Diagnostics sandbox state
  const [rawHex, setRawHex] = useState(device.sampleRawHex);
  const decodeResult = useMemo(() => decodeM3Pipeline(rawHex), [rawHex]);

  // KV Tag editor state
  const [newTagKey, setNewTagKey] = useState('');
  const [newTagVal, setNewTagVal] = useState('');

  const chartData =
    range === '15m'
      ? device.telemetry15m
      : range === '1h'
      ? device.telemetry1h
      : device.telemetry24h;

  const handleDispatch = (cmd: ControlCommandDef) => {
    const numVal = Number(paramValues[cmd.id] ?? cmd.defaultValue);
    const check = evaluateControlGuardrail(
      device.controlMode,
      cmd.riskLevel,
      numVal,
      cmd.min,
      cmd.max
    );
    if (!check.allowed) {
      setControlFeedback({ type: 'blocked', text: check.reason });
      return;
    }
    if (check.action === 'require_dual_approval') {
      setL2ModalCmd({ cmd, value: numVal });
      return;
    }
    onExecuteDirectCommand(cmd, numVal);
    setControlFeedback({
      type: 'ok',
      text: `指令「${cmd.name}」(${numVal}${cmd.unit}) 已通过通道下发并收到回执。`,
    });
  };

  return (
    <div className="space-y-4">
      {/* Workbench Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToList}
            className="h-8 px-2.5 rounded-[8px] border border-[#EAEAEF] bg-white hover:bg-[#FAFAFA] text-[12px] font-medium text-[#3F3F46] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('返回设备列表')}</span>
          </button>
          <EntityOrb preset={device.orb} size="md" />
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-[18px] font-semibold text-foreground tracking-[-0.015em] truncate">
                {t(device.name)}
              </h1>
              <StatusPill status={device.status} label={device.statusLabel} />
              <SignalStrengthBars latencyMs={device.latencyMs} status={device.status} />
            </div>
            <div className="text-[12px] text-muted-foreground font-num truncate">
              {device.id} · {device.productName} · {device.groupPath.join(' / ')}
            </div>
          </div>
        </div>
      </div>

      {/* 6 Underline Tabs */}
      <div
        role="tablist"
        aria-label={t('设备详情工作台页签', 'Device Workbench Tabs')}
        className="flex items-center gap-1 border-b border-border overflow-x-auto"
      >
        {WORKBENCH_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(tab.id)}
              className={`h-10 px-3 inline-flex items-center gap-1.5 text-[12.5px] whitespace-nowrap shrink-0 border-b-2 transition-all duration-150 cursor-pointer ${
                active
                  ? 'border-foreground text-foreground font-semibold'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.icon}
              <span>{t(tab.label)}</span>
              {tab.id === 'alarms' && deviceAlarms.filter((a) => a.status === '活动中').length > 0 && (
                <span className="font-num text-[11px] text-jewel-amber">
                  {deviceAlarms.filter((a) => a.status === '活动中').length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* === TAB 1: 实时遥测与时序 === */}
      {activeTab === 'telemetry' && (
        <div key="tab-telemetry" className="space-y-6 animate-view-enter">
          {/* 4-column KPI strip */}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
            {device.metrics.map((m) => (
              <div
                key={m.key}
                className="rounded-[12px] border border-[#EAEAEF] bg-white px-4 py-3.5"
              >
                <div className="text-[12px] text-[#71717A]">{m.label}</div>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-[20px] font-semibold text-[#111113] font-num tracking-[-0.02em]">
                    {m.value}
                  </span>
                  <span className="text-[12px] text-[#71717A] font-num">{m.unit}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#71717A] font-num">
                  <span>波动 {m.delta}</span>
                  <span>{m.updatedAt}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Recharts Cobalt Curve */}
          <div className="rounded-[12px] border border-[#EAEAEF] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <div className="text-[13.5px] font-semibold text-[#111113]">
                  时序遥测曲线 · {device.telemetryPrimaryLabel}（{device.telemetryPrimaryUnit}）
                </div>
                <div className="text-[11.5px] text-[#71717A]">
                  高频采样直通时序库，支持 15 分钟 / 1 小时 / 24 小时多粒度回溯
                </div>
              </div>
              <div className="inline-flex items-center p-0.5 rounded-[8px] bg-[#F4F4F6] border border-[#EAEAEF]">
                {(['15m', '1h', '24h'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={`h-7 px-2.5 rounded-[6px] text-[12px] font-num font-medium transition-colors cursor-pointer ${
                      range === r
                        ? 'bg-white text-[#111113] shadow-2xs'
                        : 'text-[#71717A] hover:text-[#111113]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cobaltFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563EB" stopOpacity={0.14} />
                      <stop offset="100%" stopColor="#2563EB" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 11, fill: 'var(--chart-tick)', fontFamily: 'Inter, "Noto Sans SC", sans-serif' }}
                    axisLine={{ stroke: 'var(--chart-grid)' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--chart-tick)', fontFamily: 'Inter, "Noto Sans SC", sans-serif' }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--popover)',
                      border: '1px solid var(--border)',
                      color: 'var(--foreground)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="primary"
                    name={`${device.telemetryPrimaryLabel} (${device.telemetryPrimaryUnit})`}
                    stroke="var(--jewel-cobalt)"
                    strokeWidth={2}
                    fill="url(#cobaltFill)"
                    dot={false}
                    isAnimationActive={false}
                    activeDot={{ r: 4, fill: '#2563EB', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Tabular Telemetry Stream */}
          <div>
            <SectionGroupHeader
              icon={<Activity className="w-3.5 h-3.5 text-[#2563EB]" />}
              title="最新遥测采样数据流"
              count={chartData.length}
            />
            <div className="border-t border-b border-border overflow-x-auto">
              <table className="w-full min-w-[540px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-[12px] text-muted-foreground">
                    <th className="py-2 pr-4 font-medium whitespace-nowrap">采集时刻</th>
                    <th className="py-2 px-3 font-medium whitespace-nowrap">
                      {device.telemetryPrimaryLabel} ({device.telemetryPrimaryUnit})
                    </th>
                    <th className="py-2 px-3 font-medium whitespace-nowrap">
                      {device.telemetrySecondaryLabel} ({device.telemetrySecondaryUnit})
                    </th>
                    <th className="py-2 pl-3 font-medium text-right whitespace-nowrap">质量码</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[...chartData].reverse().slice(0, 6).map((pt) => (
                    <tr key={pt.time} className="h-[38px] text-[12px]">
                      <td className="py-1.5 pr-4 font-num text-muted-foreground whitespace-nowrap">
                        2026-12-19 {pt.time}:00
                      </td>
                      <td className="py-1.5 px-3 font-num font-medium text-foreground whitespace-nowrap">
                        {pt.primary.toFixed(1)}
                      </td>
                      <td className="py-1.5 px-3 font-num text-foreground/80 whitespace-nowrap">
                        {pt.secondary.toFixed(1)}
                      </td>
                      <td className="py-1.5 pl-3 text-right whitespace-nowrap">
                        <div className="inline-flex justify-end">
                          <StatusBeacon status="online" label="GOOD (0xC0)" compact />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* === TAB 2: 设备影子 (Desired / Reported Diff) === */}
      {activeTab === 'shadow' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border bg-secondary/40 px-4 py-3">
            <div className="text-[12.5px] font-medium text-foreground">
              Desired / Reported 状态对账
            </div>
            <button
              type="button"
              onClick={onSyncShadowNow}
              className="h-8 px-3 rounded-[8px] border border-border bg-card hover:bg-secondary text-[12px] font-medium text-foreground cursor-pointer whitespace-nowrap transition-colors"
            >
              强制同步 Reported 回读
            </button>
          </div>

          <div className="border-t border-b border-border overflow-x-auto">
            <table className="w-full min-w-[600px] text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-[12px] text-muted-foreground">
                  <th className="py-2.5 pr-4 font-medium whitespace-nowrap">属性名称 / Key</th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">Desired（期望态）</th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">Reported（上报态）</th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap">更新时间</th>
                  <th className="py-2.5 pl-3 font-medium text-right whitespace-nowrap">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {device.shadow.map((row) => (
                  <tr
                    key={row.key}
                    className={`h-[46px] ${!row.synced ? 'bg-[#FFFBEB]/60 dark:bg-amber-500/10' : ''}`}
                  >
                    <td className="py-2 pr-4 min-w-[160px]">
                      <div className="text-[13px] font-medium text-foreground whitespace-nowrap">
                        {row.label}
                      </div>
                      <div className="text-[11px] font-num text-muted-foreground whitespace-nowrap">
                        {row.key}
                      </div>
                    </td>
                    <td className="py-2 px-3 font-num text-[13px] font-semibold text-jewel-cobalt whitespace-nowrap">
                      {row.desired} {row.unit}
                    </td>
                    <td className="py-2 px-3 font-num text-[13px] text-foreground whitespace-nowrap">
                      {row.reported} {row.unit}
                    </td>
                    <td className="py-2 px-3 font-num text-[12px] text-muted-foreground whitespace-nowrap">
                      {row.updatedAt}
                    </td>
                    <td className="py-2 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex justify-end">
                        <StatusBeacon
                          status={row.synced ? 'online' : 'warning'}
                          label={row.synced ? '已一致' : '存在偏差 (Delta)'}
                          compact
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Update Desired property form */}
          <div className="rounded-[12px] border border-[#EAEAEF] bg-white p-4">
            <div className="text-[13px] font-semibold text-[#111113] mb-3">
              下发期望属性（更新 Desired）
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1">
                <label htmlFor="shadow-key-select" className="block text-[12px] text-[#71717A] mb-1">
                  目标影子属性
                </label>
                <Select
                  id="shadow-key-select"
                  ariaLabel="目标影子属性"
                  value={shadowKey}
                  onValueChange={(nextKey) => {
                    setShadowKey(nextKey);
                    const found = device.shadow.find((s) => s.key === nextKey);
                    if (found) setShadowVal(found.desired);
                  }}
                  options={device.shadow.map((s) => ({
                    value: s.key,
                    label: `${s.label} (${s.key})`,
                  }))}
                />
              </div>
              <div className="w-[180px]">
                <label htmlFor="shadow-val-input" className="block text-[12px] text-muted-foreground mb-1">
                  期望设定值
                </label>
                <Input
                  id="shadow-val-input"
                  type="text"
                  value={shadowVal}
                  onChange={(e) => setShadowVal(e.target.value)}
                  className="font-num"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (shadowKey && shadowVal.trim()) {
                    onUpdateShadowDesired(shadowKey, shadowVal.trim());
                  }
                }}
                className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12.5px] font-medium hover:bg-[#27272A] cursor-pointer"
              >
                写入 Desired 期望态
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === TAB 3: 反控调试 (Local/Remote Mode + L0–L3 Guardrails) === */}
      {activeTab === 'control' && (
        <div className="space-y-4">
          {/* Local / Remote Interlock Mode Switcher */}
          <div className="rounded-[12px] border border-[#EAEAEF] bg-[#FAFAFA] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[13px] font-semibold text-[#111113] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#D97706]" />
                <span>现场硬件手自动联锁模式（Local / Remote）</span>
              </div>
              <p className="text-[12px] text-[#71717A]">
                {device.controlMode === 'local'
                  ? '当前为 Local（本地手动）模式：所有远程写入指令均由网关与平台双层硬拦截。'
                  : '当前为 Remote（远程可控）模式：L0/L1 可直接下发，L2 需双人审批，L3 安全红线永久锁定。'}
              </p>
            </div>

            <div
              role="group"
              aria-label="切换现场控制模式"
              className="inline-flex items-center p-0.5 rounded-[8px] bg-white border border-[#EAEAEF]"
            >
              <button
                type="button"
                aria-pressed={device.controlMode === 'local'}
                onClick={() => {
                  onToggleControlMode('local');
                  setControlFeedback(null);
                }}
                className={`h-7 px-3 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                  device.controlMode === 'local'
                    ? 'bg-[#111113] text-white'
                    : 'text-[#71717A] hover:text-[#111113]'
                }`}
              >
                Local（本地手动）
              </button>
              <button
                type="button"
                aria-pressed={device.controlMode === 'remote'}
                onClick={() => {
                  onToggleControlMode('remote');
                  setControlFeedback(null);
                }}
                className={`h-7 px-3 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                  device.controlMode === 'remote'
                    ? 'bg-[#111113] text-white'
                    : 'text-[#71717A] hover:text-[#111113]'
                }`}
              >
                Remote（远程可控）
              </button>
            </div>
          </div>

          {controlFeedback && (
            <div
              role="status"
              className={`rounded-[10px] border px-4 py-2.5 text-[12.5px] flex items-center gap-2 ${
                controlFeedback.type === 'blocked'
                  ? 'border-[#DC2626]/30 bg-[#FEF2F2] text-[#DC2626]'
                  : 'border-[#10B981]/30 bg-[#ECFDF5] text-[#065F46]'
              }`}
            >
              {controlFeedback.type === 'blocked' ? (
                <XCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{controlFeedback.text}</span>
            </div>
          )}

          {/* Command Cards with L0–L3 Guardrails */}
          <div className="space-y-3">
            {device.commands.map((cmd) => {
              const isL3 = cmd.riskLevel === 'L3';
              const isLocalBlocked = device.controlMode === 'local' && !isL3;
              return (
                <div
                  key={cmd.id}
                  className={`rounded-[12px] border px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 ${
                    isL3 ? 'bg-[#FAFAFA] border-[#EAEAEF]' : 'bg-white border-[#EAEAEF]'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-[13.5px] font-semibold text-foreground">
                        {cmd.name}
                      </span>
                      <RiskLevelBars level={cmd.riskLevel} showText />
                      <span className="font-num text-[11.5px] text-muted-foreground">
                        {cmd.key}
                      </span>
                    </div>
                    <p className="text-[12px] text-muted-foreground">{cmd.description}</p>
                    {!isL3 && (
                      <div className="text-[11.5px] font-num text-[#71717A]">
                        合法边界：[{cmd.min}, {cmd.max}] {cmd.unit}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!isL3 && (
                      <div className="flex items-center gap-1.5">
                        <Input
                          type="number"
                          aria-label={`${cmd.name} 参数值`}
                          value={paramValues[cmd.id] ?? cmd.defaultValue}
                          onChange={(e) =>
                            setParamValues((prev) => ({ ...prev, [cmd.id]: e.target.value }))
                          }
                          disabled={isLocalBlocked}
                          className="w-24 font-num"
                        />
                        {cmd.unit && (
                          <span className="text-[12px] font-num text-muted-foreground whitespace-nowrap">
                            {cmd.unit}
                          </span>
                        )}
                      </div>
                    )}

                    {isL3 ? (
                      <button
                        type="button"
                        disabled
                        className="h-8 px-3 rounded-[8px] bg-[#F4F4F6] text-[#A1A1AA] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-not-allowed"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>红线永久禁用</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDispatch(cmd)}
                        className={`h-8 px-3 rounded-[8px] text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          isLocalBlocked
                            ? 'bg-white border border-[#EAEAEF] text-[#71717A] hover:border-[#DC2626]/40 hover:text-[#DC2626]'
                            : 'bg-[#111113] text-white hover:bg-[#27272A]'
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {isLocalBlocked
                            ? 'Local 模式拦截测试'
                            : cmd.riskLevel === 'L2'
                            ? '提交双人审批'
                            : '立即下发'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* === TAB 4: 告警记录 === */}
      {activeTab === 'alarms' && (
        <div className="space-y-3">
          <SectionGroupHeader
            icon={<BellRing className="w-3.5 h-3.5 text-[#D97706]" />}
            title="该设备关联活动与历史告警"
            count={deviceAlarms.length}
          />
          {deviceAlarms.length === 0 ? (
            <div className="rounded-[12px] border border-[#EAEAEF] py-10 text-center text-[12.5px] text-[#71717A]">
              该设备近 7 日内无告警记录，运行平稳。
            </div>
          ) : (
            <div className="border-t border-b border-[#EAEAEF] divide-y divide-[#EAEAEF]">
              {deviceAlarms.map((alm) => (
                <div
                  key={alm.id}
                  className="py-3.5 flex flex-wrap items-start justify-between gap-3"
                >
                  <div className="space-y-1 max-w-[680px]">
                    <div className="flex items-center gap-2.5">
                      <StatusPill
                        status={
                          alm.status === '已恢复'
                            ? 'online'
                            : alm.severity === '严重'
                            ? 'error'
                            : 'warning'
                        }
                        label={`${alm.severity} · ${alm.status}`}
                      />
                      <span className="text-[13px] font-semibold text-[#111113]">{alm.title}</span>
                      <span className="text-[11.5px] font-num text-[#71717A]">{alm.code}</span>
                    </div>
                    <p className="text-[12px] text-[#52525B]">{alm.summary}</p>
                    <div className="text-[11.5px] font-num text-[#71717A]">
                      发生时间：{alm.occurredAt}
                      {alm.resolvedAt ? ` · 恢复时间：${alm.resolvedAt}` : ''}
                    </div>
                  </div>
                  {alm.status === '活动中' && (
                    <button
                      type="button"
                      onClick={() => onAckAlarm(alm.id)}
                      className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white hover:bg-[#FAFAFA] text-[12px] font-medium text-[#111113] cursor-pointer"
                    >
                      确认告警
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* === TAB 5: 链路诊断 (Animated Topology Flow + Interactive M3 4-Stage Hex Sandbox) === */}
      {activeTab === 'diagnostics' && (
        <div key="tab-diagnostics" className="space-y-5 animate-view-enter">
          <TopologyFlowDiagram
            channelName={device.channelName}
            endpoint={device.ipOrAddr}
            deviceName={device.name}
            protocol={device.channelName.includes('OPC') ? 'OPC UA' : 'Modbus / S7'}
            status={device.status}
            latencyMs={device.latencyMs}
          />

          {/* Interactive M3 4-stage Hex decode sandbox */}
          <div className="rounded-[12px] border border-[#EAEAEF] bg-white p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[13.5px] font-semibold text-[#111113]">
                  M3 四阶段报文解码沙箱（Jint 隔离 ≤50ms / ≤4MB / 零网络 IO）
                </div>
                <div className="text-[12px] text-[#71717A]">
                  实时输入原始十六进制抓包帧，逐段观测「原始 Hex → Stage 1 Jint 剥离 → Stage 2 Modbus RTU 解码 → 物模型映射值」。
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRawHex('AA 55 01 03 06 00 F6 01 5E 04 B0 8A 9C')}
                  className="h-7 px-2.5 rounded-[6px] border border-[#EAEAEF] text-[11.5px] text-[#3F3F46] hover:bg-[#FAFAFA] cursor-pointer"
                >
                  载入堆垛机正常帧
                </button>
                <button
                  type="button"
                  onClick={() => setRawHex('AA 55 01 03 06 01 48 02 8A 05 DC 71 2A')}
                  className="h-7 px-2.5 rounded-[6px] border border-[#EAEAEF] text-[11.5px] text-[#3F3F46] hover:bg-[#FAFAFA] cursor-pointer"
                >
                  载入高负载样本帧
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="text"
                aria-label="M3 原始十六进制报文输入"
                value={rawHex}
                onChange={(e) => setRawHex(e.target.value)}
                className="flex-1 min-w-[260px] h-9 font-num"
              />
              <span className="h-9 px-3 rounded-[8px] bg-secondary/50 border border-border inline-flex items-center gap-1.5 text-[12px] font-num text-foreground/80 whitespace-nowrap">
                <Play className="w-3.5 h-3.5 text-jewel-emerald" />
                <span>
                  {decodeResult.execTimeMs} ms · {decodeResult.memoryMb} MB
                </span>
              </span>
            </div>

            {!decodeResult.valid ? (
              <div role="alert" className="rounded-[8px] border border-[#DC2626]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-[12px] text-[#DC2626]">
                {decodeResult.error}
              </div>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
                {/* Stage 0 */}
                <div className="rounded-[10px] border border-[#EAEAEF] bg-[#FAFAFA] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#111113]">阶段 0 · 原始物理抓包 Hex</span>
                    <span className="font-num text-[#71717A]">TCP/串口入口</span>
                  </div>
                  <div className="font-num text-[12px] text-[#111113] bg-white border border-[#EAEAEF] rounded-[8px] px-2.5 py-2 break-all">
                    {decodeResult.stage0RawHex}
                  </div>
                </div>

                {/* Stage 1 */}
                <div className="rounded-[10px] border border-[#EAEAEF] bg-[#FAFAFA] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#111113]">阶段 1 · Jint JS 私有帧头剥离</span>
                    <span className="font-num text-[#9333EA]">{decodeResult.execTimeMs} ms</span>
                  </div>
                  <div className="font-num text-[12px] text-[#2563EB] bg-white border border-[#EAEAEF] rounded-[8px] px-2.5 py-2 break-all">
                    {decodeResult.stage1StrippedPayload}
                  </div>
                  <div className="text-[11.5px] text-[#71717A]">{decodeResult.stage1HeaderNote}</div>
                </div>

                {/* Stage 2 */}
                <div className="rounded-[10px] border border-[#EAEAEF] bg-[#FAFAFA] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#111113]">阶段 2 · Modbus RTU 规约解码</span>
                    <StatusPill status="online" label={decodeResult.stage2Protocol.crcStatus} />
                  </div>
                  <div className="text-[11.5px] text-[#52525B] font-num">
                    从站 {decodeResult.stage2Protocol.slaveAddress} · 功能码{' '}
                    {decodeResult.stage2Protocol.functionCode}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {decodeResult.stage2Protocol.registers.map((r) => (
                      <div
                        key={r.addr}
                        className="rounded-[8px] bg-white border border-[#EAEAEF] px-2.5 py-1.5 font-num"
                      >
                        <div className="text-[10.5px] text-[#71717A]">{r.addr}</div>
                        <div className="text-[12px] font-semibold text-[#111113]">{r.uint16}</div>
                        <div className="text-[10.5px] text-[#71717A]">{r.rawHex}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Stage 3 */}
                <div className="rounded-[10px] border border-[#EAEAEF] bg-[#FAFAFA] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#111113]">阶段 3 · 物模型缩放映射值</span>
                    <span className="text-[11.5px] text-[#0D9488] flex items-center gap-1">
                      <ArrowRight className="w-3 h-3" />
                      写入时序库与影子
                    </span>
                  </div>
                  <div className="divide-y divide-[#EAEAEF] rounded-[8px] bg-white border border-[#EAEAEF] px-3">
                    {decodeResult.stage3MappedModel.map((prop) => (
                      <div
                        key={prop.key}
                        className="py-2 flex items-center justify-between text-[12px]"
                      >
                        <span>
                          <span className="font-medium text-[#111113]">{prop.label}</span>
                          <span className="ml-1.5 font-num text-[11px] text-[#71717A]">
                            {prop.key}
                          </span>
                        </span>
                        <span className="font-num font-semibold text-[#2563EB]">
                          {prop.value} {prop.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* === TAB 6: 基础信息与标签 === */}
      {activeTab === 'info' && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
          <div className="rounded-[12px] border border-border bg-card p-4">
            <div className="text-[13.5px] font-semibold text-foreground mb-3">设备基础档案</div>
            <KeyValueMetaList
              rows={[
                { label: '设备名称', value: device.name },
                { label: '设备标识', value: device.id, mono: true },
                { label: '设备角色', value: device.role },
                { label: '关联产品', value: device.productName },
                { label: '所属通道', value: device.channelName },
                { label: '物理地址', value: device.ipOrAddr, mono: true },
                { label: '固件版本', value: device.firmwareVersion, mono: true },
                { label: '通用分组路径', value: device.groupPath.join(' / ') },
                ...(device.readonlySourceSpace
                  ? [{ label: '只读投影来源', value: device.readonlySourceSpace }]
                  : []),
              ]}
            />
          </div>

          <div className="rounded-[12px] border border-border bg-card p-4 space-y-4">
            <div className="text-[13.5px] font-semibold text-foreground">
              KV 标签
            </div>

            <div className="divide-y divide-border border-t border-b border-border">
              {Object.entries(device.tags).map(([k, v]) => (
                <div
                  key={k}
                  className="py-2.5 flex items-center justify-between gap-2 text-[12.5px]"
                >
                  <div className="font-num">
                    <span className="text-muted-foreground">{k}</span>
                    <span className="mx-1.5 text-border-hover">=</span>
                    <span className="font-medium text-foreground">{v}</span>
                  </div>
                  <button
                    type="button"
                    aria-label={`删除标签 ${k}`}
                    onClick={() => {
                      const next = { ...device.tags };
                      delete next[k];
                      onUpdateDeviceTags(next);
                    }}
                    className="w-7 h-7 rounded-[6px] inline-flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Input
                type="text"
                aria-label="新标签键名"
                value={newTagKey}
                onChange={(e) => setNewTagKey(e.target.value)}
                placeholder="键名 (如 shift)"
                className="flex-1 font-num text-[12px]"
              />
              <Input
                type="text"
                aria-label="新标签键值"
                value={newTagVal}
                onChange={(e) => setNewTagVal(e.target.value)}
                placeholder="键值 (如 day-a)"
                className="flex-1 font-num text-[12px]"
              />
              <button
                type="button"
                onClick={() => {
                  const k = newTagKey.trim();
                  const v = newTagVal.trim();
                  if (!k || !v) return;
                  onUpdateDeviceTags({ ...device.tags, [k]: v });
                  setNewTagKey('');
                  setNewTagVal('');
                }}
                className="h-8 px-3 rounded-[8px] bg-[#111113] text-white text-[12px] font-medium inline-flex items-center gap-1 hover:bg-[#27272A] cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>添加标签</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* L2 Dual Approval Submission Modal */}
      <ModalDialog
        open={Boolean(l2ModalCmd)}
        onClose={() => setL2ModalCmd(null)}
        title="提交 L2 双人复核审批申请"
        description="该指令涉及工艺运动或能源核心参数修改，须由本空间另一位管理员二次认证后方可下发"
        footer={
          <>
            <button
              type="button"
              onClick={() => setL2ModalCmd(null)}
              className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white text-[12.5px] text-[#3F3F46] cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => {
                if (!l2ModalCmd) return;
                onSubmitL2Approval(l2ModalCmd.cmd, l2ModalCmd.value, l2Reason.trim());
                setControlFeedback({
                  type: 'ok',
                  text: `L2 工单已提交至「运维与安全 > L2 双人审批」队列（TTL 300s），等待二次认证。`,
                });
                setL2ModalCmd(null);
              }}
              className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12.5px] font-medium hover:bg-[#27272A] cursor-pointer"
            >
              确认提交审批单
            </button>
          </>
        }
      >
        {l2ModalCmd && (
          <div className="space-y-3.5">
            <KeyValueMetaList
              rows={[
                { label: '目标设备', value: device.name },
                { label: '执行指令', value: `${l2ModalCmd.cmd.name} (${l2ModalCmd.cmd.riskLevel})` },
                {
                  label: '设定参数值',
                  value: `${l2ModalCmd.value} ${l2ModalCmd.cmd.unit}`,
                  mono: true,
                },
                { label: '有效期 TTL', value: '300 秒（超时自动失效）', mono: true },
              ]}
            />
            <div>
              <label htmlFor="l2-reason-textarea" className="block text-[12px] font-medium text-foreground/80 mb-1">
                工艺变更原因说明
              </label>
              <Textarea
                id="l2-reason-textarea"
                rows={3}
                value={l2Reason}
                onChange={(e) => setL2Reason(e.target.value)}
              />
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

export function WorkbenchInspector({
  device,
  onSwitchTab,
}: {
  device: DeviceItem;
  onSwitchTab: (tab: WorkbenchTab) => void;
}) {
  const driftCount = device.shadow.filter((s) => !s.synced).length;
  return (
    <div className="space-y-5">
      <InspectorHeader
        orb={device.orb}
        title={device.name}
        subtitle={device.id}
        status={device.status}
        statusLabel={device.statusLabel}
        primaryAction={{ label: '进入反控调试', onClick: () => onSwitchTab('control') }}
        secondaryAction={{ label: 'M3 解码沙箱', onClick: () => onSwitchTab('diagnostics') }}
      />

      <MetricBarCard
        title="24h 采集在线率"
        valueLabel={`${device.heartbeat24h.toFixed(1)}%`}
        percent={device.heartbeat24h}
        subLeft={`延迟 ${device.latencyMs > 0 ? `${device.latencyMs} ms` : '离线'}`}
        subRight={driftCount > 0 ? `影子偏差 ${driftCount} 项` : '影子一致'}
      />

      <KeyValueMetaList
        rows={[
          { label: '控制模式', value: device.controlMode === 'remote' ? 'Remote（远程可控）' : 'Local（本地手动）' },
          { label: '设备角色', value: device.role },
          { label: '专有通道', value: device.channelName },
          { label: '物理端点', value: device.ipOrAddr, mono: true },
          { label: '固件版本', value: device.firmwareVersion, mono: true },
          { label: '通用分组', value: device.groupPath.join(' / ') },
        ]}
      />
    </div>
  );
}
