import React, { useState } from 'react';
import {
  KeyRound,
  Play,
  RefreshCcw,
  RotateCcw,
  Webhook,
} from '../primitives/Icons';
import type {
  NorthboundApp,
  NorthboundSubscription,
  ReplayEventItem,
} from '../../types/iiot';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { StatusBeacon } from '../primitives/GraphicIndicators';
import {
  EntityOrb,
  InspectorHeader,
  KeyValueMetaList,
  MetricBarCard,
  SectionGroupHeader,
  StatusPill,
} from '../primitives/CorePrimitives';

/* ============================================================================
 * 1. 外部应用与租约 (External Apps & Leases)
 * ============================================================================ */
export function NorthboundAppsView({
  apps,
  selectedId,
  onSelect,
}: {
  apps: NorthboundApp[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          外部应用与租约
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {apps.length} 个北向应用
        </span>
      </div>

      <SectionGroupHeader
        icon={<KeyRound className="w-3.5 h-3.5 text-[#0D9488]" />}
        title="已授权北向应用凭证"
        count={apps.length}
      />

      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
        {apps.map((app) => (
          <div
            key={app.id}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(app.id)}
            onKeyDown={(e) => e.key === 'Enter' && onSelect(app.id)}
            className={`rounded-[12px] border px-4 py-4 min-w-0 overflow-hidden transition-colors cursor-pointer ${
              app.id === selectedId
                ? 'bg-[#FAFAFA] border-[#D4D4DC]'
                : 'bg-white border-[#EAEAEF] hover:border-[#D4D4DC]'
            }`}
          >
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <EntityOrb preset={app.orb} size="md" className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-semibold text-[#111113] truncate">
                    {app.name}
                  </div>
                  <div className="text-[12px] font-num text-[#71717A] truncate">{app.appId}</div>
                </div>
              </div>
              <StatusBeacon status={app.status} label={app.statusLabel} compact className="mt-1 shrink-0" />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {app.scopes.map((sc) => (
                <span
                  key={sc}
                  className="px-2 py-0.5 rounded-[5px] bg-[#F4F4F6] text-[11px] font-num text-[#3F3F46]"
                >
                  {sc}
                </span>
              ))}
            </div>

            <div className="mt-3.5 pt-3 border-t border-[#EAEAEF] flex items-center justify-between text-[11.5px] font-num text-[#71717A]">
              <span>实时 {app.qpsCurrent} QPS · 上限 {app.rateLimitRpm} RPM</span>
              <span>租约至 {app.leaseExpiresAt}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NorthboundAppInspector({
  app,
  onRotateSecret,
  onJumpReplay,
}: {
  app: NorthboundApp;
  onRotateSecret: () => void;
  onJumpReplay: () => void;
}) {
  return (
    <div className="space-y-5">
      <InspectorHeader
        orb={app.orb}
        title={app.name}
        subtitle={app.appId}
        status={app.status}
        statusLabel={app.statusLabel}
        primaryAction={{ label: '游标补数调试', onClick: onJumpReplay }}
        secondaryAction={{ label: '轮换应用密钥', onClick: onRotateSecret }}
      />
      <MetricBarCard
        title="分钟级限流配额水位"
        valueLabel={`${app.qpsCurrent} QPS (${app.usagePercent}%)`}
        percent={app.usagePercent}
        subLeft={`配额上限 ${app.rateLimitRpm} RPM`}
        subRight={`到期 ${app.leaseExpiresAt}`}
      />
      <KeyValueMetaList
        rows={[
          { label: '应用标识', value: app.appId, mono: true },
          { label: '归属团队', value: app.ownerTeam },
          { label: '租约到期日', value: app.leaseExpiresAt, mono: true },
          { label: '授权 Scope', value: app.scopes.join(', '), mono: true },
        ]}
      />
    </div>
  );
}

/* ============================================================================
 * 2. 订阅与死信（MQ / Webhook） with Interactive DLQ Retry
 * ============================================================================ */
export function SubscriptionsDlqView({
  subscriptions,
  selectedId,
  onSelect,
  onRetryDlqMessage,
  onRetryAllDlq,
}: {
  subscriptions: NorthboundSubscription[];
  selectedId: string;
  onSelect: (id: string) => void;
  onRetryDlqMessage: (subId: string, msgId: string) => void;
  onRetryAllDlq: (subId: string) => void;
}) {
  const active = subscriptions.find((s) => s.id === selectedId) ?? subscriptions[0];

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          订阅与死信
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {subscriptions.length} 条推送通道
        </span>
      </div>

      <SectionGroupHeader
        icon={<Webhook className="w-3.5 h-3.5 text-[#0D9488]" />}
        title="北向事件订阅通道"
        count={subscriptions.length}
      />

      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
        {subscriptions.map((sub) => (
          <div
            key={sub.id}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(sub.id)}
            onKeyDown={(e) => e.key === 'Enter' && onSelect(sub.id)}
            className={`rounded-[12px] border px-4 py-3.5 min-w-0 overflow-hidden transition-colors cursor-pointer ${
              sub.id === active?.id
                ? 'bg-[#FAFAFA] border-[#D4D4DC]'
                : 'bg-white border-[#EAEAEF] hover:border-[#D4D4DC]'
            }`}
          >
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-semibold text-[#111113] truncate">
                  {sub.name}
                </div>
                <div className="text-[11.5px] font-num text-[#71717A] truncate mt-0.5">
                  {sub.appId} · {sub.transport}
                </div>
              </div>
              <StatusBeacon status={sub.status} label={sub.statusLabel} compact className="mt-1 shrink-0" />
            </div>
            <div className="mt-2.5 text-[11.5px] font-num text-[#52525B] truncate">
              {sub.target}
            </div>
            <div className="mt-3 pt-2.5 border-t border-[#EAEAEF] flex items-center justify-between text-[11.5px] font-num text-[#71717A]">
              <span>24h 投递 {sub.delivered24h.toLocaleString()}</span>
              <span className={sub.dlqCount > 0 ? 'text-[#D97706] font-semibold' : 'text-[#10B981]'}>
                死信 {sub.dlqCount} 条
              </span>
            </div>
          </div>
        ))}
      </div>

      {active && (
        <div className="space-y-2.5">
          <SectionGroupHeader
            icon={<RotateCcw className="w-3.5 h-3.5 text-[#D97706]" />}
            title={`死信队列明细 · ${active.name}`}
            count={active.dlqMessages.filter((m) => !m.retried).length}
            action={
              active.dlqCount > 0 && (
                <button
                  type="button"
                  onClick={() => onRetryAllDlq(active.id)}
                  className="h-7 px-3 rounded-[8px] bg-[#111113] text-white text-[12px] font-medium hover:bg-[#27272A] cursor-pointer"
                >
                  全部重投死信 ({active.dlqCount})
                </button>
              )
            }
          />

          <div className="border-t border-b border-[#EAEAEF] divide-y divide-[#EAEAEF]">
            {active.dlqMessages.map((msg) => (
              <div
                key={msg.msgId}
                className="py-3 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-num text-[12px] font-semibold text-[#111113]">
                      {msg.msgId}
                    </span>
                    <span className="text-[12px] text-[#3F3F46]">{msg.deviceName}</span>
                    <span className="font-num text-[11.5px] text-[#71717A]">{msg.eventType}</span>
                    <StatusPill
                      status={msg.retried ? 'online' : 'warning'}
                      label={msg.retried ? '已重投成功' : '待重投'}
                    />
                  </div>
                  <div className="text-[12px] text-[#DC2626]">{msg.reason}</div>
                  <div className="font-num text-[11.5px] text-[#52525B] bg-[#FAFAFA] border border-[#EAEAEF] rounded-[6px] px-2.5 py-1.5 break-all">
                    {msg.payloadPreview}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={msg.retried}
                  onClick={() => onRetryDlqMessage(active.id, msg.msgId)}
                  className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white hover:bg-[#FAFAFA] disabled:opacity-40 text-[12px] font-medium text-[#111113] shrink-0 cursor-pointer"
                >
                  {msg.retried ? '已完成重投' : '单条重投'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SubscriptionInspector({
  subscription,
  onRetryAll,
}: {
  subscription: NorthboundSubscription;
  onRetryAll: () => void;
}) {
  return (
    <div className="space-y-5">
      <InspectorHeader
        seed={subscription.id}
        title={subscription.name}
        subtitle={subscription.appId}
        status={subscription.status}
        statusLabel={subscription.statusLabel}
        primaryAction={{
          label: subscription.dlqCount > 0 ? `重投死信 (${subscription.dlqCount})` : '死信队列已清空',
          onClick: onRetryAll,
          disabled: subscription.dlqCount === 0,
        }}
      />
      <MetricBarCard
        title="24h 投递成功率"
        valueLabel={subscription.dlqCount === 0 ? '100.0%' : '99.98%'}
        percent={subscription.dlqCount === 0 ? 100 : 99.4}
        subLeft={`均延迟 ${subscription.avgLatencyMs} ms`}
        subRight={`待处理死信 ${subscription.dlqCount} 条`}
      />
      <KeyValueMetaList
        rows={[
          { label: '传输通道', value: subscription.transport },
          { label: '目标端点', value: subscription.target, mono: true },
          { label: '订阅事件', value: subscription.eventTypes.join(', '), mono: true },
          { label: '24h 投递量', value: subscription.delivered24h.toLocaleString(), mono: true },
        ]}
      />
    </div>
  );
}

/* ============================================================================
 * 3. 游标补数调试 (GET /open/v1/spaces/{spaceId}/events/replay)
 * ============================================================================ */
export function CursorReplayView({
  spaceId,
  events,
}: {
  spaceId: string;
  events: ReplayEventItem[];
}) {
  const [afterCursor, setAfterCursor] = useState('cur_20261219_00084120');
  const [eventType, setEventType] = useState<string>('ALL');
  const [limit, setLimit] = useState('10');
  const [executedAt, setExecutedAt] = useState<string>('14:30:12');

  const filtered = events
    .filter((ev) => ev.cursor > afterCursor)
    .filter((ev) => eventType === 'ALL' || ev.eventType === eventType)
    .slice(0, Math.max(1, Number(limit) || 10));

  const requestUrl = `GET /open/v1/spaces/${spaceId}/events/replay?after=${afterCursor}&limit=${limit}${
    eventType !== 'ALL' ? `&type=${eventType}` : ''
  }`;

  const jsonBody = JSON.stringify(
    {
      spaceId,
      nextCursor: filtered[filtered.length - 1]?.cursor ?? afterCursor,
      hasMore: false,
      count: filtered.length,
      items: filtered.map((ev) => ({
        cursor: ev.cursor,
        timestamp: ev.timestamp,
        deviceId: ev.deviceId,
        deviceName: ev.deviceName,
        eventType: ev.eventType,
        payload: JSON.parse(ev.payload),
      })),
    },
    null,
    2
  );

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          游标补数调试
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">Event Replay</span>
      </div>

      <div className="rounded-[12px] border border-border bg-card p-4 space-y-3.5">
        <div className="rounded-[8px] bg-secondary/50 border border-border px-3 py-2 font-num text-[12px] text-jewel-cobalt break-all">
          {requestUrl}
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3 items-end">
          <div>
            <label htmlFor="replay-cursor-input" className="block text-[12px] text-muted-foreground mb-1">
              起始游标（after）
            </label>
            <Input
              id="replay-cursor-input"
              type="text"
              value={afterCursor}
              onChange={(e) => setAfterCursor(e.target.value)}
              className="font-num text-[12px]"
            />
          </div>
          <div>
            <label htmlFor="replay-type-select" className="block text-[12px] text-muted-foreground mb-1">
              事件类型筛选
            </label>
            <Select
              id="replay-type-select"
              ariaLabel="事件类型筛选"
              value={eventType}
              onValueChange={setEventType}
              triggerClassName="font-num text-[12px]"
              options={[
                { value: 'ALL', label: '全部事件' },
                { value: 'telemetry.reported', label: 'telemetry.reported' },
                { value: 'alarm.raised', label: 'alarm.raised' },
                { value: 'shadow.updated', label: 'shadow.updated' },
                { value: 'command.acked', label: 'command.acked' },
              ]}
            />
          </div>
          <div className="flex items-end gap-2">
            <div className="w-20 shrink-0">
              <label htmlFor="replay-limit-input" className="block text-[12px] text-muted-foreground mb-1">
                条数
              </label>
              <Input
                id="replay-limit-input"
                type="number"
                min={1}
                max={100}
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                className="font-num text-[12px] px-2.5"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setExecutedAt(
                  `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
                );
              }}
              className="flex-1 h-8 px-3 rounded-[8px] bg-[#111113] text-white text-[12px] font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#27272A] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>执行拉取</span>
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-[12px] border border-[#EAEAEF] bg-white p-4 space-y-2.5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-semibold text-[#111113] flex items-center gap-1.5">
            <RefreshCcw className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>HTTP 200 OK · 返回 {filtered.length} 条有序事件</span>
          </span>
          <span className="font-num text-[#71717A]">最近执行 {executedAt} · 耗时 14 ms</span>
        </div>
        <pre className="rounded-[10px] bg-[#FAFAFA] border border-[#EAEAEF] p-3.5 text-[11.5px] font-num text-[#27272A] overflow-x-auto max-h-[380px]">
          {jsonBody}
        </pre>
      </div>
    </div>
  );
}
