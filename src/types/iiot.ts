export type OrbPreset = 'aurora' | 'nebula' | 'solar' | 'lagoon';

export type NavScope = 'platform' | 'space';

export type Level1Route = 'spaces' | 'shared-endpoints' | 'public-templates' | 'platform-audit';

export type Level2Route =
  | 'devices'
  | 'products'
  | 'drivers'
  | 'point-templates'
  | 'channels'
  | 'alarms-active'
  | 'alarms-history'
  | 'alarm-rules'
  | 'northbound-apps'
  | 'northbound-subs'
  | 'northbound-replay'
  | 'ops-approvals'
  | 'ops-linkage'
  | 'ops-observability'
  | 'ops-audit'
  | 'settings-members'
  | 'settings-sharing'
  | 'settings-storage'
  | 'settings-info';

export type WorkbenchTab =
  | 'telemetry'
  | 'shadow'
  | 'control'
  | 'alarms'
  | 'diagnostics'
  | 'info';

export type EntityStatus = 'online' | 'warning' | 'offline' | 'error';

export type SpaceCategory = 'internal' | 'external';

export interface ProjectSpace {
  id: string;
  code: string;
  name: string;
  category: SpaceCategory;
  orb: OrbPreset;
  status: EntityStatus;
  statusLabel: string;
  cidr: string;
  onlineDevices: number;
  totalDevices: number;
  deviceQuota: number;
  channelCount: number;
  channelQuota: number;
  heartbeat24h: number;
  throughputMsgSec: number;
  ownerName: string;
  ownerEmail: string;
  regionLabel: string;
  createdAt: string;
  description: string;
  transferPending?: boolean;
}

export interface SharedEndpoint {
  id: string;
  name: string;
  protocol: 'MQTTS' | 'HTTPS/Webhook' | 'TCP 透传';
  endpointUrl: string;
  orb: OrbPreset;
  status: EntityStatus;
  statusLabel: string;
  mountedSpaceIds: string[];
  throughputLabel: string;
  throughputPercent: number;
  isolationRule: string;
  tlsMode: string;
  maxConnections: number;
  activeConnections: number;
  p99LatencyMs: number;
}

export interface PointRegisterDef {
  id: string;
  registerName: string;
  address: string;
  functionCode: string;
  dataType: 'INT16' | 'UINT16' | 'FLOAT32' | 'BOOL' | 'UINT32';
  scale: number;
  unit: string;
  pollGroup: '高频 500ms' | '标准 2s' | '低频 10s';
  rw: 'R' | 'RW';
  propertyKey: string;
}

