import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getOrbPreset,
  validateIpv4Cidr,
  detectChannelConflict,
  evaluateControlGuardrail,
  decodeM3Pipeline,
  filterDevices,
  collectGenericGroupPaths,
} from './iiotLogic';
import type { AccessChannel, DeviceItem } from '../types/iiot';

test('getOrbPreset deterministically returns one of 4 orb presets', () => {
  const first = getOrbPreset('SP-EC-MAIN');
  const second = getOrbPreset('SP-EC-MAIN');
  assert.equal(first, second);
  assert.ok(['aurora', 'nebula', 'solar', 'lagoon'].includes(first));
});

test('validateIpv4Cidr accepts valid industrial CIDRs and rejects malformed inputs', () => {
  assert.equal(validateIpv4Cidr('10.20.12.0/24').valid, true);
  assert.equal(validateIpv4Cidr('172.16.8.0/22').valid, true);
  assert.equal(validateIpv4Cidr('').valid, false);
  assert.equal(validateIpv4Cidr('10.20.12.0').valid, false);
  assert.equal(validateIpv4Cidr('999.20.12.0/24').valid, false);
  assert.equal(validateIpv4Cidr('10.20.12.0/32').valid, false);
});

test('detectChannelConflict catches 10.20.12.15:502 1:1 physical endpoint conflict', () => {
  const channels: AccessChannel[] = [
    {
      id: 'ch-ec-plc-01',
      spaceId: 'SP-EC-MAIN',
      spaceName: '华东仓 · 主空间',
      name: '东区PLC主干通道',
      protocol: 'Modbus-TCP',
      endpoint: '10.20.12.15:502',
      orb: 'aurora',
      status: 'online',
      statusLabel: '通道畅通',
      exclusivity: '1:1 空间独占',
      pollIntervalMs: 500,
      deviceCount: 14,
      suppressedChildCount: 0,
      heartbeat24h: 99.8,
      latencyMs: 11,
    },
  ];

  const conflict = detectChannelConflict('10.20.12.15:502', channels, 'SP-DG-P2');
  assert.equal(conflict.hasConflict, true);
  assert.equal(conflict.isCrossSpace, true);
  assert.equal(conflict.conflictChannel?.name, '东区PLC主干通道');

  const free = detectChannelConflict('10.30.8.44:502', channels, 'SP-DG-P2');
  assert.equal(free.hasConflict, false);
});

test('evaluateControlGuardrail enforces Local block, L3 lock, bounds check, and L2 dual approval', () => {
  assert.equal(evaluateControlGuardrail('local', 'L1', 50, 0, 100).action, 'block');
  assert.equal(evaluateControlGuardrail('remote', 'L3', 1, 0, 1).action, 'block');
  assert.equal(evaluateControlGuardrail('remote', 'L1', 150, 0, 100).action, 'block');
  assert.equal(evaluateControlGuardrail('remote', 'L2', 65, 20, 100).action, 'require_dual_approval');
  assert.equal(evaluateControlGuardrail('remote', 'L1', 45, 0, 100).action, 'execute_direct');
});

test('decodeM3Pipeline strips AA 55 header and decodes Modbus RTU registers into scaled values', () => {
  const res = decodeM3Pipeline('AA 55 01 03 06 00 F6 01 5E 04 B0 8A 9C');
  assert.equal(res.valid, true);
  assert.ok(res.stage1StrippedPayload.startsWith('01 03 06'));
  assert.equal(res.stage2Protocol.registers.length, 3);
  assert.equal(res.stage3MappedModel[0].value, '24.6');
  assert.equal(res.stage3MappedModel[1].value, '3.50');
  assert.equal(res.stage3MappedModel[2].value, '1200');

  const bad = decodeM3Pipeline('ZZZ');
  assert.equal(bad.valid, false);
});

