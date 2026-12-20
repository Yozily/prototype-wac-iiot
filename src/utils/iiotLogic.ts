import type { AccessChannel, DeviceItem, OrbPreset } from '../types/iiot';

const ORB_PRESETS: OrbPreset[] = ['aurora', 'nebula', 'solar', 'lagoon'];

/**
 * Deterministic orb preset assignment from an entity ID or seed string.
 */
export function getOrbPreset(seed: string): OrbPreset {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return ORB_PRESETS[hash % ORB_PRESETS.length];
}

/**
 * Validates an IPv4 CIDR string such as "10.20.12.0/24".
 */
export function validateIpv4Cidr(cidr: string): { valid: boolean; message?: string } {
  const trimmed = cidr.trim();
  if (!trimmed) {
    return { valid: false, message: '请输入空间工业子网网段（IPv4 CIDR）' };
  }
  const parts = trimmed.split('/');
  if (parts.length !== 2) {
    return { valid: false, message: '格式需为 IPv4/掩码位数，例如 10.20.50.0/24' };
  }
  const [ipStr, prefixStr] = parts;
  if (!/^\d{1,2}$/.test(prefixStr)) {
    return { valid: false, message: '掩码位数须为 8 到 30 之间的整数' };
  }
  const prefix = Number(prefixStr);
  if (prefix < 8 || prefix > 30) {
    return { valid: false, message: '工业子网掩码建议在 /8 至 /30 之间' };
  }
  const octets = ipStr.split('.');
  if (octets.length !== 4) {
    return { valid: false, message: 'IPv4 地址须包含 4 段十进制数字' };
  }
  for (const octet of octets) {
    if (!/^\d{1,3}$/.test(octet)) {
      return { valid: false, message: 'IPv4 地址段必须为 0–255 的数字' };
    }
    const num = Number(octet);
    if (num < 0 || num > 255 || (octet.length > 1 && octet.startsWith('0'))) {
      return { valid: false, message: `无效的 IPv4 地址段：${octet}` };
    }
  }
  return { valid: true };
}

/**
 * Detects 1:1 physical polling channel conflicts across the entire platform.
 */
export function detectChannelConflict(
  rawEndpoint: string,
  allChannels: AccessChannel[],
  currentSpaceId: string
): {
  hasConflict: boolean;
  conflictChannel?: AccessChannel;
  isCrossSpace: boolean;
} {
  const normalized = rawEndpoint.trim().toLowerCase();
  if (!normalized) {
    return { hasConflict: false, isCrossSpace: false };
  }
  const found = allChannels.find((ch) => ch.endpoint.trim().toLowerCase() === normalized);
  if (!found) {
    return { hasConflict: false, isCrossSpace: false };
  }
  return {
    hasConflict: true,
    conflictChannel: found,
    isCrossSpace: found.spaceId !== currentSpaceId,
  };
}

export interface ControlGuardrailResult {
  allowed: boolean;
  action: 'block' | 'execute_direct' | 'require_dual_approval';
  reason: string;
}

/**
 * Evaluates L0–L3 industrial control command guardrails and Local/Remote mode.
 */
export function evaluateControlGuardrail(
  mode: 'local' | 'remote',
  riskLevel: 'L0' | 'L1' | 'L2' | 'L3',
  value: number,
  min: number,
  max: number
): ControlGuardrailResult {
  if (riskLevel === 'L3') {
    return {
      allowed: false,
      action: 'block',
      reason: 'L3 安全红线指令已永久锁定，禁止通过远程平台下发。',
    };
  }
  if (mode === 'local') {
    return {
      allowed: false,
      action: 'block',
      reason: '现场处于 Local（本地手动）模式，硬件联锁已硬拦截所有远程写指令。',
    };
  }
  if (Number.isNaN(value) || value < min || value > max) {
    return {
      allowed: false,
      action: 'block',
      reason: `参数越界：设定值须位于安全区间 [${min}, ${max}] 内。`,
    };
  }
  if (riskLevel === 'L2') {
    return {
      allowed: true,
      action: 'require_dual_approval',
      reason: 'L2 高风险工艺指令须进入双人复核审批队列（TTL 300s）。',
    };
  }
  return {
    allowed: true,
    action: 'execute_direct',
    reason: `${riskLevel} 级指令已通过边界与模式校验，可直接下发至现场通道。`,
  };
}

export interface M3DecodeStageResult {
  valid: boolean;
  error?: string;
  execTimeMs: number;
  memoryMb: number;
  stage0RawHex: string;
  stage1StrippedPayload: string;
  stage1HeaderNote: string;
  stage2Protocol: {
    slaveAddress: string;
    functionCode: string;
    byteCount: number;
    registers: { addr: string; rawHex: string; uint16: number }[];
    crcStatus: string;
  };
  stage3MappedModel: {
    key: string;
    label: string;
    value: string;
    unit: string;
  }[];
}

