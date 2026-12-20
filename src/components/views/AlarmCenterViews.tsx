import React from 'react';
import {
  History,
  Layers,
  ShieldAlert,
  SlidersHorizontal,
} from '../primitives/Icons';
import type { AlarmRecord, AlarmRule } from '../../types/iiot';
import { StatusBeacon } from '../primitives/GraphicIndicators';
import {
  InspectorHeader,
  KeyValueMetaList,
  MetricBarCard,
  SectionGroupHeader,
} from '../primitives/CorePrimitives';

export function ActiveAlarmsView({
  alarms,
  selectedId,
  onSelect,
  onAck,
  onResolve,
}: {
  alarms: AlarmRecord[];
  selectedId: string;
  onSelect: (id: string) => void;
  onAck: (id: string) => void;
  onResolve: (id: string) => void;
}) {
  const active = alarms.filter((a) => a.status !== '已恢复');

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">活动告警</h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {active.length} 条未恢复
        </span>
      </div>

      <SectionGroupHeader
        icon={<ShieldAlert className="w-3.5 h-3.5 text-[#D97706]" />}
        title="当前未恢复告警"
        count={active.length}
      />

      {active.length === 0 ? (
        <div className="rounded-[12px] border border-border py-12 text-center text-[13px] text-muted-foreground">
          当前空间无活动告警，全部通道与设备运行正常。
        </div>
      ) : (
        <div className="space-y-3">
          {active.map((alm) => {
            const selected = alm.id === selectedId;
            const suppressedCount = alm.suppressedChildren?.length ?? 0;

            return (
              <article
                key={alm.id}
                onClick={() => onSelect(alm.id)}
                className={`rounded-[12px] border px-4 py-3.5 transition-all duration-150 cursor-pointer ${
                  selected
                    ? 'bg-surface-selected border-border-hover'
                    : 'bg-card border-border hover:border-border-hover'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <StatusBeacon
                        status={alm.severity === '严重' ? 'error' : 'warning'}
                        label={`${alm.severity} · ${alm.status}`}
                        compact
                      />
                      <span className="text-[14px] font-semibold text-foreground">{alm.title}</span>
                      <span className="text-[11.5px] font-num text-muted-foreground whitespace-nowrap">
                        {alm.code}
                      </span>
                      {suppressedCount > 0 && (
                        <span
                          title="点击此条告警在右侧检视器查看被收敛子设备明细"
                          className="inline-flex items-center gap-1 h-5 px-2 rounded-[6px] bg-secondary border border-border text-[11px] font-num text-foreground/80 whitespace-nowrap"
                        >
                          <Layers className="w-3 h-3 text-jewel-amber shrink-0" />
                          <span>已收敛 {suppressedCount} 台子设备</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[12.5px] text-muted-foreground">{alm.summary}</p>
                    <div className="text-[11.5px] text-muted-foreground font-num">
                      {alm.deviceName} · {alm.channelName ?? '--'} · {alm.occurredAt}
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {alm.status === '活动中' && (
                      <button
                        type="button"
                        onClick={() => onAck(alm.id)}
                        className="h-8 px-3 rounded-[8px] border border-border bg-card hover:bg-secondary text-[12px] font-medium text-foreground cursor-pointer whitespace-nowrap transition-colors"
                      >
                        确认告警
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onResolve(alm.id)}
                      className="h-8 px-3 rounded-[8px] bg-primary text-primary-foreground hover:opacity-90 text-[12px] font-medium cursor-pointer whitespace-nowrap transition-opacity"
                    >
                      标记已恢复
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function HistoryAlarmsView({
  alarms,
  selectedId,
  onSelect,
}: {
  alarms: AlarmRecord[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const history = alarms.filter((a) => a.status === '已恢复');
  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">历史告警</h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {history.length} 条已归档
        </span>
      </div>
      <SectionGroupHeader
        icon={<History className="w-3.5 h-3.5 text-muted-foreground" />}
        title="已恢复历史记录"
        count={history.length}
      />
      <div className="border-t border-b border-border overflow-x-auto">
        <table className="w-full min-w-[600px] text-left border-collapse">
          <thead>
            <tr className="border-b border-border text-[12px] text-muted-foreground">
              <th className="py-2.5 pr-3 font-medium whitespace-nowrap">告警标题 / 编码</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">关联设备</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">发生时间</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">恢复时间</th>
              <th className="py-2.5 pl-3 font-medium text-right whitespace-nowrap">状态</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {history.map((alm) => (
              <tr
                key={alm.id}
                onClick={() => onSelect(alm.id)}
                className={`h-[48px] cursor-pointer transition-colors ${
                  alm.id === selectedId ? 'bg-surface-selected' : 'hover:bg-surface-selected/70'
                }`}
              >
                <td className="py-2 pr-3 min-w-[200px]">
                  <div className="text-[13px] font-medium text-foreground whitespace-nowrap">
                    {alm.title}
                  </div>
                  <div className="text-[11px] font-num text-muted-foreground whitespace-nowrap">
                    {alm.code}
                  </div>
                </td>
                <td className="py-2 px-3 text-[12px] text-foreground/80 whitespace-nowrap">
                  {alm.deviceName}
                </td>
                <td className="py-2 px-3 text-[12px] font-num text-muted-foreground whitespace-nowrap">
                  {alm.occurredAt}
                </td>
                <td className="py-2 px-3 text-[12px] font-num text-muted-foreground whitespace-nowrap">
                  {alm.resolvedAt ?? '--'}
                </td>
                <td className="py-2 pl-3 text-right whitespace-nowrap">
                  <div className="inline-flex justify-end">
                    <StatusBeacon status="online" label="已恢复" compact />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AlarmRulesView({
  rules,
  onToggleRule,
}: {
  rules: AlarmRule[];
  onToggleRule: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">告警规则</h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {rules.filter((r) => r.enabled).length}/{rules.length} 启用中
        </span>
      </div>
      <SectionGroupHeader
        icon={<SlidersHorizontal className="w-3.5 h-3.5 text-[#D97706]" />}
        title="空间告警检测规则"
        count={rules.length}
      />
      <div className="border-t border-b border-border divide-y divide-border">
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="py-3.5 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <StatusBeacon
                  status={rule.severity === '严重' ? 'error' : 'warning'}
                  label={rule.severity}
                  compact
                />
                <span className="text-[13.5px] font-semibold text-foreground">{rule.name}</span>
                <span className="text-[11.5px] text-muted-foreground whitespace-nowrap">
                  {rule.targetProduct}
                </span>
              </div>
              <div className="text-[12px] font-num text-jewel-cobalt">{rule.expression}</div>
              <div className="text-[11.5px] text-muted-foreground">
                {rule.convergeStrategy} · 24h 命中{' '}
                <span className="font-num text-foreground">{rule.hitCount24h}</span> 次
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={rule.enabled}
              aria-label={`切换规则 ${rule.name}`}
              onClick={() => onToggleRule(rule.id)}
              className={`h-8 px-3 rounded-[8px] border text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                rule.enabled
                  ? 'border-border bg-secondary text-foreground'
                  : 'border-border bg-card text-muted-foreground'
              }`}
            >
              {rule.enabled ? '已启用' : '已停用'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AlarmInspector({
  alarm,
  onJumpDevice,
  onResolve,
}: {
  alarm: AlarmRecord;
  onJumpDevice: () => void;
  onResolve: () => void;
}) {
  const suppressed = alarm.suppressedChildren ?? [];

  return (
    <div className="space-y-5">
      <InspectorHeader
        seed={alarm.id}
        title={alarm.title}
        subtitle={alarm.code}
        status={alarm.status === '已恢复' ? 'online' : alarm.severity === '严重' ? 'error' : 'warning'}
        statusLabel={`${alarm.severity} · ${alarm.status}`}
        primaryAction={{ label: '定位设备工作台', onClick: onJumpDevice }}
        secondaryAction={{
          label: alarm.status === '已恢复' ? '已完成恢复' : '标记已恢复',
          onClick: onResolve,
          disabled: alarm.status === '已恢复',
        }}
      />

      <MetricBarCard
        title="告警风暴收敛效率"
        valueLabel={
          suppressed.length > 0 ? `抑制 ${suppressed.length} 条衍生离线` : '单点事件'
        }
        percent={suppressed.length > 0 ? 89 : 100}
        subLeft={`根因类型 ${alarm.rootCauseType}`}
        subRight={alarm.occurredAt}
      />

      <KeyValueMetaList
        rows={[
          { label: '告警编码', value: alarm.code, mono: true },
          { label: '关联设备', value: alarm.deviceName },
          { label: '关联通道', value: alarm.channelName ?? '--' },
          { label: '触发时间', value: alarm.occurredAt, mono: true },
          { label: '故障摘要', value: alarm.summary },
        ]}
      />

      {suppressed.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-foreground">已收敛衍生离线子设备</span>
            <span className="font-num text-muted-foreground">{suppressed.length} 台</span>
          </div>
          <div className="rounded-[10px] border border-border bg-secondary/40 divide-y divide-border overflow-hidden">
            {suppressed.map((child) => (
              <div key={child.id} className="px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-foreground truncate">
                    {child.name}
                  </div>
                  <div className="text-[11px] font-num text-muted-foreground truncate">
                    {child.id} · {child.slaveAddr}
                  </div>
                </div>
                <span className="text-[11px] font-num text-muted-foreground whitespace-nowrap shrink-0">
                  {child.lastHeartbeat}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