test('filterDevices supports generic 1-3 level group path prefix and KV tags', () => {
  const sampleDevices = [
    {
      id: 'dev-stacker-01-plc',
      name: '1号堆垛机主控PLC',
      productId: 'prod-1',
      productName: '西门子 S7 堆垛机控制器',
      spaceId: 'SP-EC-MAIN',
      role: '网关汇聚器',
      orb: 'aurora',
      status: 'online',
      statusLabel: '在线',
      channelId: 'ch-1',
      channelName: '东区PLC主干通道',
      groupPath: ['东区自动化库', 'A巷道', '1号机位'],
      tags: { zone: 'east-a', criticality: 'tier-1' },
      controlMode: 'remote',
      ipOrAddr: '10.20.12.15',
      latencyMs: 11,
      heartbeat24h: 99.9,
      lastSeen: '刚刚',
      firmwareVersion: 'v4.2.1',
      metrics: [],
      telemetry15m: [],
      telemetry1h: [],
      telemetry24h: [],
      telemetryPrimaryLabel: '电流',
      telemetryPrimaryUnit: 'A',
      telemetrySecondaryLabel: '转速',
      telemetrySecondaryUnit: 'rpm',
      shadow: [],
      commands: [],
      sampleRawHex: 'AA 55 01 03 06 00 F6 01 5E 04 B0 8A 9C',
    },
  ] as DeviceItem[];

  const paths = collectGenericGroupPaths(sampleDevices);
  assert.deepEqual(paths, ['东区自动化库', '东区自动化库 / A巷道', '东区自动化库 / A巷道 / 1号机位']);

  assert.equal(
    filterDevices(sampleDevices, {
      query: '',
      groupPrefix: '东区自动化库 / A巷道',
      tagFilter: 'zone=east-a',
      statusFilter: 'online',
    }).length,
    1
  );

  assert.equal(
    filterDevices(sampleDevices, {
      query: '',
      groupPrefix: '冷链库区',
      tagFilter: '',
      statusFilter: 'all',
    }).length,
    0
  );
});

import {
  getSignalBars,
  getRiskVisualLevel,
  generateDeterministicSparkline,
  translateText,
} from './visualMetrics';

test('getSignalBars maps latency and status to 0-4 visual bars', () => {
  assert.equal(getSignalBars(11, 'online').bars, 4);
  assert.equal(getSignalBars(38, 'online').bars, 3);
  assert.equal(getSignalBars(85, 'warning').bars, 2);
  assert.equal(getSignalBars(0, 'offline').bars, 0);
});

test('getRiskVisualLevel returns stepped segments and lock state for L0-L3', () => {
  assert.equal(getRiskVisualLevel('L0').segments, 1);
  assert.equal(getRiskVisualLevel('L2').segments, 3);
  assert.equal(getRiskVisualLevel('L3').segments, 4);
  assert.equal(getRiskVisualLevel('L3').locked, true);
  assert.equal(getRiskVisualLevel('L1').locked, false);
});

test('generateDeterministicSparkline is stable for identical seeds', () => {
  const a = generateDeterministicSparkline('SP-EC-MAIN', 10, 70);
  const b = generateDeterministicSparkline('SP-EC-MAIN', 10, 70);
  assert.deepEqual(a, b);
  assert.equal(a.length, 10);
});

test('translateText switches zh-CN and en-US labels cleanly', () => {
  assert.equal(translateText('项目空间', 'zh-CN'), '项目空间');
  assert.equal(translateText('项目空间', 'en-US'), 'Project Spaces');
  assert.equal(translateText('华东仓 · 主空间', 'en-US'), 'East Hub · Primary');
});

import {
  collectUniqueEntityTags,
  matchesSelectedKvTags,
  sliceVisibleKvTags,
  computeScopeTransitionDirection,
} from './iiotLogic';

