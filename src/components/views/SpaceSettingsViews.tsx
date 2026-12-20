import React, { useState } from 'react';
import {
  ArrowRightLeft,
  FolderKanban,
  HardDrive,
  Share2,
  Users,
} from '../primitives/Icons';
import type {
  CrossSpaceShare,
  ProjectSpace,
  SpaceMember,
  StorageRetentionPolicy,
} from '../../types/iiot';
import { Input } from '../ui/input';
import { Select } from '../ui/select';
import { StatusBeacon } from '../primitives/GraphicIndicators';
import {
  EntityOrb,
  KeyValueMetaList,
  MetricBarCard,
  ModalDialog,
  SectionGroupHeader,
  StatusPill,
} from '../primitives/CorePrimitives';

/* ============================================================================
 * 1. 成员与角色 (SpaceAdmin / SpaceViewer)
 * ============================================================================ */
export function MembersView({
  members,
  onToggleRole,
  onInviteMember,
}: {
  members: SpaceMember[];
  onToggleRole: (id: string) => void;
  onInviteMember: (name: string, email: string, role: 'SpaceAdmin' | 'SpaceViewer', dept: string) => void;
}) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dept, setDept] = useState('华东现场运维组');
  const [role, setRole] = useState<'SpaceAdmin' | 'SpaceViewer'>('SpaceViewer');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
            成员与角色
          </h1>
          <span className="text-[12px] font-num text-muted-foreground">
            {members.length} 位空间成员
          </span>
        </div>
        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="h-8 px-3 rounded-[8px] border border-border bg-card hover:bg-secondary text-[12px] font-medium text-foreground cursor-pointer whitespace-nowrap transition-colors"
        >
          + 添加空间成员
        </button>
      </div>

      <SectionGroupHeader
        icon={<Users className="w-3.5 h-3.5 text-[#4F46E5]" />}
        title="空间成员清单"
        count={members.length}
      />

      <div className="border-t border-b border-border overflow-x-auto">
        <table className="w-full min-w-[620px] text-left border-collapse">
          <thead>
            <tr className="border-b border-border text-[12px] text-muted-foreground">
              <th className="py-2.5 pr-4 font-medium whitespace-nowrap">成员姓名 / 邮箱</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">归属部门</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">空间角色</th>
              <th className="py-2.5 px-3 font-medium whitespace-nowrap">MFA 令牌</th>
              <th className="py-2.5 pl-3 font-medium text-right whitespace-nowrap">权限操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {members.map((m) => (
              <tr key={m.id} className="h-[50px]">
                <td className="py-2 pr-4 min-w-[180px]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <EntityOrb seed={m.email} size="sm" className="shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-foreground whitespace-nowrap">
                        {m.name}
                      </div>
                      <div className="text-[11px] font-num text-muted-foreground whitespace-nowrap">
                        {m.email}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-2 px-3 text-[12px] text-foreground/80 whitespace-nowrap">
                  {m.department}
                </td>
                <td className="py-2 px-3 font-num text-[12px] font-medium text-foreground whitespace-nowrap">
                  {m.role}
                </td>
                <td className="py-2 px-3 whitespace-nowrap">
                  <StatusBeacon
                    status={m.mfaEnabled ? 'online' : 'warning'}
                    label={m.mfaEnabled ? '已绑定 MFA' : '未绑定'}
                    compact
                  />
                </td>
                <td className="py-2 pl-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    disabled={m.email === 'liuboyang@wac.io'}
                    onClick={() => onToggleRole(m.id)}
                    className="h-7 px-2.5 rounded-[6px] border border-border bg-card hover:bg-secondary disabled:opacity-40 text-[11.5px] text-foreground cursor-pointer whitespace-nowrap transition-colors"
                  >
                    切换为 {m.role === 'SpaceAdmin' ? 'SpaceViewer' : 'SpaceAdmin'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ModalDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="添加空间成员"
        description="为本空间授予 SpaceAdmin 或 SpaceViewer 角色"
        footer={
          <>
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white text-[12px] cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => {
                if (!name.trim() || !email.trim()) return;
                onInviteMember(name.trim(), email.trim(), role, dept.trim());
                setName('');
                setEmail('');
                setInviteOpen(false);
              }}
              className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12px] font-medium cursor-pointer"
            >
              确认添加
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label htmlFor="mem-name" className="block text-[12px] text-foreground/80 mb-1">
              成员姓名
            </label>
            <Input
              id="mem-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：陆文涛"
            />
          </div>
          <div>
            <label htmlFor="mem-email" className="block text-[12px] text-foreground/80 mb-1">
              企业邮箱
            </label>
            <Input
              id="mem-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="luwentao@wac.io"
              className="font-num"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="mem-dept" className="block text-[12px] text-foreground/80 mb-1">
                部门
              </label>
              <Input
                id="mem-dept"
                type="text"
                value={dept}
                onChange={(e) => setDept(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="mem-role" className="block text-[12px] text-foreground/80 mb-1">
                空间角色
              </label>
              <Select
                id="mem-role"
                ariaLabel="空间角色"
                value={role}
                onValueChange={(val) => setRole(val as 'SpaceAdmin' | 'SpaceViewer')}
                triggerClassName="font-num"
                options={[
                  { value: 'SpaceViewer', label: 'SpaceViewer' },
                  { value: 'SpaceAdmin', label: 'SpaceAdmin' },
                ]}
              />
            </div>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}

/* ============================================================================
 * 2. 跨空间共享审批 (Cross-Space Read-Only Sharing)
 * ============================================================================ */
export function CrossSpaceSharingView({
  shares,
  onApproveShare,
  onRevokeShare,
}: {
  shares: CrossSpaceShare[];
  onApproveShare: (id: string) => void;
  onRevokeShare: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          跨空间只读共享
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">
          {shares.length} 项共享契约
        </span>
      </div>

      <SectionGroupHeader
        icon={<Share2 className="w-3.5 h-3.5 text-[#0D9488]" />}
        title="跨空间只读共享契约"
        count={shares.length}
      />

      <div className="space-y-3">
        {shares.map((shr) => (
          <div
            key={shr.id}
            className="rounded-[12px] border border-[#EAEAEF] bg-white px-4 py-3.5 flex flex-wrap items-start justify-between gap-4"
          >
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-[13.5px] font-semibold text-[#111113]">
                  {shr.resourceName}
                </span>
                <span className="font-num text-[11.5px] text-[#71717A]">{shr.endpoint}</span>
                <StatusPill
                  status={
                    shr.status === '已生效'
                      ? 'online'
                      : shr.status === '待审批'
                      ? 'warning'
                      : 'offline'
                  }
                  label={shr.status}
                />
              </div>
              <div className="text-[12px] text-[#52525B]">
                提供方：{shr.sourceSpaceName} → 消费方：{shr.targetSpaceName} · 权限：{shr.permission}
              </div>
              <p className="text-[12px] text-[#71717A]">申请说明：{shr.reason}</p>
              <div className="text-[11px] font-num text-[#71717A]">
                申请人：{shr.requestedBy} · {shr.requestedAt}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {shr.status === '待审批' && (
                <button
                  type="button"
                  onClick={() => onApproveShare(shr.id)}
                  className="h-8 px-3 rounded-[8px] bg-[#111113] text-white text-[12px] font-medium hover:bg-[#27272A] cursor-pointer"
                >
                  批准只读共享
                </button>
              )}
              {shr.status !== '已撤销' && (
                <button
                  type="button"
                  onClick={() => onRevokeShare(shr.id)}
                  className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white hover:bg-[#FAFAFA] text-[12px] text-[#3F3F46] cursor-pointer"
                >
                  撤销共享
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. 存储与保留策略 (Storage & Retention Policy)
 * ============================================================================ */
export function StorageRetentionView({
  policy,
  onSavePolicy,
}: {
  policy: StorageRetentionPolicy;
  onSavePolicy: (next: StorageRetentionPolicy) => void;
}) {
  const [hotDays, setHotDays] = useState(policy.hotTelemetryDays);
  const [coldDays, setColdDays] = useState(policy.coldArchiveDays);
  const [sampleRate, setSampleRate] = useState(policy.rawFrameSampleRate);

  const usedPct = Math.round((policy.storageUsedGb / policy.storageQuotaGb) * 100);

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          存储与保留策略
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">
          已用 {usedPct}%
        </span>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
        <MetricBarCard
          title="时序与报文存储空间占用"
          valueLabel={`${policy.storageUsedGb} / ${policy.storageQuotaGb} GB`}
          percent={usedPct}
          subLeft={`热数据 ${hotDays} 天 · 冷归档 ${coldDays} 天`}
          subRight={`${usedPct}%`}
          markerPercent={80}
        />
        <MetricBarCard
          title="WORM 审计日志合规留存"
          valueLabel={`${policy.auditImmutableYears} 年不可篡改`}
          percent={100}
          subLeft="符合工业等保与 GSP 审计追踪"
          subRight="只追加写保护"
        />
      </div>

      <div className="rounded-[12px] border border-border bg-card p-5 space-y-4">
        <div className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-jewel-cobalt" />
          <span>保留周期参数调节</span>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
          <div>
            <label htmlFor="ret-hot" className="block text-[12px] text-muted-foreground mb-1">
              热时序数据保留（天）
            </label>
            <Select
              id="ret-hot"
              ariaLabel="热时序数据保留（天）"
              value={String(hotDays)}
              onValueChange={(val) => setHotDays(Number(val))}
              triggerClassName="font-num"
              options={[
                { value: '7', label: '7 天' },
                { value: '30', label: '30 天' },
                { value: '90', label: '90 天' },
                { value: '180', label: '180 天' },
              ]}
            />
          </div>
          <div>
            <label htmlFor="ret-cold" className="block text-[12px] text-muted-foreground mb-1">
              冷归档压缩保留（天）
            </label>
            <Select
              id="ret-cold"
              ariaLabel="冷归档压缩保留（天）"
              value={String(coldDays)}
              onValueChange={(val) => setColdDays(Number(val))}
              triggerClassName="font-num"
              options={[
                { value: '30', label: '30 天' },
                { value: '180', label: '180 天' },
                { value: '365', label: '365 天（1 年）' },
                { value: '1095', label: '1095 天（3 年）' },
              ]}
            />
          </div>
          <div>
            <label htmlFor="ret-sample" className="block text-[12px] text-muted-foreground mb-1">
              M3 原始报文抽样比例（%）
            </label>
            <Input
              id="ret-sample"
              type="number"
              min={1}
              max={100}
              value={sampleRate}
              onChange={(e) => setSampleRate(Number(e.target.value))}
              className="font-num"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() =>
              onSavePolicy({
                ...policy,
                hotTelemetryDays: hotDays,
                coldArchiveDays: coldDays,
                rawFrameSampleRate: sampleRate,
              })
            }
            className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12.5px] font-medium hover:bg-[#27272A] cursor-pointer"
          >
            保存保留策略
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. 空间信息与所有权移交 (Space Info & Transfer Ownership)
 * ============================================================================ */
export function SpaceInfoTransferView({
  space,
  onTransferOwnership,
}: {
  space: ProjectSpace;
  onTransferOwnership: (nextOwnerName: string, nextOwnerEmail: string) => void;
}) {
  const [transferOpen, setTransferOpen] = useState(false);
  const [nextOwnerName, setNextOwnerName] = useState('刘博阳');
  const [nextOwnerEmail, setNextOwnerEmail] = useState('liuboyang@wac.io');
  const [confirmCode, setConfirmCode] = useState('');

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[20px] font-semibold text-foreground tracking-[-0.02em]">
          空间信息与移交
        </h1>
        <span className="text-[12px] font-num text-muted-foreground">{space.code}</span>
      </div>

      <div className="rounded-[12px] border border-[#EAEAEF] bg-white p-5 space-y-4">
        <div className="flex items-center gap-3">
          <EntityOrb preset={space.orb} size="lg" />
          <div>
            <div className="text-[15px] font-semibold text-[#111113]">{space.name}</div>
            <div className="text-[12px] font-num text-[#71717A]">
              {space.code} · {space.cidr}
            </div>
          </div>
        </div>

        <KeyValueMetaList
          rows={[
            { label: '空间归属', value: space.category === 'internal' ? '内部生产空间' : '外部租用空间' },
            { label: '当前所有者', value: `${space.ownerName} (${space.ownerEmail})` },
            { label: '部署机房', value: space.regionLabel },
            { label: '创建时间', value: space.createdAt, mono: true },
            { label: '业务说明', value: space.description },
          ]}
        />
      </div>

      <div className="rounded-[12px] border border-[#EAEAEF] bg-[#FAFAFA] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-[560px]">
          <div className="text-[13.5px] font-semibold text-[#111113] flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-[#D97706]" />
            <span>空间所有权移交（Transfer Ownership）</span>
          </div>
          <p className="text-[12px] text-[#71717A]">
            移交后，新所有者将自动接管 SpaceAdmin 最高权限与 1:1 专有通道资产，原外部集成商权限降级为到期自动回收。
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTransferOpen(true)}
          className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12.5px] font-medium hover:bg-[#27272A] cursor-pointer whitespace-nowrap"
        >
          发起所有权移交
        </button>
      </div>

      <ModalDialog
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        title={`移交空间所有权 · ${space.name}`}
        description={`请输入空间编码 ${space.code} 以确认将所有权移交至目标内部负责人`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setTransferOpen(false)}
              className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white text-[12px] cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              disabled={confirmCode.trim().toUpperCase() !== space.code}
              onClick={() => {
                onTransferOwnership(nextOwnerName.trim(), nextOwnerEmail.trim());
                setConfirmCode('');
                setTransferOpen(false);
              }}
              className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12px] font-medium disabled:opacity-40 cursor-pointer"
            >
              确认执行移交
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="tr-owner" className="block text-[12px] text-foreground/80 mb-1">
                接收人姓名
              </label>
              <Input
                id="tr-owner"
                type="text"
                value={nextOwnerName}
                onChange={(e) => setNextOwnerName(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="tr-email" className="block text-[12px] text-foreground/80 mb-1">
                接收人邮箱
              </label>
              <Input
                id="tr-email"
                type="email"
                value={nextOwnerEmail}
                onChange={(e) => setNextOwnerEmail(e.target.value)}
                className="font-num"
              />
            </div>
          </div>
          <div>
            <label htmlFor="tr-confirm" className="block text-[12px] text-foreground/80 mb-1">
              二次确认：请输入空间编码 <span className="font-num font-semibold">{space.code}</span>
            </label>
            <Input
              id="tr-confirm"
              type="text"
              value={confirmCode}
              onChange={(e) => setConfirmCode(e.target.value)}
              placeholder={space.code}
              className="font-num"
            />
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
