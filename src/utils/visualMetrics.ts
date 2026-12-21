import type { EntityStatus } from '../types/iiot';

export type Locale = 'zh-CN' | 'en-US';
export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';
export type RiskLevel = 'L0' | 'L1' | 'L2' | 'L3';

export function parseThemeMode(raw: string | null | undefined): ThemeMode {
  if (raw === 'light' || raw === 'dark' || raw === 'system') {
    return raw;
  }
  return 'system';
}

export function resolveThemeMode(mode: ThemeMode, systemPrefersDark: boolean): ResolvedTheme {
  if (mode === 'system') {
    return systemPrefersDark ? 'dark' : 'light';
  }
  return mode;
}

export function getNextThemeMode(current: ThemeMode): ThemeMode {
  if (current === 'system') return 'light';
  if (current === 'light') return 'dark';
  return 'system';
}

export interface SignalBarInfo {
  bars: 0 | 1 | 2 | 3 | 4;
  tone: 'emerald' | 'cobalt' | 'amber' | 'muted';
  labelZh: string;
  labelEn: string;
}

export function getSignalBars(latencyMs: number, status: EntityStatus): SignalBarInfo {
  if (status === 'offline' || status === 'error' || latencyMs <= 0) {
    return { bars: 0, tone: 'muted', labelZh: '无链路', labelEn: 'No Link' };
  }
  if (latencyMs <= 20) {
    return { bars: 4, tone: 'emerald', labelZh: '极佳', labelEn: 'Optimal' };
  }
  if (latencyMs <= 50) {
    return { bars: 3, tone: 'cobalt', labelZh: '稳定', labelEn: 'Stable' };
  }
  if (latencyMs <= 120) {
    return { bars: 2, tone: 'amber', labelZh: '波动', labelEn: 'Jitter' };
  }
  return { bars: 1, tone: 'amber', labelZh: '高延迟', labelEn: 'High Latency' };
}

export interface RiskVisualMeta {
  level: RiskLevel;
  segments: 1 | 2 | 3 | 4;
  tone: 'emerald' | 'cobalt' | 'amber' | 'red';
  locked: boolean;
  shortZh: string;
  shortEn: string;
}

export function getRiskVisualLevel(level: RiskLevel): RiskVisualMeta {
  switch (level) {
    case 'L0':
      return { level, segments: 1, tone: 'emerald', locked: false, shortZh: '只读', shortEn: 'Read' };
    case 'L1':
      return { level, segments: 2, tone: 'cobalt', locked: false, shortZh: '直发', shortEn: 'Direct' };
    case 'L2':
      return { level, segments: 3, tone: 'amber', locked: false, shortZh: '双人审批', shortEn: 'Dual Sign' };
    case 'L3':
    default:
      return { level: 'L3', segments: 4, tone: 'red', locked: true, shortZh: '安全锁止', shortEn: 'Locked' };
  }
}

export function generateDeterministicSparkline(
  seed: string,
  count = 12,
  baseline = 62
): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const result: number[] = [];
  let val = baseline;
  for (let i = 0; i < count; i += 1) {
    hash = Math.imul(hash ^ (i + 17), 2246822519);
    const delta = ((Math.abs(hash) % 21) - 10) * 1.4;
    val = Math.max(18, Math.min(96, val + delta));
    result.push(Math.round(val));
  }
  return result;
}