export interface PublicProductTemplate {
  id: string;
  code: string;
  name: string;
  category: '物流自动化' | '冷链温控' | '电力计量' | '工业PLC' | '环境传感';
  protocol: 'Modbus-TCP' | 'Modbus-RTU' | 'OPC UA' | 'MQTT-JSON';
  orb: OrbPreset;
  version: string;
  propertyCount: number;
  commandCount: number;
  usageSpaces: number;
  maintainer: string;
  updatedAt: string;
  description: string;
  tags: Record<string, string>;
  registers: PointRegisterDef[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  spaceId: string;
  spaceName: string;
  actor: string;
  actorRole: string;
  category: '反控指令' | '通道变更' | '权限与共享' | '审批决策' | '空间治理';
  action: string;
  targetName: string;
  targetId: string;
  riskLevel: 'L0' | 'L1' | 'L2' | 'L3';
  result: '成功' | '已拦截' | '待复核' | '已驳回';
  traceId: string;
  detail: string;
}

export type DeviceRole = '独立设备' | '网关汇聚器' | '子设备' | '跨空间共享只读';

export interface TelemetryPoint {
  time: string;
  primary: number;
  secondary: number;
  tertiary: number;
}

export interface DeviceMetricSnapshot {
  key: string;
  label: string;
  value: string;
  unit: string;
  delta: string;
  updatedAt: string;
}

export interface ShadowProperty {
  key: string;
  label: string;
  desired: string;
  reported: string;
  unit: string;
  synced: boolean;
  updatedAt: string;
}

export interface ControlCommandDef {
  id: string;
  key: string;
  name: string;
  riskLevel: 'L0' | 'L1' | 'L2' | 'L3';
  description: string;
  paramLabel: string;
  unit: string;
  min: number;
  max: number;
  defaultValue: number;
  requiresDualApproval: boolean;
}

export interface DeviceItem {
  id: string;
  name: string;
  productId: string;
  productName: string;
  spaceId: string;
  role: DeviceRole;
  orb: OrbPreset;
  status: EntityStatus;
  statusLabel: string;
  channelId: string;
  channelName: string;
  gatewayName?: string;
  groupPath: string[]; // Generic 1–3 level group path (zero hardcoded industry hierarchy)
  tags: Record<string, string>;
  controlMode: 'local' | 'remote';
  ipOrAddr: string;
  latencyMs: number;
  heartbeat24h: number;
  lastSeen: string;
  firmwareVersion: string;
  readonlySourceSpace?: string;
  metrics: DeviceMetricSnapshot[];
  telemetry15m: TelemetryPoint[];
  telemetry1h: TelemetryPoint[];
  telemetry24h: TelemetryPoint[];
  telemetryPrimaryLabel: string;
  telemetryPrimaryUnit: string;
  telemetrySecondaryLabel: string;
  telemetrySecondaryUnit: string;
  shadow: ShadowProperty[];
  commands: ControlCommandDef[];
  sampleRawHex: string;
}

export interface SpaceProduct {
  id: string;
  spaceId: string;
  code: string;
  name: string;
  protocol: 'Modbus-TCP' | 'Modbus-RTU' | 'OPC UA' | 'MQTT-JSON';
  nodeType: '直连设备' | '网关汇聚器' | '网关子设备';
  orb: OrbPreset;
  deviceCount: number;
  propertyCount: number;
  eventCount: number;
  commandCount: number;
  driverName: string;
  updatedAt: string;
  status: EntityStatus;
  tags: Record<string, string>;
}

export interface ParserDriver {
  id: string;
  spaceId: string;
  name: string;
  code: string;
  stage: 'Stage-1 帧头剥离' | 'Stage-2 规约解码';
  runtime: 'Jint JS 沙箱';
  maxExecMs: number;
  lastExecMs: number;
  maxMemoryMb: number;
  lastMemoryMb: number;
  networkIoAllowed: boolean;
  boundProducts: number;
  status: EntityStatus;
  script: string;
  sampleInputHex: string;
}

export interface AccessChannel {
  id: string;
  spaceId: string;
  spaceName: string;
  name: string;
  protocol: 'Modbus-TCP' | 'Modbus-RTU/串口服务器' | 'OPC UA';
  endpoint: string;
  orb: OrbPreset;
  status: EntityStatus;
  statusLabel: string;
  exclusivity: '1:1 空间独占';
  pollIntervalMs: number;
  deviceCount: number;
  suppressedChildCount: number;
  heartbeat24h: number;
  latencyMs: number;
  lastError?: string;
}

export interface SuppressedDevice {
  id: string;
  name: string;
  slaveAddr: string;
  lastHeartbeat: string;
}

export interface AlarmRecord {
  id: string;
  spaceId: string;
  deviceId: string;
  deviceName: string;
  channelId?: string;
  channelName?: string;
  code: string;
  title: string;
  severity: '严重' | '警告' | '提示';
  status: '活动中' | '已确认' | '已恢复';
  occurredAt: string;
  resolvedAt?: string;
  rootCauseType: 'ChannelOffline' | 'ThresholdExceeded' | 'HeartbeatTimeout' | 'CommandRejected';
  summary: string;
  suppressedChildren?: SuppressedDevice[];
}

export interface AlarmRule {
  id: string;
  spaceId: string;
  name: string;
  targetProduct: string;
  expression: string;
  severity: '严重' | '警告' | '提示';
  convergeStrategy: string;
  enabled: boolean;
  hitCount24h: number;
}

export interface NorthboundApp {
  id: string;
  spaceId: string;
  appId: string;
  name: string;
  orb: OrbPreset;
  status: EntityStatus;
  statusLabel: string;
  scopes: string[];
  leaseExpiresAt: string;
  rateLimitRpm: number;
  qpsCurrent: number;
  usagePercent: number;
  ownerTeam: string;
}

export interface NorthboundSubscription {
  id: string;
  spaceId: string;
  name: string;
  appId: string;
  transport: 'RabbitMQ' | 'Webhook (HMAC-SHA256)';
  target: string;
  eventTypes: string[];
  status: EntityStatus;
  statusLabel: string;
  delivered24h: number;
  dlqCount: number;
  avgLatencyMs: number;
  dlqMessages: {
    msgId: string;
    eventType: string;
    deviceName: string;
    failedAt: string;
    reason: string;
    payloadPreview: string;
    retried?: boolean;
  }[];
}

export interface ReplayEventItem {
  cursor: string;
  timestamp: string;
  deviceId: string;
  deviceName: string;
  eventType: 'telemetry.reported' | 'alarm.raised' | 'shadow.updated' | 'command.acked';
  payload: string;
}

export interface SafetyPrecheckItem {
  layer: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface DualApprovalItem {
  id: string;
  spaceId: string;
  ticketNo: string;
  deviceId: string;
  deviceName: string;
  commandName: string;
  riskLevel: 'L2';
  requester: string;
  requesterRole: string;
  requestedAt: string;
  ttlSeconds: number;
  status: '待复核' | '已批准' | '已驳回';
  reason: string;
  beforeParams: Record<string, string>;
  afterParams: Record<string, string>;
  prechecks: SafetyPrecheckItem[];
  reviewer?: string;
  reviewedAt?: string;
}

export interface LinkageRule {
  id: string;
  spaceId: string;
  name: string;
  trigger: string;
  action: string;
  breakerState: '闭合正常' | '半开探测' | '已熔断';
  triggered1h: number;
  breakerThreshold: string;
  enabled: boolean;
}

export interface SpaceMember {
  id: string;
  spaceId: string;
  name: string;
  email: string;
  role: 'SpaceAdmin' | 'SpaceViewer';
  department: string;
  joinedAt: string;
  mfaEnabled: boolean;
}

export interface CrossSpaceShare {
  id: string;
  sourceSpaceId: string;
  sourceSpaceName: string;
  targetSpaceId: string;
  targetSpaceName: string;
  resourceName: string;
  endpoint: string;
  permission: '只读遥测与告警';
  status: '已生效' | '待审批' | '已撤销';
  requestedBy: string;
  requestedAt: string;
  reason: string;
}

export interface StorageRetentionPolicy {
  spaceId: string;
  hotTelemetryDays: number;
  coldArchiveDays: number;
  auditImmutableYears: number;
  rawFrameSampleRate: number;
  storageUsedGb: number;
  storageQuotaGb: number;
}
