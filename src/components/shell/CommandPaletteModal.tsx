import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Boxes,
  Cpu,
  FolderKanban,
  Network,
  PlugZap,
  Search,
  ShieldAlert,
} from '../primitives/Icons';
import type {
  AccessChannel,
  DeviceItem,
  ProjectSpace,
  PublicProductTemplate,
  SharedEndpoint,
} from '../../types/iiot';
import { EntityOrb } from '../primitives/CorePrimitives';

interface CommandResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export function CommandPaletteModal({
  open,
  onClose,
  spaces,
  devices,
  channels,
  endpoints,
  templates,
  onJumpToSpace,
  onJumpToDevice,
  onJumpToChannel,
  onJumpToEndpoint,
  onJumpToTemplate,
  onJumpToApprovals,
}: {
  open: boolean;
  onClose: () => void;
  spaces: ProjectSpace[];
  devices: DeviceItem[];
  channels: AccessChannel[];
  endpoints: SharedEndpoint[];
  templates: PublicProductTemplate[];
  onJumpToSpace: (spaceId: string) => void;
  onJumpToDevice: (spaceId: string, deviceId: string) => void;
  onJumpToChannel: (spaceId: string, channelId: string) => void;
  onJumpToEndpoint: (endpointId: string) => void;
  onJumpToTemplate: (templateId: string) => void;
  onJumpToApprovals: () => void;
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo<CommandResult[]>(() => {
    const q = query.trim().toLowerCase();
    const all: CommandResult[] = [
      ...spaces.map((sp) => ({
        id: `sp-${sp.id}`,
        group: '项目空间',
        title: sp.name,
        subtitle: `${sp.code} · ${sp.cidr} · ${sp.onlineDevices}/${sp.totalDevices} 在线`,
        icon: <EntityOrb preset={sp.orb} size="xs" />,
        onSelect: () => {
          onJumpToSpace(sp.id);
          onClose();
        },
      })),
      ...devices.map((dev) => ({
        id: `dev-${dev.id}`,
        group: '设备工作台',
        title: dev.name,
        subtitle: `${dev.id} · ${dev.channelName}`,
        icon: <Cpu className="w-3.5 h-3.5 text-[#2563EB]" />,
        onSelect: () => {
          onJumpToDevice(dev.spaceId, dev.id);
          onClose();
        },
      })),
      ...channels.map((ch) => ({
        id: `ch-${ch.id}`,
        group: '空间接入通道',
        title: ch.name,
        subtitle: `${ch.endpoint} · ${ch.spaceName}`,
        icon: <PlugZap className="w-3.5 h-3.5 text-[#0D9488]" />,
        onSelect: () => {
          onJumpToChannel(ch.spaceId, ch.id);
          onClose();
        },
      })),
      ...endpoints.map((ep) => ({
        id: `ep-${ep.id}`,
        group: '共享接入端点',
        title: ep.name,
        subtitle: `${ep.endpointUrl} · ${ep.throughputLabel}`,
        icon: <Network className="w-3.5 h-3.5 text-[#4F46E5]" />,
        onSelect: () => {
          onJumpToEndpoint(ep.id);
          onClose();
        },
      })),
      ...templates.slice(0, 6).map((tpl) => ({
        id: `tpl-${tpl.id}`,
        group: '公共产品模板库',
        title: tpl.name,
        subtitle: `${tpl.code} · ${tpl.protocol} · ${tpl.version}`,
        icon: <Boxes className="w-3.5 h-3.5 text-[#9333EA]" />,
        onSelect: () => {
          onJumpToTemplate(tpl.id);
          onClose();
        },
      })),
      {
        id: 'shortcut-approvals',
        group: '运维快捷入口',
        title: 'L2 双人审批待复核队列',
        subtitle: '查看五道安全防线预检并执行二次认证审批',
        icon: <ShieldAlert className="w-3.5 h-3.5 text-[#D97706]" />,
        onSelect: () => {
          onJumpToApprovals();
          onClose();
        },
      },
    ];

    if (!q) return all.slice(0, 12);
    return all.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [
    query,
    spaces,
    devices,
    channels,
    endpoints,
    templates,
    onJumpToSpace,
    onJumpToDevice,
    onJumpToChannel,
    onJumpToEndpoint,
    onJumpToTemplate,
    onJumpToApprovals,
    onClose,
  ]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/30 dark:bg-black/60 backdrop-blur-[2px] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="全局快搜命令面板"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[560px] rounded-[14px] bg-popover border border-border shadow-xs overflow-hidden animate-modal-in">
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-border">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索项目空间、设备名称、物理端点 IP、EMQX 集群或模板…"
            className="flex-1 text-[13px] text-foreground placeholder:text-muted-foreground outline-none bg-transparent"
          />
          <kbd className="text-[11px] font-num text-muted-foreground px-1.5 py-0.5 rounded bg-secondary border border-border">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-[12.5px] text-muted-foreground">
              未找到匹配「{query}」的空间、设备或通道资源
            </div>
          ) : (
            <div className="space-y-0.5">
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onSelect}
                  className="w-full px-3 py-2 rounded-[8px] flex items-center justify-between gap-3 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 h-5 inline-flex items-center justify-center shrink-0">
                      {item.icon}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-foreground truncate">
                        {item.title}
                      </span>
                      <span className="block text-[11.5px] text-muted-foreground font-num truncate">
                        {item.subtitle}
                      </span>
                    </span>
                  </span>
                  <span className="text-[11px] text-muted-foreground shrink-0">{item.group}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-border bg-muted/50 flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <FolderKanban className="w-3.5 h-3.5 text-jewel-indigo" />
            <span>支持跨空间定位设备并直达 Level 3 详情工作台</span>
          </span>
          <span className="font-num">{results.length} 条结果</span>
        </div>
      </div>
    </div>
  );
}