test('collectUniqueEntityTags gathers deduplicated key=value pairs from products and templates', () => {
  const tags = collectUniqueEntityTags([
    { tags: { category: 'PLC', vendor: '台达' } },
    { tags: { category: 'PLC', vendor: '科星' } },
  ]);
  assert.equal(tags.length, 3);
  assert.ok(tags.includes('category=PLC'));
  assert.ok(tags.includes('vendor=台达'));
  assert.ok(tags.includes('vendor=科星'));
});

test('matchesSelectedKvTags applies OR within same key and AND across different keys', () => {
  const deltaPlc = { category: 'PLC', vendor: '台达', protocol: 'Modbus-TCP' };
  const kexingSensor = { category: '水质传感器', vendor: '科星', protocol: 'Modbus-RTU' };

  assert.equal(matchesSelectedKvTags(deltaPlc, []), true);
  assert.equal(matchesSelectedKvTags(deltaPlc, ['vendor=台达']), true);
  assert.equal(matchesSelectedKvTags(deltaPlc, ['vendor=台达', 'protocol=Modbus-TCP']), true);
  assert.equal(matchesSelectedKvTags(deltaPlc, ['vendor=台达', 'protocol=Modbus-RTU']), false);
  // Same-key multi-select OR:
  assert.equal(matchesSelectedKvTags(deltaPlc, ['vendor=台达', 'vendor=科星']), true);
  assert.equal(matchesSelectedKvTags(kexingSensor, ['vendor=台达', 'vendor=科星']), true);
  // Cross-key AND + same-key OR combined:
  assert.equal(
    matchesSelectedKvTags(kexingSensor, ['vendor=台达', 'vendor=科星', 'protocol=Modbus-TCP']),
    false
  );
});

test('sliceVisibleKvTags caps visible tags at 3 and folds remainder into overflowCount', () => {
  const three = sliceVisibleKvTags({ a: '1', b: '2', c: '3' }, 3);
  assert.equal(three.visible.length, 3);
  assert.equal(three.overflowCount, 0);

  const five = sliceVisibleKvTags({ a: '1', b: '2', c: '3', d: '4', e: '5' }, 3);
  assert.equal(five.visible.length, 3);
  assert.equal(five.overflowCount, 2);
  assert.deepEqual(five.hidden, [
    ['d', '4'],
    ['e', '5'],
  ]);
});

test('computeScopeTransitionDirection returns +1 drill-in, -1 drill-out, and 0 lateral/same', () => {
  assert.equal(computeScopeTransitionDirection('platform', 'space:sp-ec-main'), 1);
  assert.equal(computeScopeTransitionDirection('space:sp-ec-main', 'platform'), -1);
  assert.equal(computeScopeTransitionDirection('space:sp-ec-main', 'space:sp-dg-p2'), 0);
  assert.equal(computeScopeTransitionDirection('platform', 'platform'), 0);
});

import {
  parseThemeMode,
  resolveThemeMode,
  getNextThemeMode,
} from './visualMetrics';

test('parseThemeMode defaults to system and preserves valid light/dark/system values', () => {
  assert.equal(parseThemeMode(null), 'system');
  assert.equal(parseThemeMode(undefined), 'system');
  assert.equal(parseThemeMode('invalid'), 'system');
  assert.equal(parseThemeMode('system'), 'system');
  assert.equal(parseThemeMode('light'), 'light');
  assert.equal(parseThemeMode('dark'), 'dark');
});

test('resolveThemeMode follows system preference only when mode is system', () => {
  assert.equal(resolveThemeMode('system', true), 'dark');
  assert.equal(resolveThemeMode('system', false), 'light');
  assert.equal(resolveThemeMode('light', true), 'light');
  assert.equal(resolveThemeMode('dark', false), 'dark');
});

test('getNextThemeMode cycles system -> light -> dark -> system', () => {
  assert.equal(getNextThemeMode('system'), 'light');
  assert.equal(getNextThemeMode('light'), 'dark');
  assert.equal(getNextThemeMode('dark'), 'system');
});