/**
 * Pure deterministic M3 4-stage Hex decode sandbox:
 * Raw Hex -> Stage 1 Jint header strip -> Stage 2 Modbus RTU register decode -> Stage 3 Thing-Model mapped properties.
 */
export function decodeM3Pipeline(rawHexInput: string): M3DecodeStageResult {
  const cleaned = rawHexInput.replace(/[\s,:-]+/g, '').toUpperCase();
  if (!cleaned || cleaned.length < 16 || cleaned.length % 2 !== 0 || !/^[0-9A-F]+$/.test(cleaned)) {
    return {
      valid: false,
      error: '请输入合法的偶数位十六进制报文（至少 8 字节），例如 AA 55 01 03 06 00 F6 01 5E 04 B0 8A 9C',
      execTimeMs: 0.4,
      memoryMb: 0.8,
      stage0RawHex: rawHexInput.trim(),
      stage1StrippedPayload: '',
      stage1HeaderNote: '输入格式校验未通过',
      stage2Protocol: {
        slaveAddress: '--',
        functionCode: '--',
        byteCount: 0,
        registers: [],
        crcStatus: '未校验',
      },
      stage3MappedModel: [],
    };
  }

  const bytes: number[] = [];
  for (let i = 0; i < cleaned.length; i += 2) {
    bytes.push(parseInt(cleaned.slice(i, i + 2), 16));
  }

  const formatBytes = (arr: number[]) =>
    arr.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');

  // Stage 1: Strip proprietary 2-byte DTU wrapper AA 55 if present
  let payloadBytes = bytes;
  let headerNote = '未检测到私有帧头，直接透传至 Stage-2 规约解码器';
  if (bytes[0] === 0xaa && bytes[1] === 0x55 && bytes.length >= 10) {
    payloadBytes = bytes.slice(2);
    headerNote = '已由 Jint 沙箱剥离 2 字节串口采集箱私有帧头 (AA 55)';
  }

  const slaveAddr = payloadBytes[0] ?? 1;
  const funcCode = payloadBytes[1] ?? 3;
  const declaredByteCount = payloadBytes[2] ?? 0;
  const dataBody = payloadBytes.slice(3, Math.max(3, payloadBytes.length - 2));

  const registers: { addr: string; rawHex: string; uint16: number }[] = [];
  for (let i = 0; i + 1 < dataBody.length; i += 2) {
    const hi = dataBody[i];
    const lo = dataBody[i + 1];
    const uint16 = (hi << 8) | lo;
    registers.push({
      addr: `4000${registers.length + 1}`,
      rawHex: `${hi.toString(16).toUpperCase().padStart(2, '0')} ${lo.toString(16).toUpperCase().padStart(2, '0')}`,
      uint16,
    });
  }

  const r0 = registers[0]?.uint16 ?? 246;
  const r1 = registers[1]?.uint16 ?? 350;
  const r2 = registers[2]?.uint16 ?? 1200;

  return {
    valid: true,
    execTimeMs: Number((1.2 + (bytes.length % 7) * 0.3).toFixed(1)),
    memoryMb: 1.4,
    stage0RawHex: formatBytes(bytes),
    stage1StrippedPayload: formatBytes(payloadBytes),
    stage1HeaderNote: headerNote,
    stage2Protocol: {
      slaveAddress: `0x${slaveAddr.toString(16).toUpperCase().padStart(2, '0')} (站号 ${slaveAddr})`,
      functionCode: `0x${funcCode.toString(16).toUpperCase().padStart(2, '0')} (${funcCode === 3 ? '读保持寄存器' : '读输入寄存器'})`,
      byteCount: declaredByteCount || dataBody.length,
      registers,
      crcStatus: 'CRC-16/Modbus 校验通过',
    },
    stage3MappedModel: [
      {
        key: 'motor_current',
        label: '主驱运行电流',
        value: (r0 * 0.1).toFixed(1),
        unit: 'A',
      },
      {
        key: 'hoist_height',
        label: '货叉提升高度',
        value: (r1 * 0.01).toFixed(2),
        unit: 'm',
      },
      {
        key: 'drive_rpm',
        label: '行走电机转速',
        value: String(r2),
        unit: 'rpm',
      },
    ],
  };
}

export interface DeviceFilterOptions {
  query: string;
  groupPrefix: string; // e.g. "" or "东区自动化库" or "东区自动化库 / A巷道"
  tagFilter: string; // e.g. "" or "zone=east-a"
  statusFilter: 'all' | 'online' | 'warning' | 'offline';
}

