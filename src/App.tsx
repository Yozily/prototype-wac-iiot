import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Input } from './components/ui/input';
import type {
  AccessChannel,
  AlarmRecord,
  AlarmRule,
  AuditLogEntry,
  ControlCommandDef,
  CrossSpaceShare,
  DeviceItem,
  DualApprovalItem,
  Level1Route,
  Level2Route,
  LinkageRule,
  NavScope,
  NorthboundApp,
  NorthboundSubscription,
  ParserDriver,
  ProjectSpace,
  PublicProductTemplate,
  SharedEndpoint,
  SpaceMember,
  SpaceProduct,
  StorageRetentionPolicy,
  WorkbenchTab,
} from './types/iiot';
import {
  INITIAL_ALARMS,
  INITIAL_ALARM_RULES,
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CHANNELS,
  INITIAL_DEVICES,
  INITIAL_DRIVERS,
  INITIAL_LINKAGE_RULES,
  INITIAL_MEMBERS,
  INITIAL_NORTHBOUND_APPS,
  INITIAL_PUBLIC_TEMPLATES,
  INITIAL_REPLAY_EVENTS,
  INITIAL_RETENTION,
  INITIAL_SHARED_ENDPOINTS,
  INITIAL_SHARES,
  INITIAL_SPACES,
  INITIAL_SPACE_PRODUCTS,
  INITIAL_SUBSCRIPTIONS,
  STACKER_REGISTERS,
} from './data/mockData';
import {
  InspectorHeader,
  KeyValueMetaList,
  MetricBarCard,
  ModalDialog,
} from './components/primitives/CorePrimitives';
import { ThreePaneShell, type BreadcrumbItem } from './components/shell/ThreePaneShell';
import { CommandPaletteModal } from './components/shell/CommandPaletteModal';
import {
  AccountSettingsModal,
  SignOutConfirmModal,
  type AccountSettingsTab,
  type UserAccountProfile,
} from './components/shell/AccountSessionModals';
import { LoginPageView } from './components/shell/LoginPageView';
import {
  AuditLogInspector,
  NewSpaceModal,
  PlatformAuditView,
  PublicTemplateInspector,
  PublicTemplatesView,
  SharedEndpointInspector,
  SharedEndpointsView,
  SpaceInspector,
  SpacesView,
  TemplatePackageModal,
} from './components/views/Level1Views';
import {
  DeviceInspector,
  DeviceManagementView,
  RegisterDeviceModal,
} from './components/views/DeviceManagementView';
import { DeviceWorkbenchView, WorkbenchInspector } from './components/views/DeviceWorkbenchView';
import {
  ChannelInspector,
  ChannelsView,
  DriverInspector,
  DriversView,
  NewChannelModal,
  PointTemplatesView,
  ProductInspector,
  ProductsView,
} from './components/views/ProductAccessViews';
import {
  ActiveAlarmsView,
  AlarmInspector,
  AlarmRulesView,
  HistoryAlarmsView,
} from './components/views/AlarmCenterViews';
import {
  CursorReplayView,
  NorthboundAppInspector,
  NorthboundAppsView,
  SubscriptionInspector,
  SubscriptionsDlqView,
} from './components/views/NorthboundViews';
import {
  DualApprovalInspector,
  DualApprovalsView,
  LinkageBreakerView,
  LinkObservabilityView,
} from './components/views/OpsSecurityViews';
import {
  CrossSpaceSharingView,
  MembersView,
  SpaceInfoTransferView,
  StorageRetentionView,
} from './components/views/SpaceSettingsViews';

