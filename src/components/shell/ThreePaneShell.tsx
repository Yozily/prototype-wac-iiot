import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BellRing,
  Boxes,
  Check,
  ChevronDown,
  ChevronRight,
  Cpu,
  FileCode2,
  FolderKanban,
  GitBranch,
  Globe,
  HardDrive,
  History,
  KeyRound,
  Layers,
  Moon,
  Network,
  PanelRightClose,
  PanelRightOpen,
  PlugZap,
  Radio,
  RefreshCcw,
  Search,
  Settings,
  Share2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  TableProperties,
  Users,
  Webhook,
} from '../primitives/Icons';
import type {
  Level1Route,
  Level2Route,
  NavScope,
  ProjectSpace,
} from '../../types/iiot';
import { EntityOrb } from '../primitives/CorePrimitives';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface AccordionGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  children: {
    route: Level2Route;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }[];
}

export function ThreePaneShell({
  scope,
  level1Route,
  level2Route,
  spaces,
  activeSpace,
  counts,
  breadcrumbs,
  primaryAction,
  inspectorOpen,
  onToggleInspector,
  onSelectLevel1,
  onEnterSpace,
  onReturnToPlatform,
  onSwitchSpace,
  onSelectLevel2,
  onOpenCommandPalette,
  inspectorContent,
  toastMessage,
  children,
}: {
  scope: NavScope;
  level1Route: Level1Route;
  level2Route: Level2Route;
  spaces: ProjectSpace[];
  activeSpace: ProjectSpace;
  counts: {
    spaces: number;
    sharedEndpoints: number;
    publicTemplates: number;
    devices: number;
    channels: number;
    activeAlarms: number;
    pendingApprovals: number;
    dlqCount: number;
    pendingShares: number;
  };
  breadcrumbs: BreadcrumbItem[];
  primaryAction?: { label: string; onClick: () => void };
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  onSelectLevel1: (route: Level1Route) => void;
  onEnterSpace: (spaceId: string) => void;
  onReturnToPlatform: () => void;
  onSwitchSpace: (spaceId: string) => void;
  onSelectLevel2: (route: Level2Route) => void;
  onOpenCommandPalette: () => void;
  inspectorContent: React.ReactNode;
  toastMessage?: string | null;
  children: React.ReactNode;
}) {
  const { theme, toggleTheme, locale, toggleLocale, t } = useAppPreferences();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    'product-access': true,
    alarms: true,
    northbound: false,
    ops: true,
    settings: false,
  });

  const switcherRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (scope !== 'space') return;
    if (['products', 'drivers', 'point-templates', 'channels'].includes(level2Route)) {
      setOpenGroups((prev) => ({ ...prev, 'product-access': true }));
    } else if (['alarms-active', 'alarms-history', 'alarm-rules'].includes(level2Route)) {
      setOpenGroups((prev) => ({ ...prev, alarms: true }));
    } else if (['northbound-apps', 'northbound-subs', 'northbound-replay'].includes(level2Route)) {
      setOpenGroups((prev) => ({ ...prev, northbound: true }));
    } else if (['ops-approvals', 'ops-linkage', 'ops-observability', 'ops-audit'].includes(level2Route)) {
      setOpenGroups((prev) => ({ ...prev, ops: true }));
    } else if (['settings-members', 'settings-sharing', 'settings-storage', 'settings-info'].includes(level2Route)) {
      setOpenGroups((prev) => ({ ...prev, settings: true }));
    }
  }, [scope, level2Route]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const level1Items: {
    route: Level1Route;
    label: string;
    count?: number;
    icon: React.ReactNode;
  }[] = [
    {
      route: 'spaces',
      label: '项目空间',
      count: counts.spaces,
      icon: <FolderKanban className="w-[15px] h-[15px] text-jewel-indigo" strokeWidth={1.85} />,
    },
    {
      route: 'shared-endpoints',
      label: '共享接入端点',
      count: counts.sharedEndpoints,
      icon: <Network className="w-[15px] h-[15px] text-jewel-teal" strokeWidth={1.85} />,
    },
    {
      route: 'public-templates',
      label: '公共产品模板库',
      count: counts.publicTemplates,
      icon: <Boxes className="w-[15px] h-[15px] text-jewel-orchid" strokeWidth={1.85} />,
    },
    {
      route: 'platform-audit',
      label: '全平台审计',
      icon: <ShieldCheck className="w-[15px] h-[15px] text-jewel-cobalt" strokeWidth={1.85} />,
    },
  ];

  const level2Groups: AccordionGroup[] = [
    {
      id: 'product-access',
      label: '产品与接入',
      icon: <Layers className="w-[15px] h-[15px] text-jewel-orchid" strokeWidth={1.85} />,
      children: [
        {
          route: 'products',
          label: '产品管理',
          icon: <Boxes className="w-[14px] h-[14px] text-jewel-orchid" strokeWidth={1.8} />,
        },
        {
          route: 'drivers',
          label: '驱动与解析',
          icon: <FileCode2 className="w-[14px] h-[14px] text-jewel-orchid" strokeWidth={1.8} />,
        },
        {
          route: 'point-templates',
          label: '工业点位模板',
          icon: <TableProperties className="w-[14px] h-[14px] text-jewel-indigo" strokeWidth={1.8} />,
        },
        {
          route: 'channels',
          label: '接入通道',
          count: counts.channels,
          icon: <PlugZap className="w-[14px] h-[14px] text-jewel-teal" strokeWidth={1.8} />,
        },
      ],
    },
    {
      id: 'alarms',
      label: '告警中心',
      icon: <BellRing className="w-[15px] h-[15px] text-jewel-amber" strokeWidth={1.85} />,
      children: [
        {
          route: 'alarms-active',
          label: '活动告警',
          count: counts.activeAlarms,
          icon: <ShieldAlert className="w-[14px] h-[14px] text-jewel-amber" strokeWidth={1.8} />,
        },
        {
          route: 'alarms-history',
          label: '历史告警',
          icon: <History className="w-[14px] h-[14px] text-muted-foreground" strokeWidth={1.8} />,
        },
        {
          route: 'alarm-rules',
          label: '告警规则',
          icon: <SlidersHorizontal className="w-[14px] h-[14px] text-jewel-amber" strokeWidth={1.8} />,
        },
      ],
    },
    {
      id: 'northbound',
      label: '北向开放',
      icon: <Radio className="w-[15px] h-[15px] text-jewel-teal" strokeWidth={1.85} />,
      children: [
        {
          route: 'northbound-apps',
          label: '外部应用与租约',
          icon: <KeyRound className="w-[14px] h-[14px] text-jewel-teal" strokeWidth={1.8} />,
        },
        {
          route: 'northbound-subs',
          label: '订阅与死信',
          count: counts.dlqCount > 0 ? counts.dlqCount : undefined,
          icon: <Webhook className="w-[14px] h-[14px] text-jewel-teal" strokeWidth={1.8} />,
        },
        {
          route: 'northbound-replay',
          label: '游标补数调试',
          icon: <RefreshCcw className="w-[14px] h-[14px] text-jewel-cobalt" strokeWidth={1.8} />,
        },
      ],
    },
    {
      id: 'ops',
      label: '运维与安全',
      icon: <ShieldCheck className="w-[15px] h-[15px] text-jewel-cobalt" strokeWidth={1.85} />,
      children: [
        {
          route: 'ops-approvals',
          label: 'L2 双人审批',
          count: counts.pendingApprovals > 0 ? counts.pendingApprovals : undefined,
          icon: <ShieldAlert className="w-[14px] h-[14px] text-jewel-amber" strokeWidth={1.8} />,
        },
        {
          route: 'ops-linkage',
          label: '联动与熔断',
          icon: <GitBranch className="w-[14px] h-[14px] text-jewel-orchid" strokeWidth={1.8} />,
        },
        {
          route: 'ops-observability',
          label: 'L1~L5 链路观测',
          icon: <Activity className="w-[14px] h-[14px] text-jewel-cobalt" strokeWidth={1.8} />,
        },
        {
          route: 'ops-audit',
          label: '反控审计',
          icon: <ShieldCheck className="w-[14px] h-[14px] text-jewel-emerald" strokeWidth={1.8} />,
        },
      ],
    },
    {
      id: 'settings',
      label: '空间设置',
      icon: <Settings className="w-[15px] h-[15px] text-jewel-indigo" strokeWidth={1.85} />,
      children: [
        {
          route: 'settings-members',
          label: '成员与角色',
          icon: <Users className="w-[14px] h-[14px] text-jewel-indigo" strokeWidth={1.8} />,
        },
        {
          route: 'settings-sharing',
          label: '跨空间共享',
          count: counts.pendingShares > 0 ? counts.pendingShares : undefined,
          icon: <Share2 className="w-[14px] h-[14px] text-jewel-teal" strokeWidth={1.8} />,
        },
        {
          route: 'settings-storage',
          label: '存储与保留策略',
          icon: <HardDrive className="w-[14px] h-[14px] text-jewel-cobalt" strokeWidth={1.8} />,
        },
        {
          route: 'settings-info',
          label: '空间信息与移交',
          icon: <FolderKanban className="w-[14px] h-[14px] text-jewel-amber" strokeWidth={1.8} />,
        },
      ],
    },
  ];

  const viewKey = `${scope}-${scope === 'platform' ? level1Route : `${activeSpace.id}-${level2Route}`}`;

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-background text-foreground">
      {/* === LEFT SIDEBAR (Fixed 232px, semantic sidebar token, 1px hairline) === */}
      <aside className="w-[232px] shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col select-none">
        {/* Top Brand / Space Switcher Zone */}
        <div className="px-3 pt-3 pb-2.5 border-b border-sidebar-border">
          {scope === 'platform' ? (
            <div className="h-[34px] flex items-center justify-between px-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <EntityOrb preset="nebula" size="sm" />
                <span className="text-[14px] font-bold tracking-[-0.02em] text-foreground whitespace-nowrap">
                  WAC-IIoT
                </span>
              </div>
              <span className="text-[11px] font-num text-muted-foreground whitespace-nowrap">
                {t('平台底座', 'Core Platform')}
              </span>
            </div>
          ) : (
            <div className="relative" ref={switcherRef}>
              <button
                type="button"
                aria-label={t('切换项目空间', 'Switch Workspace')}
                aria-expanded={switcherOpen}
                onClick={() => setSwitcherOpen((v) => !v)}
                className={cn(
                  'w-full h-[34px] px-1.5 rounded-[8px] flex items-center justify-between gap-2 text-left transition-colors duration-150 cursor-pointer',
                  switcherOpen ? 'bg-sidebar-accent' : 'hover:bg-sidebar-accent'
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <EntityOrb preset={activeSpace.orb} size="sm" />
                  <span className="text-[13px] font-semibold text-foreground truncate">
                    {t(activeSpace.name)}
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    'w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform duration-200',
                    switcherOpen && 'rotate-180'
                  )}
                />
              </button>

              {switcherOpen && (
                <div
                  role="menu"
                  aria-label={t('空间列表', 'Workspaces')}
                  className="absolute left-0 right-0 top-[38px] z-40 rounded-[10px] bg-popover border border-border shadow-xs py-1.5 animate-popover-in"
                >
                  <div className="px-2.5 pb-1 text-[11px] font-medium text-muted-foreground">
                    {t('切换项目空间', 'Switch Workspace')}
                  </div>
                  <div className="space-y-0.5 px-1">
                    {spaces.map((sp) => {
                      const isCurrent = sp.id === activeSpace.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onSwitchSpace(sp.id);
                            setSwitcherOpen(false);
                          }}
                          className={cn(
                            'w-full px-2 py-1.5 rounded-[6px] flex items-center justify-between gap-2 text-left text-[12px] transition-colors duration-150 cursor-pointer',
                            isCurrent
                              ? 'bg-accent/80 font-medium text-foreground'
                              : 'text-sidebar-foreground hover:bg-accent/50'
                          )}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <EntityOrb preset={sp.orb} size="xs" />
                            <span className="truncate">{t(sp.name)}</span>
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {isCurrent ? (
                              <Check className="w-3.5 h-3.5 text-jewel-cobalt shrink-0" />
                            ) : (
                              <span className="text-[11px] font-num text-muted-foreground whitespace-nowrap">
                                {sp.onlineDevices}/{sp.totalDevices}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="my-1.5 border-t border-border" />

                  <div className="px-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSwitcherOpen(false);
                        onReturnToPlatform();
                      }}
                      className="w-full px-2 py-1.5 rounded-[6px] flex items-center gap-2 text-left text-[12px] text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors duration-150 group cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground group-hover:-translate-x-0.5 transition-all duration-150 shrink-0" />
                      <span className="truncate font-medium">
                        {t('返回平台总览', 'Platform Overview')}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Global ⌘K Command Palette Trigger */}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label={t('打开全局快搜', 'Open Quick Search')}
            className="mt-2.5 w-full h-8 px-2.5 rounded-[8px] bg-card border border-border hover:border-border-hover flex items-center justify-between text-[12px] text-muted-foreground transition-all duration-150 active:scale-[0.99] cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span className="truncate">{t('全局快搜设备、通道…', 'Quick search…')}</span>
            </span>
            <kbd className="font-num text-[11px] text-muted-foreground px-1 py-0.5 rounded bg-secondary border border-border shrink-0">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Scrollable Navigation Region */}
        <nav aria-label={t('主导航', 'Primary navigation')} className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {scope === 'platform' ? (
            <>
              <div className="space-y-0.5">
                {level1Items.map((item) => {
                  const active = level1Route === item.route;
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => onSelectLevel1(item.route)}
                      className={cn(
                        'w-full h-[34px] px-2.5 rounded-[8px] flex items-center justify-between gap-2 text-[13px] transition-all duration-150 cursor-pointer',
                        active
                          ? 'bg-sidebar-accent text-foreground font-medium'
                          : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-foreground'
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {item.icon}
                        <span className="truncate">{t(item.label)}</span>
                      </span>
                      {item.count !== undefined && (
                        <span className="w-[18px] h-[18px] inline-flex items-center justify-center shrink-0 text-[12px] leading-none text-muted-foreground font-num">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 pb-1.5 px-2.5 flex items-center justify-between border-t border-sidebar-border mt-4">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {t('我的空间', 'My Spaces')}
                </span>
                <span className="w-[18px] h-[18px] inline-flex items-center justify-center shrink-0 text-[11px] leading-none font-num text-muted-foreground">
                  {spaces.length}
                </span>
              </div>

              <div className="space-y-1">
                {spaces.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => onEnterSpace(sp.id)}
                    className="w-full px-2.5 py-2 rounded-[8px] flex items-center gap-2.5 text-left hover:bg-sidebar-accent/70 transition-all duration-150 group cursor-pointer"
                  >
                    <EntityOrb
                      preset={sp.orb}
                      size="sm"
                      className="group-hover:scale-105"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-medium text-foreground truncate">
                        {t(sp.name)}
                      </div>
                      <div className="text-[11px] text-muted-foreground font-num truncate">
                        {sp.onlineDevices}/{sp.totalDevices} · {sp.channelCount}{' '}
                        {t('通道', 'ch')}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-1">
              {/* Module 1: Direct entry 设备管理 */}
              <button
                type="button"
                onClick={() => onSelectLevel2('devices')}
                className={cn(
                  'w-full h-[34px] px-2.5 rounded-[8px] flex items-center justify-between gap-2 text-[13px] transition-all duration-150 cursor-pointer',
                  level2Route === 'devices'
                    ? 'bg-sidebar-accent text-foreground font-medium'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-foreground'
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Cpu className="w-[15px] h-[15px] text-jewel-cobalt" strokeWidth={1.85} />
                  <span className="truncate">{t('设备管理', 'Devices')}</span>
                </span>
                <span className="w-[18px] h-[18px] inline-flex items-center justify-center shrink-0 text-[12px] leading-none text-muted-foreground font-num">
                  {counts.devices}
                </span>
              </button>

              {/* Modules 2–6: Smooth CSS Grid Collapsible Accordions */}
              {level2Groups.map((group) => {
                const isOpen = !!openGroups[group.id];
                const hasActiveChild = group.children.some((c) => c.route === level2Route);

                return (
                  <div key={group.id} className="pt-0.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleGroup(group.id)}
                      className={cn(
                        'w-full h-[34px] px-2.5 rounded-[8px] flex items-center justify-between gap-2 text-[13px] transition-colors duration-150 cursor-pointer',
                        hasActiveChild && !isOpen
                          ? 'bg-sidebar-accent/70 text-foreground font-medium'
                          : 'text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-foreground'
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {group.icon}
                        <span className="truncate font-medium">{t(group.label)}</span>
                      </span>
                      <span className="w-[18px] h-[18px] inline-flex items-center justify-center shrink-0">
                        <ChevronRight
                          className={cn(
                            'w-3 h-3 text-muted-foreground transition-transform duration-200 ease-out',
                            isOpen && 'rotate-90'
                          )}
                        />
                      </span>
                    </button>

                    <div className="accordion-content" data-open={isOpen ? 'true' : 'false'}>
                      <div className="accordion-inner">
                        <div className="mt-0.5 pl-3 space-y-0.5 pb-0.5">
                          {group.children.map((child) => {
                            const active = level2Route === child.route;
                            return (
                              <button
                                key={child.route}
                                type="button"
                                onClick={() => onSelectLevel2(child.route)}
                                className={cn(
                                  'w-full h-[34px] px-2.5 rounded-[8px] flex items-center justify-between gap-2 text-[12.5px] transition-all duration-150 cursor-pointer',
                                  active
                                    ? 'bg-sidebar-accent text-foreground font-medium'
                                    : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground'
                                )}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  {child.icon}
                                  <span className="truncate">{t(child.label)}</span>
                                </span>
                                {child.count !== undefined && (
                                  <span className="w-[18px] h-[18px] inline-flex items-center justify-center shrink-0 text-[12px] leading-none text-muted-foreground font-num">
                                    {child.count}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </nav>

        {/* Fixed Bottom User Profile (Locked across EVERY page) */}
        <div className="p-2.5 border-t border-sidebar-border relative" ref={profileRef}>
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-[8px] hover:bg-sidebar-accent/60 transition-colors duration-150">
            <div className="flex items-center gap-2.5 min-w-0">
              <EntityOrb preset="aurora" size="sm" />
              <div className="min-w-0">
                <div className="text-[12px] font-medium text-foreground truncate">
                  {t('刘博阳 · 华东运维主管', 'Boyang Liu · East Ops')}
                </div>
                <div className="text-[11px] text-muted-foreground font-num truncate">
                  liuboyang@wac.io
                </div>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('账号与安全设置', 'Account & Security')}
              onClick={() => setProfileMenuOpen((v) => !v)}
              className="shrink-0"
            >
              <Settings className="w-[15px] h-[15px]" />
            </Button>
          </div>

          {profileMenuOpen && (
            <div className="absolute bottom-[58px] left-2.5 right-2.5 z-40 rounded-[10px] bg-popover border border-border shadow-xs p-3 space-y-2 animate-popover-in">
              <div className="text-[12px] font-semibold text-foreground">
                {t('当前登录会话', 'Active Session')}
              </div>
              <div className="text-[11px] text-muted-foreground space-y-1">
                <div>{t('角色：平台治理员 / SpaceAdmin')}</div>
                <div>{t('二次认证：硬件 MFA 令牌已绑定')}</div>
                <div>{t('审计追踪：全操作不可篡改签名')}</div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setProfileMenuOpen(false);
                  if (scope === 'space') {
                    onSelectLevel2('settings-members');
                  } else {
                    onSelectLevel1('platform-audit');
                  }
                }}
                className="w-full"
              >
                {scope === 'space' ? t('前往空间成员与权限') : t('查看全平台审计记录')}
              </Button>
            </div>
          )}
        </div>
      </aside>

      {/* === CENTER COLUMN (Topbar 52px + Main Canvas + Collapsible Right Inspector 304px) === */}
      <div className="flex-1 min-w-0 flex flex-col bg-background">
        {/* Top Bar (Fixed 52px, semantic background, 1px hairline) */}
        <header className="h-[52px] shrink-0 bg-background border-b border-border px-6 flex items-center justify-between gap-4">
          {/* Left: Breadcrumb */}
          <nav aria-label={t('面包屑导航', 'Breadcrumb')} className="flex items-center gap-1.5 min-w-0 text-[13px]">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 && (
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
                  )}
                  {crumb.onClick && !isLast ? (
                    <button
                      type="button"
                      onClick={crumb.onClick}
                      className="text-muted-foreground hover:text-foreground transition-colors truncate whitespace-nowrap cursor-pointer"
                    >
                      {t(crumb.label)}
                    </button>
                  ) : (
                    <span
                      className={cn(
                        'truncate whitespace-nowrap',
                        isLast ? 'font-semibold text-foreground' : 'text-muted-foreground'
                      )}
                    >
                      {t(crumb.label)}
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          {/* Right: [i18n Toggle] + [Day/Night Toggle] + [Primary CTA] + [Inspector Toggle] */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="icon-ghost"
              size="sm"
              aria-label={locale === 'zh-CN' ? 'Switch to English' : '切换为简体中文'}
              title={locale === 'zh-CN' ? 'Switch to English' : '切换为简体中文'}
              onClick={toggleLocale}
              className="h-8 px-2.5 gap-1.5 font-num text-[11.5px]"
            >
              <Globe className="w-[14px] h-[14px] text-jewel-indigo" />
              <span>{locale === 'zh-CN' ? '中' : 'EN'}</span>
            </Button>

            <Button
              type="button"
              variant="icon-ghost"
              size="icon"
              aria-label={
                theme === 'dark'
                  ? t('切换日间模式', 'Switch to Light Mode')
                  : t('切换夜间模式', 'Switch to Dark Mode')
              }
              title={
                theme === 'dark'
                  ? t('切换日间模式', 'Switch to Light Mode')
                  : t('切换夜间模式', 'Switch to Dark Mode')
              }
              onClick={toggleTheme}
              className="group"
            >
              {theme === 'dark' ? (
                <Sun className="w-[15px] h-[15px] text-jewel-amber transition-transform duration-300 group-hover:rotate-45" />
              ) : (
                <Moon className="w-[15px] h-[15px] text-jewel-indigo transition-transform duration-300 group-hover:-rotate-12" />
              )}
            </Button>

            {primaryAction && (
              <Button type="button" variant="default" onClick={primaryAction.onClick}>
                {t(primaryAction.label)}
              </Button>
            )}

            <Button
              type="button"
              variant="icon-ghost"
              size="icon"
              aria-label={inspectorOpen ? t('收起右侧检视器') : t('展开右侧检视器')}
              title={inspectorOpen ? t('收起右侧检视器') : t('展开右侧检视器')}
              onClick={onToggleInspector}
              className={cn(inspectorOpen && 'bg-secondary text-foreground')}
            >
              {inspectorOpen ? (
                <PanelRightClose className="w-[15px] h-[15px]" />
              ) : (
                <PanelRightOpen className="w-[15px] h-[15px]" />
              )}
            </Button>
          </div>
        </header>

        {/* Body: Main Canvas + Smooth Collapsible Right Inspector */}
        <div className="flex-1 min-h-0 flex relative overflow-hidden">
          <main className="flex-1 min-w-0 overflow-y-auto bg-background px-7 py-6">
            <div key={viewKey} className="animate-view-enter">
              {children}
            </div>
          </main>

          <aside
            aria-label={t('右侧实体检视器', 'Entity Inspector')}
            aria-hidden={!inspectorOpen}
            className={cn(
              'shrink-0 bg-background border-l border-border overflow-y-auto overflow-x-hidden transition-[width,opacity] duration-250 ease-out',
              inspectorOpen ? 'w-[304px] opacity-100' : 'w-0 opacity-0 border-l-0 pointer-events-none'
            )}
          >
            <div className="w-[304px] px-5 py-6">{inspectorContent}</div>
          </aside>

          {/* Subtle non-intrusive animated toast feedback */}
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-5 left-1/2 z-50 px-3.5 py-2 rounded-[9px] bg-primary text-primary-foreground text-[12px] font-medium shadow-xs flex items-center gap-2 animate-toast-up"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-jewel-emerald" />
              <span>{t(toastMessage)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
