import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  GitBranch,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from '../primitives/Icons';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DualApprovalItem, LinkageRule } from '../../types/iiot';
import { OBSERVABILITY_L1_L5_SERIES } from '../../data/mockData';
import {
  InspectorHeader,
  KeyValueMetaList,
  MetricBarCard,
  SectionGroupHeader,
  StatusPill,
} from '../primitives/CorePrimitives';

/* ============================================================================
 * 1. L2 双人审批 (Dual Approval Queue + Live TTL + 5-Layer Safety Precheck)
 * ============================================================================ */
export function DualApprovalsView({
  approvals,
  selectedId,
  onSelect,
}: {
  approvals: DualApprovalItem[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const pending = approvals.filter((a) => a.status === '待复核');
  const completed = approvals.filter((a) => a.status !== '待复核');

  const renderCard = (item: DualApprovalItem) => {
    const selected = item.id === selectedId;
    const remaining = Math.max(0, item.ttlSeconds - elapsedSec);
    const statusMap =
      item.status === '待复核' ? 'warning' : item.status === '已批准' ? 'online' : 'error';

    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        onClick={() => onSelect(item.id)}
        onKeyDown={(e) => e.key === 'Enter' && onSelect(item.id)}
        className={`rounded-[12px] border px-4 py-3.5 transition-colors cursor-pointer ${
          selected
            ? 'bg-[#FAFAFA] border-[#D4D4DC]'
            : 'bg-white border-[#EAEAEF] hover:border-[#D4D4DC]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[14px] font-semibold text-[#111113]">{item.commandName}</span>
              <span className="font-num text-[11.5px] text-[#71717A]">{item.ticketNo}</span>
            </div>
            <div className="text-[12px] text-[#52525B] mt-0.5">
              目标设备：{item.deviceName} · 申请人：{item.requester}（{item.requesterRole}）
            </div>
          </div>

          <div className="flex items-center gap-3">
            {item.status === '待复核' && (
              <span className="inline-flex items-center gap-1 text-[12px] font-num text-[#D97706]">
                <Clock className="w-3.5 h-3.5" />
                <span>TTL {remaining}s</span>
              </span>
            )}
            <StatusPill status={statusMap} label={item.status} />
          </div>
        </div>

        <p className="mt-2.5 text-[12px] text-[#52525B]">{item.reason}</p>

        {/* Parameter Before / After Diff */}
        <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2.5">
          <div className="rounded-[8px] border border-[#EAEAEF] bg-white px-3 py-2">
            <div className="text-[11px] text-[#71717A] mb-1">变更前现场回读（Before）</div>
            <div className="space-y-0.5 text-[12px]">
              {Object.entries(item.beforeParams).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-2">
                  <span className="text-[#71717A]">{k}</span>
                  <span className="font-num text-[#3F3F46]">{v}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[8px] border border-[#EAEAEF] bg-white px-3 py-2">
            <div className="text-[11px] text-[#2563EB] font-medium mb-1">
              变更后目标设定（After）
            </div>
            <div className="space-y-0.5 text-[12px]">
              {Object.entries(item.afterParams).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-2">
                  <span className="text-[#71717A]">{k}</span>
                  <span className="font-num font-semibold text-[#111113]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          L2 双人审批队列
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {pending.length} 条待复核
        </span>
      </div>

      <SectionGroupHeader
        icon={<ShieldAlert className="w-3.5 h-3.5 text-[#D97706]" />}
        title="待复核申请"
        count={pending.length}
      />

      {pending.length === 0 ? (
        <div className="rounded-[12px] border border-[#EAEAEF] py-8 text-center text-[12.5px] text-[#71717A]">
          当前空间无待复核 L2 反控工单。
        </div>
      ) : (
        <div className="space-y-3">{pending.map(renderCard)}</div>
      )}

      {completed.length > 0 && (
        <div>
          <SectionGroupHeader
            icon={<ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />}
            title="已处理复核记录"
            count={completed.length}
          />
          <div className="space-y-3">{completed.map(renderCard)}</div>
        </div>
      )}
    </div>
  );
}

export function DualApprovalInspector({
  approval,
  onApprove,
  onReject,
}: {
  approval: DualApprovalItem;
  onApprove: () => void;
  onReject: () => void;
}) {
  const isPending = approval.status === '待复核';
  const passedCount = approval.prechecks.filter((p) => p.passed).length;

  return (
    <div className="space-y-5">
      <InspectorHeader
        seed={approval.ticketNo}
        title={approval.commandName}
        subtitle={`${approval.ticketNo} · ${approval.deviceName}`}
        status={isPending ? 'warning' : approval.status === '已批准' ? 'online' : 'error'}
        statusLabel={
          isPending
            ? '待刘博阳二次认证'
            : `${approval.status} · ${approval.reviewer ?? '刘博阳'}`
        }
        primaryAction={{
          label: isPending ? '二次认证并批准' : `状态：${approval.status}`,
          onClick: onApprove,
          disabled: !isPending,
        }}
        secondaryAction={{
          label: '驳回申请',
          onClick: onReject,
          disabled: !isPending,
        }}
      />

      <MetricBarCard
        title="五道安全防线预检通过率"
        valueLabel={`${passedCount} / ${approval.prechecks.length} 项通过`}
        percent={Math.round((passedCount / approval.prechecks.length) * 100)}
        subLeft="硬件联锁 + 边界校验"
        subRight={isPending ? '可安全放行' : approval.reviewedAt ?? '已归档'}
      />

      {/* 5-Layer Safety Precheck List */}
      <div className="space-y-2">
        <div className="text-[12px] font-semibold text-[#111113]">五道安全防线实时预检</div>
        <div className="rounded-[12px] border border-[#EAEAEF] divide-y divide-[#EAEAEF] bg-[#FAFAFA]">
          {approval.prechecks.map((chk) => (
            <div key={chk.layer} className="px-3 py-2.5 flex items-start gap-2">
              {chk.passed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-[#DC2626] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="text-[12px] font-medium text-[#111113]">
                  <span className="font-num text-[#71717A] mr-1">{chk.layer}</span>
                  {chk.label}
                </div>
                <div className="text-[11px] text-[#71717A] mt-0.5">{chk.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <KeyValueMetaList
        rows={[
          { label: '发起申请', value: `${approval.requester} (${approval.requestedAt})` },
          { label: '目标设备', value: approval.deviceName },
          { label: '风险等级', value: `${approval.riskLevel}（双人复核）`, mono: true },
          ...(approval.reviewer
            ? [{ label: '复核决策人', value: `${approval.reviewer} (${approval.reviewedAt})` }]
            : []),
        ]}
      />
    </div>
  );
}

/* ============================================================================
 * 2. 联动与熔断 (Linkage & Circuit Breakers)
 * ============================================================================ */
export function LinkageBreakerView({
  rules,
  onToggleEnable,
  onResetBreaker,
}: {
  rules: LinkageRule[];
  onToggleEnable: (id: string) => void;
  onResetBreaker: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          联动与熔断保护
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {rules.length} 条联动策略
        </span>
      </div>

      <SectionGroupHeader
        icon={<GitBranch className="w-3.5 h-3.5 text-[#9333EA]" />}
        title="空间联动规则与熔断器状态"
        count={rules.length}
      />

      <div className="space-y-3">
        {rules.map((rule) => {
          const isTripped = rule.breakerState === '已熔断';
          return (
            <div
              key={rule.id}
              className="rounded-[12px] border border-[#EAEAEF] bg-white px-4 py-3.5 flex flex-wrap items-start justify-between gap-4"
            >
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-[13.5px] font-semibold text-[#111113]">{rule.name}</span>
                  <StatusPill
                    status={isTripped ? 'error' : rule.enabled ? 'online' : 'offline'}
                    label={isTripped ? '熔断器已跳闸' : rule.enabled ? '闭合正常' : '已停用'}
                  />
                </div>
                <div className="text-[12px] text-[#52525B]">
                  <span className="text-[#71717A]">触发条件：</span>
                  <span className="font-num">{rule.trigger}</span>
                </div>
                <div className="text-[12px] text-[#52525B]">
                  <span className="text-[#71717A]">执行动作：</span>
                  {rule.action}
                </div>
                <div className="text-[11.5px] font-num text-[#71717A]">
                  近 1h 触发 {rule.triggered1h} 次 · 熔断策略：{rule.breakerThreshold}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isTripped && (
                  <button
                    type="button"
                    onClick={() => onResetBreaker(rule.id)}
                    className="h-8 px-3 rounded-[8px] bg-[#111113] text-white text-[12px] font-medium inline-flex items-center gap-1.5 hover:bg-[#27272A] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>手动复位熔断器</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleEnable(rule.id)}
                  className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white hover:bg-[#FAFAFA] text-[12px] font-medium text-[#111113] cursor-pointer"
                >
                  {rule.enabled ? '停用联动' : '启用联动'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. L1~L5 链路观测 (End-to-End L1–L5 Link Observability)
 * ============================================================================ */
export function LinkObservabilityView() {
  const stages = [
    { id: 'L1', name: 'L1 现场采集层', value: '4.2 ms', desc: 'Modbus / OPC UA 物理轮询往返', ok: true },
    { id: 'L2', name: 'L2 接入网关层', value: '6.0 ms', desc: '通道连接池与背压队列', ok: true },
    { id: 'L3', name: 'L3 沙箱解码层', value: '1.8 ms', desc: 'Jint Stage-1/2 解码（≤50ms）', ok: true },
    { id: 'L4', name: 'L4 时序落盘层', value: '5.2 ms', desc: '热存储批量写入与影子比对', ok: true },
    { id: 'L5', name: 'L5 北向分发层', value: '8.0 ms', desc: 'RabbitMQ / Webhook 投递', ok: true },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          L1~L5 端到端链路观测
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">
          平均总延迟 25.2 ms
        </span>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
        {stages.map((st) => (
          <div
            key={st.id}
            className="rounded-[12px] border border-[#EAEAEF] bg-white px-3.5 py-3 space-y-1"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#71717A]">{st.name}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
            </div>
            <div className="text-[18px] font-semibold font-num text-[#111113]">{st.value}</div>
            <div className="text-[11px] text-[#71717A]">{st.desc}</div>
          </div>
        ))}
      </div>

      <div className="rounded-[12px] border border-[#EAEAEF] bg-white p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-[13.5px] font-semibold text-[#111113] flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#2563EB]" />
              <span>各阶段 P95 处理延迟趋势（ms）</span>
            </div>
            <div className="text-[11.5px] text-[#71717A]">
              端到端总延迟均值 25.2 ms，远低于工业实时监控 100 ms SLO 红线
            </div>
          </div>
          <div className="flex items-center gap-3 text-[11.5px] text-[#52525B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-[#2563EB] inline-block" />
              L5 北向分发
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-[#0D9488] inline-block" />
              L2 接入网关
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-[#9333EA] inline-block" />
              L3 Jint 解码
            </span>
          </div>
        </div>

        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={OBSERVABILITY_L1_L5_SERIES}
              margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
            >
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
                width={38}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #EAEAEF',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey="l5Northbound"
                name="L5 北向分发 (ms)"
                stroke="#2563EB"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="l2Ingest"
                name="L2 接入网关 (ms)"
                stroke="#0D9488"
                strokeWidth={1.8}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="l3Decode"
                name="L3 Jint 解码 (ms)"
                stroke="#9333EA"
                strokeWidth={1.8}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