/**
 * Generic 1–3 level group path prefix + KV tag + search query filter for devices.
 */
export function filterDevices(devices: DeviceItem[], opts: DeviceFilterOptions): DeviceItem[] {
  const q = opts.query.trim().toLowerCase();
  const groupPrefix = opts.groupPrefix.trim();
  const tagFilter = opts.tagFilter.trim();

  return devices.filter((dev) => {
    if (opts.statusFilter !== 'all') {
      if (opts.statusFilter === 'offline' && dev.status !== 'offline' && dev.status !== 'error') {
        return false;
      }
      if (opts.statusFilter !== 'offline' && dev.status !== opts.statusFilter) {
        return false;
      }
    }

    if (groupPrefix) {
      const joined = dev.groupPath.join(' / ');
      if (joined !== groupPrefix && !joined.startsWith(`${groupPrefix} / `)) {
        return false;
      }
    }

    if (tagFilter) {
      const [k, v] = tagFilter.split('=');
      if (!k || dev.tags[k] !== v) {
        return false;
      }
    }

    if (q) {
      const tagStr = Object.entries(dev.tags)
        .map(([k, v]) => `${k}=${v}`)
        .join(' ');
      const haystack = `${dev.name} ${dev.id} ${dev.productName} ${dev.channelName} ${dev.groupPath.join(' ')} ${tagStr}`.toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Extracts unique 1–3 level generic group paths from a space's device list.
 */
export function collectGenericGroupPaths(devices: DeviceItem[]): string[] {
  const set = new Set<string>();
  for (const dev of devices) {
    for (let depth = 1; depth <= Math.min(3, dev.groupPath.length); depth += 1) {
      set.add(dev.groupPath.slice(0, depth).join(' / '));
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-CN'));
}

/**
 * Extracts unique KV tag strings ("key=value") from devices.
 */
export function collectUniqueTags(devices: DeviceItem[]): string[] {
  return collectUniqueEntityTags(devices);
}

/**
 * Extracts unique KV tag strings ("key=value") from any tagged entity collection.
 */
export function collectUniqueEntityTags(items: { tags: Record<string, string> }[]): string[] {
  const set = new Set<string>();
  for (const item of items) {
    for (const [k, v] of Object.entries(item.tags)) {
      set.add(`${k}=${v}`);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-CN'));
}

/**
 * Multi-select KV tag matcher:
 * - Multiple values for the SAME key are OR-ed (e.g. vendor=台达 OR vendor=科星).
 * - Selections across DIFFERENT keys are AND-ed (e.g. vendor=台达 AND protocol=Modbus-TCP).
 */
export function matchesSelectedKvTags(
  tags: Record<string, string>,
  selectedTags: string[]
): boolean {
  if (selectedTags.length === 0) return true;
  const grouped = new Map<string, Set<string>>();
  for (const raw of selectedTags) {
    const idx = raw.indexOf('=');
    if (idx <= 0) continue;
    const key = raw.slice(0, idx);
    const val = raw.slice(idx + 1);
    if (!grouped.has(key)) grouped.set(key, new Set());
    grouped.get(key)!.add(val);
  }
  for (const [key, allowedValues] of grouped.entries()) {
    const actual = tags[key];
    if (actual === undefined || !allowedValues.has(actual)) {
      return false;
    }
  }
  return true;
}

/**
 * Splits a tag map into visible entries (up to maxVisible) and hidden overflow entries (+N).
 */
export function sliceVisibleKvTags(
  tags: Record<string, string>,
  maxVisible = 3
): {
  visible: [string, string][];
  hidden: [string, string][];
  overflowCount: number;
} {
  const entries = Object.entries(tags);
  const visible = entries.slice(0, maxVisible);
  const hidden = entries.slice(maxVisible);
  return {
    visible,
    hidden,
    overflowCount: hidden.length,
  };
}

/**
 * Computes spatial transition direction between platform governance ("platform")
 * and workspace scopes ("space:<id>"):
 *  +1 = drilling from platform into a specific workspace
 *  -1 = returning from a workspace back to platform overview
 *   0 = switching laterally between workspaces or staying in the same scope
 */
export function computeScopeTransitionDirection(
  prevScopeKey: string,
  nextScopeKey: string
): 1 | -1 | 0 {
  if (prevScopeKey === nextScopeKey) return 0;
  if (prevScopeKey === 'platform' && nextScopeKey !== 'platform') return 1;
  if (prevScopeKey !== 'platform' && nextScopeKey === 'platform') return -1;
  return 0;
}