export const I18N_DICTIONARY: Record<string, string> = {
  // Brand & Shell
  '平台底座': 'Core Platform',
  'WAC-IIoT 平台治理': 'WAC-IIoT Platform',
  '返回平台总览': 'Platform Overview',
  '全局快搜设备、通道…': 'Quick search devices, channels…',
  '我的空间': 'My Spaces',
  '切换当前项目空间': 'Switch Workspace',
  '切换项目空间': 'Switch Workspace',
  '刘博阳 · 华东运维主管': 'Boyang Liu · East Ops Lead',
  '当前登录会话': 'Active Session',
  '角色：平台治理员 / SpaceAdmin': 'Role: Platform Admin / SpaceAdmin',
  '二次认证：硬件 MFA 令牌已绑定': 'MFA: Hardware Key Bound',
  '审计追踪：全操作不可篡改签名': 'Audit: Immutable Signature Enabled',
  '前往空间成员与权限': 'Manage Space Members',
  '查看全平台审计记录': 'Open Platform Audit',
  '收起右侧检视器': 'Hide Inspector',
  '展开右侧检视器': 'Show Inspector',
  '网格': 'Grid',
  '列表': 'List',
  '关闭弹窗': 'Close dialog',
  '外观主题': 'Appearance',
  '跟随系统': 'System',
  '日间模式': 'Light',
  '夜间模式': 'Dark',
  '日间': 'Light',
  '夜间': 'Dark',
  '系统': 'System',
  '切换外观主题': 'Switch Appearance',
  '个人资料与安全': 'Profile & Security',
  '工作台偏好设置': 'Workspace Preferences',
  '快捷键与全局快搜': 'Shortcuts & Search',
  '界面语言': 'Language',
  '退出登录': 'Sign Out',
  '平台总览': 'Platform Overview',
  '平台': 'Root',
  '打开用户菜单': 'Open user menu',
  '个人资料': 'Profile',
  '安全与凭证': 'Security & Keys',
  '工作台偏好': 'Preferences',
  '确认退出登录': 'Sign Out',
  '重新登录工作台': 'Sign In Again',

  // Level 1 Navigation
  '项目空间': 'Project Spaces',
  '共享接入端点': 'Shared Endpoints',
  '公共产品模板库': 'Product Templates',
  '全平台审计': 'Platform Audit',
  '+ 新建空间': '+ New Space',
  '导入模板包': 'Import Pack',
  '导出审计 CSV': 'Export CSV',
  '新建共享接入规则': 'New ACL Rule',

  // Level 2 Navigation
  '设备管理': 'Devices',
  '产品与接入': 'Products & Access',
  '产品管理': 'Products',
  '驱动与解析': 'Drivers & Parsers',
  '工业点位模板': 'Point Templates',
  '接入通道': 'Access Channels',
  '告警中心': 'Alarm Center',
  '活动告警': 'Active Alarms',
  '历史告警': 'Alarm History',
  '告警规则': 'Alarm Rules',
  '北向开放': 'Northbound API',
  '外部应用与租约': 'Apps & Leases',
  '订阅与死信': 'Subscriptions & DLQ',
  '游标补数调试': 'Cursor Replay',
  '运维与安全': 'Ops & Safety',
  'L2 双人审批': 'L2 Dual Approval',
  '联动与熔断': 'Linkage & Breakers',
  'L1~L5 链路观测': 'L1–L5 Observability',
  '反控审计': 'Control Audit',
  '空间设置': 'Space Settings',
  '成员与角色': 'Members & Roles',
  '跨空间共享': 'Cross-Space Share',
  '存储与保留策略': 'Storage Retention',
  '空间信息与移交': 'Space & Transfer',

  // Level 2 & 3 CTAs
  '进入空间 →': 'Enter Space →',
  '编辑配额': 'Edit Quota',
  '+ 注册设备': '+ Register Device',
  '打开设备工作台 →': 'Open Workbench →',
  '进入反控调试': 'Control Console',
  '+ 新建通道': '+ New Channel',
  '返回设备列表': 'Back to Devices',
  '全部空间': 'All',
  '内部生产空间': 'Internal Production',
  '外部租用空间': 'External Sandbox',
  '全部设备': 'All Devices',
  '独立设备': 'Standalone',
  '网关汇聚器': 'Gateway Hub',
  '子设备': 'Sub-Device',
  '跨空间共享只读': 'Shared RO',

  // Workbench Tabs
  '实时遥测与时序': 'Telemetry',
  '设备影子': 'Device Shadow',
  '反控调试': 'Control',
  '告警记录': 'Alarms',
  '链路诊断': 'Diagnostics',
  '基础信息与标签': 'Info & Tags',

  // Common Statuses & Labels
  '在线 · 远程可控': 'Online · Remote',
  '在线 · 本地锁定': 'Online · Local',
  '通道故障 · 离线': 'Channel Offline',
  '在线 · 只读共享': 'Online · Shared RO',
  '运行中 · 1 通道告警': '1 Channel Alert',
  '运行健康': 'Healthy',
  '全部在线': 'All Online',
  '外包租用 · 待移交': 'Sandbox · Pending',
  '在线': 'Online',
  '离线': 'Offline',
  '告警': 'Alert',
  '健康': 'Healthy',
  '通道断开': 'Disconnected',
  '24h 设备心跳覆盖率': '24h Heartbeat Coverage',
  '空间设备配额使用': 'Device Quota Usage',
  '24h 采集在线率': '24h Uptime',
  '空间归属': 'Ownership',
  '工业网段': 'CIDR Subnet',
  '部署机房': 'Datacenter',
  '空间负责人': 'Space Owner',
  '创建时间': 'Created',
  '架构说明': 'Notes',
  '控制模式': 'Control Mode',
  '设备角色': 'Device Role',
  '专有通道': 'Channel',
  '物理端点': 'Endpoint',
  '固件版本': 'Firmware',
  '通用分组': 'Group Path',

  // Spaces & Representative Entities
  '华东仓 · 主空间': 'East Hub · Primary',
  '东莞二期 · 产线专网': 'Dongguan P2 · Line Net',
  '公辅能源 · 计量空间': 'Utilities · Metering',
  '外部集成商 · 调试沙箱': 'Integrator · Sandbox',
  '1号堆垛机主控PLC': 'Stacker #1 Main PLC',
  'A巷道串口采集箱': 'Aisle-A Serial Box',
  '冷库3区温控采集器': 'Cold Zone-3 Controller',
  '东区配电柜多功能表': 'East Panel Power Meter',
  '10kV总进线计量表（共享）': '10kV Main Meter (Shared)',
  'SMT 1号高速贴片机网关': 'SMT Line-1 Gateway',
  'AOI 视觉复检机台': 'AOI Vision Inspector',
  '10kV 总进线智能计量表': '10kV Main Smart Meter',
  '2号离心空压机主控': 'Centrifugal Compressor #2',
  '外包AGV联调测试样机': 'Vendor AGV Prototype',
};

export function translateText(zh: string, locale: Locale): string {
  if (locale === 'zh-CN') return zh;
  return I18N_DICTIONARY[zh] ?? zh;
}