function nowTimeStr() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export default function App() {
  // === Operator Account & Session State ===
  const [userProfile, setUserProfile] = useState<UserAccountProfile>({
    name: '刘博阳',
    roleTitle: '华东运维主管',
    systemRole: '平台治理员 · SpaceAdmin',
    email: 'liuboyang@wac.io',
    phone: '+86 138-0192-4410',
    mfaDevice: 'YubiKey 5C NFC · #EC-0412',
    alarmSoundEnabled: true,
    compactDensity: false,
  });
  const [accountModalTab, setAccountModalTab] = useState<AccountSettingsTab | null>(null);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [activeSiteId, setActiveSiteId] = useState<string>('DG');
  const [justSignedOut, setJustSignedOut] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
    return window.sessionStorage.getItem('wac-iiot-oidc-session') === 'active';
  });

  // === Navigation State ===
  const [scope, setScope] = useState<NavScope>('platform');
  const [level1Route, setLevel1Route] = useState<Level1Route>('spaces');
  const [level2Route, setLevel2Route] = useState<Level2Route>('devices');
  const [activeSpaceId, setActiveSpaceId] = useState<string>('SP-EC-MAIN');
  const [workbenchDeviceId, setWorkbenchDeviceId] = useState<string | null>(null);
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>('telemetry');
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [commandOpen, setCommandOpen] = useState<boolean>(false);

  // === View Mode States ===
  const [spaceViewMode, setSpaceViewMode] = useState<'grid' | 'list'>('grid');
  const [templateViewMode, setTemplateViewMode] = useState<'grid' | 'list'>('grid');
  const [deviceViewMode, setDeviceViewMode] = useState<'grid' | 'list'>('grid');

  // === Domain Data States ===
  const [spaces, setSpaces] = useState<ProjectSpace[]>(INITIAL_SPACES);
  const [pinnedSpaces, setPinnedSpaces] = useState<Record<string, boolean>>({ 'SP-EC-MAIN': true });
  const [endpoints] = useState<SharedEndpoint[]>(INITIAL_SHARED_ENDPOINTS);
  const [templates, setTemplates] = useState<PublicProductTemplate[]>(INITIAL_PUBLIC_TEMPLATES);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [devices, setDevices] = useState<DeviceItem[]>(INITIAL_DEVICES);
  const [products, setProducts] = useState<SpaceProduct[]>(INITIAL_SPACE_PRODUCTS);
  const [drivers] = useState<ParserDriver[]>(INITIAL_DRIVERS);
  const [channels, setChannels] = useState<AccessChannel[]>(INITIAL_CHANNELS);
  const [alarms, setAlarms] = useState<AlarmRecord[]>(INITIAL_ALARMS);
  const [alarmRules, setAlarmRules] = useState<AlarmRule[]>(INITIAL_ALARM_RULES);
  const [northboundApps] = useState<NorthboundApp[]>(INITIAL_NORTHBOUND_APPS);
  const [subscriptions, setSubscriptions] = useState<NorthboundSubscription[]>(INITIAL_SUBSCRIPTIONS);
  const [approvals, setApprovals] = useState<DualApprovalItem[]>(INITIAL_APPROVALS);
  const [linkages, setLinkages] = useState<LinkageRule[]>(INITIAL_LINKAGE_RULES);
  const [members, setMembers] = useState<SpaceMember[]>(INITIAL_MEMBERS);
  const [shares, setShares] = useState<CrossSpaceShare[]>(INITIAL_SHARES);
  const [retentionBySpace, setRetentionBySpace] =
    useState<Record<string, StorageRetentionPolicy>>(INITIAL_RETENTION);

  // === Selected Entity IDs for Right Inspector ===
  const [selectedSpaceId, setSelectedSpaceId] = useState<string>('SP-EC-MAIN');
  const [selectedEndpointId, setSelectedEndpointId] = useState<string>('ep-emqx-cluster');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('tpl-s7-stacker');
  const [selectedAuditId, setSelectedAuditId] = useState<string>('aud-101');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('dev-stacker-01-plc');
  const [selectedProductId, setSelectedProductId] = useState<string>('prod-ec-stacker');
  const [selectedDriverId, setSelectedDriverId] = useState<string>('drv-aa55-strip');
  const [selectedChannelId, setSelectedChannelId] = useState<string>('ch-ec-plc-01');
  const [selectedAlarmId, setSelectedAlarmId] = useState<string>('alm-ec-ch-offline');
  const [selectedNbAppId, setSelectedNbAppId] = useState<string>('nb-mes');
  const [selectedSubId, setSelectedSubId] = useState<string>('sub-wh-energy');
  const [selectedApprovalId, setSelectedApprovalId] = useState<string>('apr-20261219-01');

  // === Modals & Feedback ===
  const [newSpaceModalOpen, setNewSpaceModalOpen] = useState(false);
  const [quotaModalSpaceId, setQuotaModalSpaceId] = useState<string | null>(null);
  const [quotaDraft, setQuotaDraft] = useState('120');
  const [templateModalMode, setTemplateModalMode] = useState<'export' | 'import' | null>(null);
  const [registerDeviceOpen, setRegisterDeviceOpen] = useState(false);
  const [newChannelOpen, setNewChannelOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Global ⌘K / Ctrl+K listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // === Derived Space-Scoped Collections ===
  const activeSpace = useMemo(
    () => spaces.find((s) => s.id === activeSpaceId) ?? spaces[0],
    [spaces, activeSpaceId]
  );

  const spaceDevices = useMemo(
    () => devices.filter((d) => d.spaceId === activeSpace.id),
    [devices, activeSpace.id]
  );

  const spaceProducts = useMemo(() => {
    const own = products.filter((p) => p.spaceId === activeSpace.id);
    return own.length > 0 ? own : products.slice(0, 2);
  }, [products, activeSpace.id]);

  const spaceChannels = useMemo(
    () => channels.filter((c) => c.spaceId === activeSpace.id),
    [channels, activeSpace.id]
  );

  const spaceAlarms = useMemo(
    () => alarms.filter((a) => a.spaceId === activeSpace.id),
    [alarms, activeSpace.id]
  );

  const spaceApprovals = useMemo(() => {
    const own = approvals.filter((a) => a.spaceId === activeSpace.id);
    return own.length > 0 ? own : approvals;
  }, [approvals, activeSpace.id]);

  const spaceAuditLogs = useMemo(() => {
    const own = auditLogs.filter((l) => l.spaceId === activeSpace.id);
    return own.length > 0 ? own : auditLogs;
  }, [auditLogs, activeSpace.id]);

  const spaceShares = useMemo(
    () =>
      shares.filter(
        (s) => s.sourceSpaceId === activeSpace.id || s.targetSpaceId === activeSpace.id
      ),
    [shares, activeSpace.id]
  );

  const activeRetention = useMemo(
    () =>
      retentionBySpace[activeSpace.id] ?? {
        spaceId: activeSpace.id,
        hotTelemetryDays: 30,
        coldArchiveDays: 365,
        auditImmutableYears: 5,
        rawFrameSampleRate: 10,
        storageUsedGb: 24.5,
        storageQuotaGb: 100,
      },
    [retentionBySpace, activeSpace.id]
  );

  // Sync selected IDs when switching spaces
  const handleSwitchSpace = (spaceId: string) => {
    setActiveSpaceId(spaceId);
    setWorkbenchDeviceId(null);
    setInspectorOpen(false);
    const firstDev = devices.find((d) => d.spaceId === spaceId);
    if (firstDev) setSelectedDeviceId(firstDev.id);
    const firstCh = channels.find((c) => c.spaceId === spaceId);
    if (firstCh) setSelectedChannelId(firstCh.id);
    const firstAlm = alarms.find((a) => a.spaceId === spaceId);
    if (firstAlm) setSelectedAlarmId(firstAlm.id);
    const sp = spaces.find((s) => s.id === spaceId);
    if (sp) showToast(`已切换至空间：${sp.name}`);
  };

  const handleEnterSpace = (spaceId: string) => {
    handleSwitchSpace(spaceId);
    setScope('space');
    setLevel2Route('devices');
    setInspectorOpen(false);
  };

  const appendAudit = (entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'traceId'>) => {
    const id = `aud-${Date.now()}`;
    const newEntry: AuditLogEntry = {
      ...entry,
      id,
      timestamp: `2026-12-19 ${nowTimeStr()}`,
      traceId: `tr-${activeSpace.id.toLowerCase().slice(3, 7)}-${Math.floor(10000 + Math.random() * 89999)}`,
    };
    setAuditLogs((prev) => [newEntry, ...prev]);
  };

  // === Counts for Sidebar Badges ===
  const counts = {
    spaces: spaces.length,
    sharedEndpoints: endpoints.length,
    publicTemplates: templates.length,
    devices: spaceDevices.length,
    channels: spaceChannels.length,
    activeAlarms: spaceAlarms.filter((a) => a.status !== '已恢复').length,
    pendingApprovals: spaceApprovals.filter((a) => a.status === '待复核').length,
    dlqCount: subscriptions.reduce((acc, s) => acc + s.dlqCount, 0),
    pendingShares: spaceShares.filter((s) => s.status === '待审批').length,
  };

  // === Breadcrumbs & Top Bar Primary CTA ===
  const workbenchDevice = useMemo(
    () => (workbenchDeviceId ? devices.find((d) => d.id === workbenchDeviceId) ?? null : null),
    [workbenchDeviceId, devices]
  );

  const level2LabelMap: Record<Level2Route, { group?: string; label: string }> = {
    devices: { label: '设备管理' },
    products: { group: '产品与接入', label: '产品管理' },
    drivers: { group: '产品与接入', label: '驱动与解析' },
    'point-templates': { group: '产品与接入', label: '工业点位模板' },
    channels: { group: '产品与接入', label: '接入通道' },
    'alarms-active': { group: '告警中心', label: '活动告警' },
    'alarms-history': { group: '告警中心', label: '历史告警' },
    'alarm-rules': { group: '告警中心', label: '告警规则' },
    'northbound-apps': { group: '北向开放', label: '外部应用与租约' },
    'northbound-subs': { group: '北向开放', label: '订阅与死信' },
    'northbound-replay': { group: '北向开放', label: '游标补数调试' },
    'ops-approvals': { group: '运维与安全', label: 'L2 双人审批' },
    'ops-linkage': { group: '运维与安全', label: '联动与熔断' },
    'ops-observability': { group: '运维与安全', label: 'L1~L5 链路观测' },
    'ops-audit': { group: '运维与安全', label: '反控审计' },
    'settings-members': { group: '空间设置', label: '成员与角色' },
    'settings-sharing': { group: '空间设置', label: '跨空间共享' },
    'settings-storage': { group: '空间设置', label: '存储与保留策略' },
    'settings-info': { group: '空间设置', label: '空间信息与移交' },
  };

  const breadcrumbs = useMemo<BreadcrumbItem[]>(() => {
    if (scope === 'platform') {
      const map: Record<Level1Route, string> = {
        spaces: '项目空间',
        'shared-endpoints': '共享接入端点',
        'public-templates': '公共产品模板库',
        'platform-audit': '全平台审计',
      };
      return [{ label: 'WAC-IIoT 平台治理' }, { label: map[level1Route] }];
    }

    const base: BreadcrumbItem[] = [
      {
        label: activeSpace.name,
        onClick: () => {
          setWorkbenchDeviceId(null);
          setLevel2Route('devices');
        },
      },
    ];
    const meta = level2LabelMap[level2Route];
    if (meta.group) {
      base.push({ label: meta.group });
    }
    if (level2Route === 'devices' && workbenchDevice) {
      base.push({
        label: '设备管理',
        onClick: () => setWorkbenchDeviceId(null),
      });
      base.push({ label: workbenchDevice.name });
    } else {
      base.push({ label: meta.label });
    }
    return base;
  }, [scope, level1Route, level2Route, activeSpace.name, workbenchDevice]);

  const primaryAction = useMemo<{ label: string; onClick: () => void }>(() => {
    if (scope === 'platform') {
      if (level1Route === 'spaces') {
        return { label: '+ 新建空间', onClick: () => setNewSpaceModalOpen(true) };
      }
      if (level1Route === 'public-templates') {
        return { label: '导出产品包 (.json)', onClick: () => setTemplateModalMode('export') };
      }
      if (level1Route === 'shared-endpoints') {
        return {
          label: 'ACL 隔离全检',
          onClick: () => showToast('3 个平台共享端点 SpaceId / Topic ACL 隔离策略均已校验通过'),
        };
      }
      return {
        label: '导出审计存证',
        onClick: () => showToast('已导出全平台不可篡改审计存证摘要 (.csv)'),
      };
    }

    if (level2Route === 'devices') {
      if (workbenchDevice) {
        return {
          label: '进入反控调试',
          onClick: () => setWorkbenchTab('control'),
        };
      }
      return { label: '+ 注册设备', onClick: () => setRegisterDeviceOpen(true) };
    }
    if (level2Route === 'channels') {
      return { label: '+ 新建通道', onClick: () => setNewChannelOpen(true) };
    }
    if (level2Route === 'point-templates') {
      return { label: '导出产品包 (.json)', onClick: () => setTemplateModalMode('export') };
    }
    if (level2Route === 'ops-approvals') {
      return {
        label: '刷新待复核队列',
        onClick: () => showToast(`已同步最新 L2 审批队列（待复核 ${counts.pendingApprovals} 项）`),
      };
    }
    return {
      label: '+ 新建通道',
      onClick: () => {
        setLevel2Route('channels');
        setNewChannelOpen(true);
      },
    };
  }, [scope, level1Route, level2Route, workbenchDevice, counts.pendingApprovals]);

  // === Right Inspector Resolver (Guaranteed Consistent Structure on EVERY page) ===
  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId) ?? spaces[0];
  const selectedEndpoint = endpoints.find((e) => e.id === selectedEndpointId) ?? endpoints[0];
  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId) ?? templates[0];
  const selectedAudit = auditLogs.find((a) => a.id === selectedAuditId) ?? auditLogs[0];
  const selectedDevice =
    spaceDevices.find((d) => d.id === selectedDeviceId) ?? spaceDevices[0] ?? devices[0];
  const selectedProduct =
    spaceProducts.find((p) => p.id === selectedProductId) ?? spaceProducts[0];
  const selectedDriver = drivers.find((d) => d.id === selectedDriverId) ?? drivers[0];
  const selectedChannel =
    spaceChannels.find((c) => c.id === selectedChannelId) ?? spaceChannels[0] ?? channels[0];
  const selectedAlarm =
    spaceAlarms.find((a) => a.id === selectedAlarmId) ?? spaceAlarms[0] ?? alarms[0];
  const selectedNbApp =
    northboundApps.find((a) => a.id === selectedNbAppId) ?? northboundApps[0];
  const selectedSub =
    subscriptions.find((s) => s.id === selectedSubId) ?? subscriptions[0];
  const selectedApproval =
    spaceApprovals.find((a) => a.id === selectedApprovalId) ?? spaceApprovals[0];

  const handleApproveL2 = (id: string) => {
    const target = approvals.find((a) => a.id === id);
    if (!target || target.status !== '待复核') return;
    const t = nowTimeStr();
    setApprovals((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, status: '已批准', reviewer: '刘博阳', reviewedAt: t, ttlSeconds: 0 }
          : a
      )
    );
    appendAudit({
      spaceId: activeSpace.id,
      spaceName: activeSpace.name,
      actor: '刘博阳',
      actorRole: '华东运维主管',
      category: '审批决策',
      action: `二次认证并批准 L2 工单 ${target.ticketNo}（${target.commandName}）`,
      targetName: target.deviceName,
      targetId: target.deviceId,
      riskLevel: 'L2',
      result: '成功',
      detail: '五道安全防线预检全部通过，参数已下发至现场专有轮询通道。',
    });
    showToast(`已二次认证并批准工单 ${target.ticketNo}，指令已下发至 ${target.deviceName}`);
  };

  const handleRejectL2 = (id: string) => {
    const target = approvals.find((a) => a.id === id);
    if (!target || target.status !== '待复核') return;
    const t = nowTimeStr();
    setApprovals((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, status: '已驳回', reviewer: '刘博阳', reviewedAt: t, ttlSeconds: 0 }
          : a
      )
    );
    appendAudit({
      spaceId: activeSpace.id,
      spaceName: activeSpace.name,
      actor: '刘博阳',
      actorRole: '华东运维主管',
      category: '审批决策',
      action: `驳回 L2 反控工单 ${target.ticketNo}（${target.commandName}）`,
      targetName: target.deviceName,
      targetId: target.deviceId,
      riskLevel: 'L2',
      result: '已驳回',
      detail: '复核主管已终止本次参数写入请求。',
    });
    showToast(`已驳回 L2 审批单 ${target.ticketNo}`);
  };

  const renderSpaceContextInspector = () => (
    <div className="space-y-5">
      <InspectorHeader
        orb={activeSpace.orb}
        title={activeSpace.name}
        subtitle={`${activeSpace.code} · ${activeSpace.cidr}`}
        status={activeSpace.status}
        statusLabel={activeSpace.statusLabel}
        primaryAction={{
          label: '进入设备管理',
          onClick: () => {
            setWorkbenchDeviceId(null);
            setLevel2Route('devices');
          },
        }}
        secondaryAction={{
          label: '接入通道总览',
          onClick: () => setLevel2Route('channels'),
        }}
      />
      <MetricBarCard
        title="空间 24h 心跳覆盖"
        valueLabel={`${activeSpace.heartbeat24h.toFixed(1)}%`}
        percent={activeSpace.heartbeat24h}
        subLeft={`${activeSpace.onlineDevices}/${activeSpace.totalDevices} 台在线`}
        subRight={`${activeSpace.throughputMsgSec} msg/s`}
      />
      <KeyValueMetaList
        rows={[
          { label: '空间归属', value: activeSpace.category === 'internal' ? '内部生产空间' : '外部租用空间' },
          { label: '工业网段', value: activeSpace.cidr, mono: true },
          { label: '负责人', value: activeSpace.ownerName },
          { label: '待复核 L2', value: `${counts.pendingApprovals} 项`, mono: true },
          { label: '活动告警', value: `${counts.activeAlarms} 条`, mono: true },
        ]}
      />
    </div>
  );

  const inspectorContent = useMemo(() => {
    if (scope === 'platform') {
      if (level1Route === 'spaces') {
        return (
          <SpaceInspector
            space={selectedSpace}
            isPinned={!!pinnedSpaces[selectedSpace.id]}
            onTogglePin={() =>
              setPinnedSpaces((prev) => ({
                ...prev,
                [selectedSpace.id]: !prev[selectedSpace.id],
              }))
            }
            onEnterSpace={() => handleEnterSpace(selectedSpace.id)}
            onEditQuota={() => {
              setQuotaModalSpaceId(selectedSpace.id);
              setQuotaDraft(String(selectedSpace.deviceQuota));
            }}
          />
        );
      }
      if (level1Route === 'shared-endpoints') {
        return (
          <SharedEndpointInspector
            endpoint={selectedEndpoint}
            spaces={spaces}
            onEnterSpace={handleEnterSpace}
            onCopyUrl={(url) => {
              navigator.clipboard?.writeText(url);
              showToast(`已复制共享端点地址：${url}`);
            }}
            onTestAcl={() =>
              showToast(`端点「${selectedEndpoint.name}」SpaceId / Topic ACL 隔离探针校验通过`)
            }
          />
        );
      }
      if (level1Route === 'public-templates') {
        return (
          <PublicTemplateInspector
            template={selectedTemplate}
            onExportJson={() => setTemplateModalMode('export')}
            onSyncToSpace={() => {
              showToast(`已将模板「${selectedTemplate.name}」同步至 ${activeSpace.name}`);
            }}
            onUpdateTags={(nextTags) => {
              setTemplates((prev) =>
                prev.map((tpl) =>
                  tpl.id === selectedTemplate.id ? { ...tpl, tags: nextTags } : tpl
                )
              );
              showToast('模板 KV 标签已更新');
            }}
          />
        );
      }
      return (
        <AuditLogInspector
          entry={selectedAudit}
          onCopyTrace={() => {
            navigator.clipboard?.writeText(selectedAudit.traceId);
            showToast(`已复制存证 TraceID：${selectedAudit.traceId}`);
          }}
          onJumpSpace={() => handleEnterSpace(selectedAudit.spaceId)}
        />
      );
    }

    // Level 2 & Level 3 Inspectors
    if (level2Route === 'devices') {
      if (workbenchDevice) {
        return <WorkbenchInspector device={workbenchDevice} onSwitchTab={setWorkbenchTab} />;
      }
      return (
        <DeviceInspector
          device={selectedDevice}
          onOpenWorkbench={() => {
            setInspectorOpen(false);
            setWorkbenchDeviceId(selectedDevice.id);
            setWorkbenchTab('telemetry');
          }}
          onOpenDiagnostics={() => {
            setInspectorOpen(false);
            setWorkbenchDeviceId(selectedDevice.id);
            setWorkbenchTab('diagnostics');
          }}
        />
      );
    }
    if (level2Route === 'products' && selectedProduct) {
      return (
        <ProductInspector
          product={selectedProduct}
          onJumpPointTemplate={() => {
            setInspectorOpen(false);
            setLevel2Route('point-templates');
          }}
          onJumpDevices={() => {
            setInspectorOpen(false);
            setLevel2Route('devices');
          }}
          onUpdateTags={(nextTags) => {
            setProducts((prev) =>
              prev.map((p) => (p.id === selectedProduct.id ? { ...p, tags: nextTags } : p))
            );
            showToast('产品 KV 标签已更新');
          }}
        />
      );
    }
    if (level2Route === 'drivers' && selectedDriver) {
      return (
        <DriverInspector
          driver={selectedDriver}
          onVerifySandbox={() =>
            showToast(`驱动「${selectedDriver.name}」已通过 ≤50ms / ≤4MB / 零网络 IO 合规巡检`)
          }
        />
      );
    }
    if (level2Route === 'channels' && selectedChannel) {
      return (
        <ChannelInspector
          channel={selectedChannel}
          onReconnect={() => {
            setChannels((prev) =>
              prev.map((c) =>
                c.id === selectedChannel.id
                  ? {
                      ...c,
                      status: 'online',
                      statusLabel: `通道畅通 · ${c.pollIntervalMs}ms`,
                      latencyMs: 14,
                      lastError: undefined,
                    }
                  : c
              )
            );
            showToast(`已向通道「${selectedChannel.name}」发起重连探测并恢复畅通`);
          }}
          onJumpAlarms={() => {
            setInspectorOpen(false);
            setLevel2Route('alarms-active');
          }}
        />
      );
    }
    if ((level2Route === 'alarms-active' || level2Route === 'alarms-history') && selectedAlarm) {
      return (
        <AlarmInspector
          alarm={selectedAlarm}
          onJumpDevice={() => {
            setInspectorOpen(false);
            setLevel2Route('devices');
            setWorkbenchDeviceId(selectedAlarm.deviceId);
            setWorkbenchTab('alarms');
          }}
          onResolve={() => {
            setAlarms((prev) =>
              prev.map((a) =>
                a.id === selectedAlarm.id
                  ? { ...a, status: '已恢复', resolvedAt: `2026-12-19 ${nowTimeStr()}` }
                  : a
              )
            );
            showToast(`告警「${selectedAlarm.title}」已标记恢复`);
          }}
        />
      );
    }
    if (level2Route === 'northbound-apps' && selectedNbApp) {
      return (
        <NorthboundAppInspector
          app={selectedNbApp}
          onRotateSecret={() => showToast(`已为应用 ${selectedNbApp.appId} 生成双轨轮换新密钥`)}
          onJumpReplay={() => {
            setInspectorOpen(false);
            setLevel2Route('northbound-replay');
          }}
        />
      );
    }
    if (level2Route === 'northbound-subs' && selectedSub) {
      return (
        <SubscriptionInspector
          subscription={selectedSub}
          onRetryAll={() => {
            setSubscriptions((prev) =>
              prev.map((s) =>
                s.id === selectedSub.id
                  ? {
                      ...s,
                      dlqCount: 0,
                      status: 'online',
                      statusLabel: '消费正常 · 积压 0',
                      dlqMessages: s.dlqMessages.map((m) => ({ ...m, retried: true })),
                    }
                  : s
              )
            );
            showToast(`已重投订阅「${selectedSub.name}」全部死信消息`);
          }}
        />
      );
    }
    if (level2Route === 'ops-approvals' && selectedApproval) {
      return (
        <DualApprovalInspector
          approval={selectedApproval}
          onApprove={() => handleApproveL2(selectedApproval.id)}
          onReject={() => handleRejectL2(selectedApproval.id)}
        />
      );
    }
    if (level2Route === 'ops-audit' && selectedAudit) {
      return (
        <AuditLogInspector
          entry={selectedAudit}
          onCopyTrace={() => {
            navigator.clipboard?.writeText(selectedAudit.traceId);
            showToast(`已复制反控存证 TraceID：${selectedAudit.traceId}`);
          }}
          onJumpSpace={() => {
            setInspectorOpen(false);
            setLevel2Route('devices');
          }}
        />
      );
    }

    return renderSpaceContextInspector();
  }, [
    scope,
    level1Route,
    level2Route,
    selectedSpace,
    pinnedSpaces,
    selectedEndpoint,
    spaces,
    selectedTemplate,
    activeSpace,
    selectedAudit,
    workbenchDevice,
    selectedDevice,
    selectedProduct,
    selectedDriver,
    selectedChannel,
    selectedAlarm,
    selectedNbApp,
    selectedSub,
    selectedApproval,
    counts.pendingApprovals,
    counts.activeAlarms,
  ]);

  // === Main Canvas Content ===
  const renderMainContent = () => {
    if (scope === 'platform') {
      if (level1Route === 'spaces') {
        return (
          <SpacesView
            spaces={spaces}
            selectedId={inspectorOpen ? selectedSpace.id : ''}
            onSelect={(id) => {
              setSelectedSpaceId(id);
              setInspectorOpen(true);
            }}
            onEnterSpace={handleEnterSpace}
            viewMode={spaceViewMode}
            onViewModeChange={setSpaceViewMode}
          />
        );
      }
      if (level1Route === 'shared-endpoints') {
        return (
          <SharedEndpointsView
            endpoints={endpoints}
            spaces={spaces}
            selectedId={inspectorOpen ? selectedEndpoint.id : ''}
            onSelect={(id) => {
              setSelectedEndpointId(id);
              setInspectorOpen(true);
            }}
          />
        );
      }
      if (level1Route === 'public-templates') {
        return (
          <PublicTemplatesView
            templates={templates}
            selectedId={inspectorOpen ? selectedTemplate.id : ''}
            onSelect={(id) => {
              setSelectedTemplateId(id);
              setInspectorOpen(true);
            }}
            viewMode={templateViewMode}
            onViewModeChange={setTemplateViewMode}
            onOpenImport={() => setTemplateModalMode('import')}
          />
        );
      }
      return (
        <PlatformAuditView
          logs={auditLogs}
          selectedId={inspectorOpen ? selectedAudit.id : ''}
          onSelect={(id) => {
            setSelectedAuditId(id);
            setInspectorOpen(true);
          }}
        />
      );
    }

    // === Level 2 & Level 3 Views ===
    if (level2Route === 'devices') {
      return (
        <AnimatePresence mode="wait" initial={false}>
          {workbenchDevice ? (
            <motion.div
              key={`workbench-${workbenchDevice.id}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0, transitionEnd: { transform: 'none' } }}
              exit={{ opacity: 0, x: 14 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <DeviceWorkbenchView
                device={workbenchDevice}
                activeTab={workbenchTab}
                onTabChange={setWorkbenchTab}
                onBackToList={() => setWorkbenchDeviceId(null)}
                deviceAlarms={alarms.filter((a) => a.deviceId === workbenchDevice.id)}
                onToggleControlMode={(mode) => {
              setDevices((prev) =>
                prev.map((d) =>
                  d.id === workbenchDevice.id
                    ? {
                        ...d,
                        controlMode: mode,
                        statusLabel:
                          d.status === 'online'
                            ? mode === 'remote'
                              ? '在线 · 远程可控'
                              : '在线 · 本地手动'
                            : d.statusLabel,
                      }
                    : d
                )
              );
              showToast(
                mode === 'local'
                  ? `已切换至 Local（本地手动）模式：远程写指令已硬拦截`
                  : `已切换至 Remote（远程可控）模式`
              );
            }}
            onUpdateShadowDesired={(key, nextVal) => {
              setDevices((prev) =>
                prev.map((d) =>
                  d.id === workbenchDevice.id
                    ? {
                        ...d,
                        shadow: d.shadow.map((s) =>
                          s.key === key
                            ? {
                                ...s,
                                desired: nextVal,
                                synced: s.reported === nextVal,
                                updatedAt: nowTimeStr(),
                              }
                            : s
                        ),
                      }
                    : d
                )
              );
              showToast(`已写入影子期望属性 ${key} = ${nextVal}`);
            }}
            onSyncShadowNow={() => {
              setDevices((prev) =>
                prev.map((d) =>
                  d.id === workbenchDevice.id
                    ? {
                        ...d,
                        shadow: d.shadow.map((s) => ({
                          ...s,
                          reported: s.desired,
                          synced: true,
                          updatedAt: nowTimeStr(),
                        })),
                      }
                    : d
                )
              );
              showToast(`已完成设备「${workbenchDevice.name}」影子 Desired/Reported 全量同步`);
            }}
            onExecuteDirectCommand={(cmd: ControlCommandDef, value: number) => {
              appendAudit({
                spaceId: activeSpace.id,
                spaceName: activeSpace.name,
                actor: '刘博阳',
                actorRole: '华东运维主管',
                category: '反控指令',
                action: `直接下发 ${cmd.riskLevel} 指令：${cmd.name} (${value}${cmd.unit})`,
                targetName: workbenchDevice.name,
                targetId: workbenchDevice.id,
                riskLevel: cmd.riskLevel,
                result: '成功',
                detail: `通道 ${workbenchDevice.channelName} 写入成功，回执延迟 ${workbenchDevice.latencyMs}ms。`,
              });
              showToast(`已下发 ${cmd.riskLevel} 指令「${cmd.name}」并记录反控审计`);
            }}
            onSubmitL2Approval={(cmd: ControlCommandDef, value: number, reason: string) => {
              const ticketNo = `L2-20261219-${String(20 + approvals.length).padStart(3, '0')}`;
              const newItem: DualApprovalItem = {
                id: `apr-${Date.now()}`,
                spaceId: activeSpace.id,
                ticketNo,
                deviceId: workbenchDevice.id,
                deviceName: workbenchDevice.name,
                commandName: cmd.name,
                riskLevel: 'L2',
                requester: '刘博阳',
                requesterRole: '华东运维主管',
                requestedAt: nowTimeStr(),
                ttlSeconds: 300,
                status: '待复核',
                reason: reason || '工艺参数调节申请双人复核。',
                beforeParams: {
                  [cmd.paramLabel]: `${cmd.defaultValue} ${cmd.unit}`,
                  现场模式: 'Remote（远程可控）',
                },
                afterParams: {
                  [cmd.paramLabel]: `${value} ${cmd.unit}`,
                  安全边界: `[${cmd.min}, ${cmd.max}] ${cmd.unit}`,
                },
                prechecks: [
                  { layer: '第 1 道防线', label: '空间归属与权限边界', passed: true, detail: `已校验归属空间 ${activeSpace.code}` },
                  { layer: '第 2 道防线', label: '现场 Local/Remote 硬件联锁', passed: true, detail: '当前处于 Remote 远程使能状态' },
                  { layer: '第 3 道防线', label: '指令风险分级与红线拦截', passed: true, detail: 'L2 工艺写指令，未触碰 L3 安全红线' },
                  { layer: '第 4 道防线', label: '物模型参数边界校验', passed: true, detail: `${value} 位于 [${cmd.min}, ${cmd.max}]` },
                  { layer: '第 5 道防线', label: '通道连通性与 TTL 有效期', passed: true, detail: `TTL 300s 计时中，通道 ${workbenchDevice.channelName} 在线` },
                ],
              };
              setApprovals((prev) => [newItem, ...prev]);
              setSelectedApprovalId(newItem.id);
              appendAudit({
                spaceId: activeSpace.id,
                spaceName: activeSpace.name,
                actor: '刘博阳',
                actorRole: '华东运维主管',
                category: '反控指令',
                action: `提交 L2 双人审批工单 ${ticketNo}：${cmd.name} (${value}${cmd.unit})`,
                targetName: workbenchDevice.name,
                targetId: workbenchDevice.id,
                riskLevel: 'L2',
                result: '待复核',
                detail: reason,
              });
              showToast(`已生成 L2 审批单 ${ticketNo}，可在「运维与安全 > L2 双人审批」查看`);
            }}
            onUpdateDeviceTags={(nextTags) => {
              setDevices((prev) =>
                prev.map((d) => (d.id === workbenchDevice.id ? { ...d, tags: nextTags } : d))
              );
              showToast('设备 KV 标签已保存并实时更新索引');
            }}
            onAckAlarm={(alarmId) => {
              setAlarms((prev) =>
                prev.map((a) => (a.id === alarmId ? { ...a, status: '已确认' } : a))
              );
              showToast('已确认该设备告警');
            }}
              />
            </motion.div>
          ) : (
            <motion.div
              key="device-list-view"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0, transitionEnd: { transform: 'none' } }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <DeviceManagementView
                devices={spaceDevices}
                selectedId={inspectorOpen ? (selectedDevice?.id ?? '') : ''}
                onSelect={(id) => {
                  setSelectedDeviceId(id);
                  setInspectorOpen(true);
                }}
                onOpenWorkbench={(id) => {
                  setInspectorOpen(false);
                  setSelectedDeviceId(id);
                  setWorkbenchDeviceId(id);
                  setWorkbenchTab('telemetry');
                }}
                viewMode={deviceViewMode}
                onViewModeChange={setDeviceViewMode}
              />
            </motion.div>
          )}
        </AnimatePresence>
      );
    }

    if (level2Route === 'products') {
      return (
        <ProductsView
          products={spaceProducts}
          selectedId={inspectorOpen ? (selectedProduct?.id ?? '') : ''}
          onSelect={(id) => {
            setSelectedProductId(id);
            setInspectorOpen(true);
          }}
        />
      );
    }
    if (level2Route === 'drivers') {
      return (
        <DriversView
          drivers={drivers}
          selectedId={inspectorOpen ? (selectedDriver?.id ?? '') : ''}
          onSelect={(id) => {
            setSelectedDriverId(id);
            setInspectorOpen(true);
          }}
        />
      );
    }
    if (level2Route === 'point-templates') {
      return (
        <PointTemplatesView
          registers={STACKER_REGISTERS}
          onOpenExport={() => setTemplateModalMode('export')}
          onOpenImport={() => setTemplateModalMode('import')}
        />
      );
    }
    if (level2Route === 'channels') {
      return (
        <ChannelsView
          channels={spaceChannels}
          selectedId={inspectorOpen ? (selectedChannel?.id ?? '') : ''}
          onSelect={(id) => {
            setSelectedChannelId(id);
            setInspectorOpen(true);
          }}
        />
      );
    }
    if (level2Route === 'alarms-active') {
      return (
        <ActiveAlarmsView
          alarms={spaceAlarms}
          selectedId={inspectorOpen ? (selectedAlarm?.id ?? '') : ''}
          onSelect={(id) => {
            setSelectedAlarmId(id);
            setInspectorOpen(true);
          }}
          onAck={(id) => {
            setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, status: '已确认' } : a)));
            showToast('告警状态已更新为「已确认」');
          }}
          onResolve={(id) => {
            setAlarms((prev) =>
              prev.map((a) =>
                a.id === id
                  ? { ...a, status: '已恢复', resolvedAt: `2026-12-19 ${nowTimeStr()}` }
                  : a
              )
            );
            showToast('告警已标记恢复并归档至历史告警');
          }}
        />
      );
    }
    if (level2Route === 'alarms-history') {
      return (
        <HistoryAlarmsView
          alarms={spaceAlarms}
          selectedId={inspectorOpen ? (selectedAlarm?.id ?? '') : ''}
          onSelect={(id) => {
            setSelectedAlarmId(id);
            setInspectorOpen(true);
          }}
        />
      );
    }
    if (level2Route === 'alarm-rules') {
      return (
        <AlarmRulesView
          rules={alarmRules}
          onToggleRule={(id) => {
            setAlarmRules((prev) =>
              prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
            );
            showToast('已更新告警检测规则启用状态');
          }}
        />
      );
    }
    if (level2Route === 'northbound-apps') {
      return (
        <NorthboundAppsView
          apps={northboundApps}
          selectedId={inspectorOpen ? selectedNbApp.id : ''}
          onSelect={(id) => {
            setSelectedNbAppId(id);
            setInspectorOpen(true);
          }}
        />
      );
    }
    if (level2Route === 'northbound-subs') {
      return (
        <SubscriptionsDlqView
          subscriptions={subscriptions}
          selectedId={inspectorOpen ? selectedSub.id : ''}
          onSelect={(id) => {
            setSelectedSubId(id);
            setInspectorOpen(true);
          }}
          onRetryDlqMessage={(subId, msgId) => {
            setSubscriptions((prev) =>
              prev.map((sub) => {
                if (sub.id !== subId) return sub;
                const nextMsgs = sub.dlqMessages.map((m) =>
                  m.msgId === msgId ? { ...m, retried: true } : m
                );
                const left = nextMsgs.filter((m) => !m.retried).length;
                return {
                  ...sub,
                  dlqMessages: nextMsgs,
                  dlqCount: left,
                  status: left === 0 ? 'online' : 'warning',
                  statusLabel: left === 0 ? '消费正常 · 积压 0' : `存在 ${left} 条死信待重投`,
                };
              })
            );
            showToast(`死信消息 ${msgId} 已重新投递成功`);
          }}
          onRetryAllDlq={(subId) => {
            setSubscriptions((prev) =>
              prev.map((sub) =>
                sub.id === subId
                  ? {
                      ...sub,
                      dlqCount: 0,
                      status: 'online',
                      statusLabel: '消费正常 · 积压 0',
                      dlqMessages: sub.dlqMessages.map((m) => ({ ...m, retried: true })),
                    }
                  : sub
              )
            );
            showToast('已批量重投该订阅全部死信消息');
          }}
        />
      );
    }
    if (level2Route === 'northbound-replay') {
      return <CursorReplayView spaceId={activeSpace.id} events={INITIAL_REPLAY_EVENTS} />;
    }
    if (level2Route === 'ops-approvals') {
      return (
        <DualApprovalsView
          approvals={spaceApprovals}
          selectedId={inspectorOpen ? (selectedApproval?.id ?? '') : ''}
          onSelect={(id) => {
            setSelectedApprovalId(id);
            setInspectorOpen(true);
          }}
        />
      );
    }
    if (level2Route === 'ops-linkage') {
      return (
        <LinkageBreakerView
          rules={linkages}
          onToggleEnable={(id) => {
            setLinkages((prev) =>
              prev.map((l) => (l.id === id ? { ...l, enabled: !l.enabled } : l))
            );
            showToast('已切换联动规则启用状态');
          }}
          onResetBreaker={(id) => {
            setLinkages((prev) =>
              prev.map((l) =>
                l.id === id ? { ...l, breakerState: '闭合正常', triggered1h: 0 } : l
              )
            );
            showToast('防震荡熔断器已手动复位为「闭合正常」');
          }}
        />
      );
    }
    if (level2Route === 'ops-observability') {
      return <LinkObservabilityView />;
    }
    if (level2Route === 'ops-audit') {
      return (
        <PlatformAuditView
          logs={spaceAuditLogs}
          selectedId={inspectorOpen ? selectedAudit.id : ''}
          onSelect={(id) => {
            setSelectedAuditId(id);
            setInspectorOpen(true);
          }}
          title="反控审计"
          subtitle={`当前空间（${activeSpace.name}）下全部反控下发、L2 双人审批与通道防冲突不可篡改记录。`}
        />
      );
    }
    if (level2Route === 'settings-members') {
      return (
        <MembersView
          members={members}
          onToggleRole={(id) => {
            setMembers((prev) =>
              prev.map((m) =>
                m.id === id
                  ? { ...m, role: m.role === 'SpaceAdmin' ? 'SpaceViewer' : 'SpaceAdmin' }
                  : m
              )
            );
            showToast('成员空间角色权限已更新');
          }}
          onInviteMember={(name, email, role, dept) => {
            setMembers((prev) => [
              ...prev,
              {
                id: `mem-${Date.now()}`,
                spaceId: activeSpace.id,
                name,
                email,
                role,
                department: dept,
                joinedAt: '2026-12-19',
                mfaEnabled: true,
              },
            ]);
            showToast(`已将 ${name}（${role}）添加至 ${activeSpace.name}`);
          }}
        />
      );
    }
    if (level2Route === 'settings-sharing') {
      return (
        <CrossSpaceSharingView
          shares={spaceShares}
          onApproveShare={(id) => {
            setShares((prev) =>
              prev.map((s) => (s.id === id ? { ...s, status: '已生效' } : s))
            );
            showToast('已批准跨空间只读共享契约，数据投影即刻生效');
          }}
          onRevokeShare={(id) => {
            setShares((prev) =>
              prev.map((s) => (s.id === id ? { ...s, status: '已撤销' } : s))
            );
            showToast('已撤销该跨空间只读共享契约');
          }}
        />
      );
    }
    if (level2Route === 'settings-storage') {
      return (
        <StorageRetentionView
          policy={activeRetention}
          onSavePolicy={(next) => {
            setRetentionBySpace((prev) => ({ ...prev, [activeSpace.id]: next }));
            showToast(`已保存 ${activeSpace.name} 的热冷存储与保留策略`);
          }}
        />
      );
    }

    return (
      <SpaceInfoTransferView
        space={activeSpace}
        onTransferOwnership={(nextOwnerName, nextOwnerEmail) => {
          setSpaces((prev) =>
            prev.map((s) =>
              s.id === activeSpace.id
                ? {
                    ...s,
                    ownerName: nextOwnerName,
                    ownerEmail: nextOwnerEmail,
                    category: 'internal',
                    status: 'online',
                    statusLabel: '已完成所有权移交',
                    transferPending: false,
                  }
                : s
            )
          );
          appendAudit({
            spaceId: activeSpace.id,
            spaceName: activeSpace.name,
            actor: '刘博阳',
            actorRole: '华东运维主管',
            category: '空间治理',
            action: `执行空间所有权移交 → ${nextOwnerName} (${nextOwnerEmail})`,
            targetName: activeSpace.name,
            targetId: activeSpace.code,
            riskLevel: 'L2',
            result: '成功',
            detail: '空间已正式转交内部团队接管，外包租用权限已自动回收。',
          });
          showToast(`已完成「${activeSpace.name}」所有权移交至 ${nextOwnerName}`);
        }}
      />
    );
  };

  if (!isAuthenticated) {
    return (
      <LoginPageView
        initialSiteId={activeSiteId}
        justSignedOut={justSignedOut}
        onAuthenticated={(site) => {
          setActiveSiteId(site.siteId);
          setJustSignedOut(false);
          setIsAuthenticated(true);
          if (typeof window !== 'undefined') {
            window.sessionStorage.setItem('wac-iiot-oidc-session', 'active');
          }
          showToast(`已通过 Flare IAM OIDC 登录站点 ${site.siteId}（${site.siteNameZh}）`);
        }}
      />
    );
  }

  return (
    <>
      <ThreePaneShell
        scope={scope}
        level1Route={level1Route}
        level2Route={level2Route}
        spaces={spaces}
        activeSpace={activeSpace}
        counts={counts}
        breadcrumbs={breadcrumbs}
        primaryAction={primaryAction}
        inspectorOpen={inspectorOpen}
        onCloseInspector={() => setInspectorOpen(false)}
        onSelectLevel1={(route) => {
          setInspectorOpen(false);
          setScope('platform');
          setLevel1Route(route);
        }}
        onEnterSpace={handleEnterSpace}
        onReturnToPlatform={() => {
          setInspectorOpen(false);
          setScope('platform');
          setWorkbenchDeviceId(null);
        }}
        onSwitchSpace={handleSwitchSpace}
        onSelectLevel2={(route) => {
          setInspectorOpen(false);
          setScope('space');
          setLevel2Route(route);
          if (route !== 'devices') setWorkbenchDeviceId(null);
        }}
        onOpenCommandPalette={() => setCommandOpen(true)}
        userProfile={userProfile}
        onOpenAccountSettings={(tab = 'profile') => setAccountModalTab(tab)}
        onRequestSignOut={() => setSignOutConfirmOpen(true)}
        inspectorContent={inspectorContent}
        toastMessage={toastMessage}
      >
        {renderMainContent()}
      </ThreePaneShell>

      {/* Global ⌘K Command Palette */}
      <CommandPaletteModal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        spaces={spaces}
        devices={devices}
        channels={channels}
        endpoints={endpoints}
        templates={templates}
        onJumpToSpace={handleEnterSpace}
        onJumpToDevice={(spaceId, deviceId) => {
          setInspectorOpen(false);
          setActiveSpaceId(spaceId);
          setScope('space');
          setLevel2Route('devices');
          setSelectedDeviceId(deviceId);
          setWorkbenchDeviceId(deviceId);
          setWorkbenchTab('telemetry');
        }}
        onJumpToChannel={(spaceId, channelId) => {
          setActiveSpaceId(spaceId);
          setScope('space');
          setLevel2Route('channels');
          setSelectedChannelId(channelId);
          setInspectorOpen(true);
        }}
        onJumpToEndpoint={(endpointId) => {
          setScope('platform');
          setLevel1Route('shared-endpoints');
          setSelectedEndpointId(endpointId);
          setInspectorOpen(true);
        }}
        onJumpToTemplate={(templateId) => {
          setScope('platform');
          setLevel1Route('public-templates');
          setSelectedTemplateId(templateId);
          setInspectorOpen(true);
        }}
        onJumpToApprovals={() => {
          setInspectorOpen(false);
          setScope('space');
          setLevel2Route('ops-approvals');
        }}
      />

      {/* Level 1: New Space Modal */}
      <NewSpaceModal
        open={newSpaceModalOpen}
        onClose={() => setNewSpaceModalOpen(false)}
        onCreate={(sp) => {
          setSpaces((prev) => [sp, ...prev]);
          setSelectedSpaceId(sp.id);
          appendAudit({
            spaceId: sp.id,
            spaceName: sp.name,
            actor: '刘博阳',
            actorRole: '华东运维主管',
            category: '空间治理',
            action: `新建项目空间（网段 ${sp.cidr}）`,
            targetName: sp.name,
            targetId: sp.code,
            riskLevel: 'L1',
            result: '成功',
            detail: `初始设备配额 ${sp.deviceQuota} 台。`,
          });
          showToast(`已创建项目空间「${sp.name}」(${sp.cidr})`);
        }}
      />

      {/* Level 1: Space Quota Edit Modal */}
      <ModalDialog
        open={Boolean(quotaModalSpaceId)}
        onClose={() => setQuotaModalSpaceId(null)}
        title={`编辑空间配额 · ${selectedSpace.name}`}
        description="调整当前空间的设备实例配额上限，立即生效"
        footer={
          <>
            <button
              type="button"
              onClick={() => setQuotaModalSpaceId(null)}
              className="h-8 px-3 rounded-[8px] border border-[#EAEAEF] bg-white text-[12px] cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => {
                const nextQuota = Math.max(selectedSpace.totalDevices, Number(quotaDraft) || 120);
                setSpaces((prev) =>
                  prev.map((s) =>
                    s.id === quotaModalSpaceId ? { ...s, deviceQuota: nextQuota } : s
                  )
                );
                setQuotaModalSpaceId(null);
                showToast(`已将「${selectedSpace.name}」设备配额更新为 ${nextQuota} 台`);
              }}
              className="h-8 px-3.5 rounded-[8px] bg-[#111113] text-white text-[12px] font-medium cursor-pointer"
            >
              保存配额
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label htmlFor="quota-edit-input" className="block text-[12px] text-foreground/80 mb-1">
              设备接入配额上限（当前已用 {selectedSpace.totalDevices} 台）
            </label>
            <Input
              id="quota-edit-input"
              type="number"
              min={selectedSpace.totalDevices}
              max={2000}
              value={quotaDraft}
              onChange={(e) => setQuotaDraft(e.target.value)}
              className="font-num"
            />
          </div>
        </div>
      </ModalDialog>

      {/* Product Template JSON Export/Import Modal */}
      <TemplatePackageModal
        mode={templateModalMode}
        template={selectedTemplate}
        onClose={() => setTemplateModalMode(null)}
        onImportConfirm={(newTpl) => {
          setTemplates((prev) => [newTpl, ...prev]);
          setSelectedTemplateId(newTpl.id);
          showToast(`已成功导入产品模板包「${newTpl.name}」`);
        }}
        onCopySuccess={showToast}
      />

      {/* Level 2: Register Device Modal */}
      <RegisterDeviceModal
        open={registerDeviceOpen}
        spaceId={activeSpace.id}
        products={spaceProducts}
        channels={spaceChannels}
        onClose={() => setRegisterDeviceOpen(false)}
        onCreate={(dev) => {
          setDevices((prev) => [dev, ...prev]);
          setSelectedDeviceId(dev.id);
          setSpaces((prev) =>
            prev.map((s) =>
              s.id === activeSpace.id
                ? { ...s, totalDevices: s.totalDevices + 1, onlineDevices: s.onlineDevices + 1 }
                : s
            )
          );
          showToast(`已在「${activeSpace.name}」注册新设备：${dev.name}`);
        }}
      />

      {/* Level 2: New Channel Modal (with 10.20.12.15:502 1:1 Conflict Detector) */}
      <NewChannelModal
        open={newChannelOpen}
        currentSpaceId={activeSpace.id}
        currentSpaceName={activeSpace.name}
        allChannels={channels}
        onClose={() => setNewChannelOpen(false)}
        onCreateChannel={(ch) => {
          setChannels((prev) => [ch, ...prev]);
          setSelectedChannelId(ch.id);
          setSpaces((prev) =>
            prev.map((s) =>
              s.id === activeSpace.id ? { ...s, channelCount: s.channelCount + 1 } : s
            )
          );
          showToast(`已新建专有轮询通道「${ch.name}」(${ch.endpoint})`);
        }}
        onRequestCrossSpaceShare={(conflictCh) => {
          const newShare: CrossSpaceShare = {
            id: `shr-${Date.now()}`,
            sourceSpaceId: conflictCh.spaceId,
            sourceSpaceName: conflictCh.spaceName,
            targetSpaceId: activeSpace.id,
            targetSpaceName: activeSpace.name,
            resourceName: `${conflictCh.name}（1:1 冲突转只读共享）`,
            endpoint: conflictCh.endpoint,
            permission: '只读遥测与告警',
            status: '待审批',
            requestedBy: '刘博阳',
            requestedAt: `2026-12-19 ${nowTimeStr()}`,
            reason: `新建通道触发 ${conflictCh.endpoint} 1:1 独占防冲突校验，申请跨空间只读共享投影。`,
          };
          setShares((prev) => [newShare, ...prev]);
          appendAudit({
            spaceId: activeSpace.id,
            spaceName: activeSpace.name,
            actor: '刘博阳',
            actorRole: '华东运维主管',
            category: '权限与共享',
            action: `因 1:1 物理端点冲突发起只读共享申请 (${conflictCh.endpoint})`,
            targetName: conflictCh.name,
            targetId: conflictCh.id,
            riskLevel: 'L1',
            result: '待复核',
            detail: `目标端点归属 ${conflictCh.spaceName}，已自动提交至跨空间共享审批列表。`,
          });
          setLevel2Route('settings-sharing');
          showToast(`已提交 ${conflictCh.endpoint} 跨空间只读共享申请，并跳转至共享审批页`);
        }}
      />
      {/* Operator Account Settings & Sign-Out Confirmation Modals */}
      <AccountSettingsModal
        open={Boolean(accountModalTab)}
        initialTab={accountModalTab ?? 'profile'}
        profile={userProfile}
        onClose={() => setAccountModalTab(null)}
        onSaveProfile={(next) => setUserProfile(next)}
        onNotify={showToast}
      />

      <SignOutConfirmModal
        open={signOutConfirmOpen}
        profile={userProfile}
        onClose={() => setSignOutConfirmOpen(false)}
        onConfirm={() => {
          setSignOutConfirmOpen(false);
          setInspectorOpen(false);
          setJustSignedOut(true);
          setIsAuthenticated(false);
          if (typeof window !== 'undefined') {
            window.sessionStorage.removeItem('wac-iiot-oidc-session');
          }
        }}
      />
    </>
  );
}
