import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  BellRing,
  Boxes,
  Check,
  ChevronDown,
  ChevronExpandY,
  ChevronRight,
  Cpu,
  FileCode2,
  FolderKanban,
  GitBranch,
  Globe,
  HardDrive,
  History,
  KeyRound,
  Keyboard,
  Layers,
  Logout,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  PlugZap,
  Profile,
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
  ThemeAuto,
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
import { Sheet } from '../ui/sheet';
import { cn } from '../../lib/utils';
import { computeScopeTransitionDirection } from '../../utils/iiotLogic';
import type { ThemeMode } from '../../utils/visualMetrics';
import type { AccountSettingsTab, UserAccountProfile } from './AccountSessionModals';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface AccordionGroup {
  id: string;
  label: string;
  renderIcon: (active: boolean) => React.ReactNode;
  children: {
    route: Level2Route;
    label: string;
    renderIcon: (active: boolean) => React.ReactNode;
    count?: number;
  }[];
}

const EASE_QUINT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 460, damping: 34, mass: 0.85 };
const SPRING_SOFT = { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.9 };

const navContainerVariants = {
  initial: (dir: 1 | -1 | 0) => ({
    opacity: 0,
    x: dir > 0 ? 22 : dir < 0 ? -22 : 0,
    y: dir === 0 ? 10 : 0,
  }),
  animate: {
    opacity: 1,
    x: 0,
    y: 0,
    transition: {
      duration: 0.28,
      ease: EASE_QUINT,
      staggerChildren: 0.032,
      delayChildren: 0.03,
    },
  },
  exit: (dir: 1 | -1 | 0) => ({
    opacity: 0,
    x: dir > 0 ? -18 : dir < 0 ? 18 : 0,
    y: dir === 0 ? -8 : 0,
    transition: {
      duration: 0.16,
      ease: EASE_QUINT,
    },
  }),
};

const navItemVariants = {
  initial: (dir: 1 | -1 | 0) => ({
    opacity: 0,
    x: dir > 0 ? 14 : dir < 0 ? -14 : 0,
    y: dir === 0 ? 6 : 0,
  }),
  animate: {
    opacity: 1,
    x: 0,
    y: 0,
    transition: {
      duration: 0.24,
      ease: EASE_QUINT,
    },
  },
};

const canvasVariants = {
  initial: ({ dir, isScopeSwitch }: { dir: 1 | -1 | 0; isScopeSwitch: boolean }) => {
    if (!isScopeSwitch) {
      return { opacity: 0, y: 10, x: 0, scale: 1 };
    }
    if (dir > 0) {
      return { opacity: 0, x: 34, y: 0, scale: 0.98 };
    }
    if (dir < 0) {
      return { opacity: 0, x: -34, y: 0, scale: 1.015 };
    }
    return { opacity: 0, y: 18, x: 0, scale: 0.986 };
  },
  animate: ({ isScopeSwitch }: { dir: 1 | -1 | 0; isScopeSwitch: boolean }) => ({
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: {
      duration: isScopeSwitch ? 0.3 : 0.2,
      ease: EASE_QUINT,
    },
  }),
  exit: ({ dir, isScopeSwitch }: { dir: 1 | -1 | 0; isScopeSwitch: boolean }) => {
    if (!isScopeSwitch) {
      return { opacity: 0, y: -6, transition: { duration: 0.14, ease: EASE_QUINT } };
    }
    if (dir > 0) {
      return {
        opacity: 0,
        x: -24,
        scale: 1.012,
        transition: { duration: 0.18, ease: EASE_QUINT },
      };
    }
    if (dir < 0) {
      return {
        opacity: 0,
        x: 24,
        scale: 0.984,
        transition: { duration: 0.18, ease: EASE_QUINT },
      };
    }
    return {
      opacity: 0,
      y: -14,
      scale: 0.99,
      transition: { duration: 0.16, ease: EASE_QUINT },
    };
  },
};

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
  onCloseInspector,
  onSelectLevel1,
  onEnterSpace,
  onReturnToPlatform,
  onSwitchSpace,
  onSelectLevel2,
  onOpenCommandPalette,
  userProfile,
  onOpenAccountSettings,
  onRequestSignOut,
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
  onCloseInspector: () => void;
  onSelectLevel1: (route: Level1Route) => void;
  onEnterSpace: (spaceId: string) => void;
  onReturnToPlatform: () => void;
  onSwitchSpace: (spaceId: string) => void;
  onSelectLevel2: (route: Level2Route) => void;
  onOpenCommandPalette: () => void;
  userProfile: UserAccountProfile;
  onOpenAccountSettings: (tab?: AccountSettingsTab) => void;
  onRequestSignOut: () => void;
  inspectorContent: React.ReactNode;
  toastMessage?: string | null;
  children: React.ReactNode;
}) {
  const { theme, resolvedTheme, setTheme, locale, toggleLocale, t } = useAppPreferences();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);

  const switcherRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  const scopeKey = scope === 'platform' ? 'platform' : `space:${activeSpace.id}`;
  const viewKey = `${scopeKey}:${scope === 'platform' ? level1Route : level2Route}`;

  // Synchronously derive transition direction & scope-switch flag so AnimatePresence
  // receives exact directional custom props on the very first frame of transition.
  const [navMotion, setNavMotion] = useState<{
    scopeKey: string;
    viewKey: string;
    dir: 1 | -1 | 0;
    isScopeSwitch: boolean;
    scopeSeq: number;
  }>({
    scopeKey,
    viewKey,
    dir: 0,
    isScopeSwitch: false,
    scopeSeq: 0,
  });

  if (navMotion.viewKey !== viewKey) {
    const isScopeSwitch = navMotion.scopeKey !== scopeKey;
    const dir = isScopeSwitch
      ? computeScopeTransitionDirection(navMotion.scopeKey, scopeKey)
      : 0;
    setNavMotion({
      scopeKey,
      viewKey,
      dir,
      isScopeSwitch,
      scopeSeq: isScopeSwitch ? navMotion.scopeSeq + 1 : navMotion.scopeSeq,
    });
  }

  const { dir, isScopeSwitch, scopeSeq } = navMotion;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSwitcherOpen(false);
        setProfileMenuOpen(false);
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (scope !== 'space') {
      setOpenGroupId(null);
      return;
    }
    if (['products', 'drivers', 'point-templates', 'channels'].includes(level2Route)) {
      setOpenGroupId('product-access');
    } else if (['alarms-active', 'alarms-history', 'alarm-rules'].includes(level2Route)) {
      setOpenGroupId('alarms');
    } else if (['northbound-apps', 'northbound-subs', 'northbound-replay'].includes(level2Route)) {
      setOpenGroupId('northbound');
    } else if (['ops-approvals', 'ops-linkage', 'ops-observability', 'ops-audit'].includes(level2Route)) {
      setOpenGroupId('ops');
    } else if (['settings-members', 'settings-sharing', 'settings-storage', 'settings-info'].includes(level2Route)) {
      setOpenGroupId('settings');
    } else {
      setOpenGroupId(null);
    }
  }, [scope, activeSpace.id, level2Route]);

  const toggleGroup = (id: string) => {
    setOpenGroupId((prev) => (prev === id ? null : id));
  };

  const navIconProps = (active: boolean, size: 'md' | 'sm' = 'md') => ({
    weight: (active ? 'Filled' : 'Outline') as 'Filled' | 'Outline',
    strokeWidth: active ? undefined : size === 'md' ? 1.85 : 1.8,
    className: cn(
      size === 'md' ? 'w-[16px] h-[16px]' : 'w-[14px] h-[14px]',
      'shrink-0 transition-all duration-150',
      active
        ? 'text-jewel-cobalt scale-[1.03]'
        : 'text-muted-foreground group-hover:text-foreground/80'
    ),
  });

  const level1Items: {
    route: Level1Route;
    label: string;
    count?: number;
    renderIcon: (active: boolean) => React.ReactNode;
  }[] = [
    {
      route: 'spaces',
      label: '项目空间',
      count: counts.spaces,
      renderIcon: (active) => <FolderKanban {...navIconProps(active)} />,
    },
    {
      route: 'shared-endpoints',
      label: '共享接入端点',
      count: counts.sharedEndpoints,
      renderIcon: (active) => <Network {...navIconProps(active)} />,
    },
    {
      route: 'public-templates',
      label: '公共产品模板库',
      count: counts.publicTemplates,
      renderIcon: (active) => <Boxes {...navIconProps(active)} />,
    },
    {
      route: 'platform-audit',
      label: '全平台审计',
      renderIcon: (active) => <ShieldCheck {...navIconProps(active)} />,
    },
  ];

  const level2Groups: AccordionGroup[] = [
    {
      id: 'product-access',
      label: '产品与接入',
      renderIcon: (active) => <Layers {...navIconProps(active)} />,
      children: [
        {
          route: 'products',
          label: '产品管理',
          renderIcon: (active) => <Boxes {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'drivers',
          label: '驱动与解析',
          renderIcon: (active) => <FileCode2 {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'point-templates',
          label: '工业点位模板',
          renderIcon: (active) => <TableProperties {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'channels',
          label: '接入通道',
          count: counts.channels,
          renderIcon: (active) => <PlugZap {...navIconProps(active, 'sm')} />,
        },
      ],
    },
    {
      id: 'alarms',
      label: '告警中心',
      renderIcon: (active) => <BellRing {...navIconProps(active)} />,
      children: [
        {
          route: 'alarms-active',
          label: '活动告警',
          count: counts.activeAlarms,
          renderIcon: (active) => <ShieldAlert {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'alarms-history',
          label: '历史告警',
          renderIcon: (active) => <History {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'alarm-rules',
          label: '告警规则',
          renderIcon: (active) => <SlidersHorizontal {...navIconProps(active, 'sm')} />,
        },
      ],
    },
    {
      id: 'northbound',
      label: '北向开放',
      renderIcon: (active) => <Radio {...navIconProps(active)} />,
      children: [
        {
          route: 'northbound-apps',
          label: '外部应用与租约',
          renderIcon: (active) => <KeyRound {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'northbound-subs',
          label: '订阅与死信',
          count: counts.dlqCount > 0 ? counts.dlqCount : undefined,
          renderIcon: (active) => <Webhook {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'northbound-replay',
          label: '游标补数调试',
          renderIcon: (active) => <RefreshCcw {...navIconProps(active, 'sm')} />,
        },
      ],
    },
    {
      id: 'ops',
      label: '运维与安全',
      renderIcon: (active) => <ShieldCheck {...navIconProps(active)} />,
      children: [
        {
          route: 'ops-approvals',
          label: 'L2 双人审批',
          count: counts.pendingApprovals > 0 ? counts.pendingApprovals : undefined,
          renderIcon: (active) => <ShieldAlert {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'ops-linkage',
          label: '联动与熔断',
          renderIcon: (active) => <GitBranch {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'ops-observability',
          label: 'L1~L5 链路观测',
          renderIcon: (active) => <Activity {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'ops-audit',
          label: '反控审计',
          renderIcon: (active) => <ShieldCheck {...navIconProps(active, 'sm')} />,
        },
      ],
    },
    {
      id: 'settings',
      label: '空间设置',
      renderIcon: (active) => <Settings {...navIconProps(active)} />,
      children: [
        {
          route: 'settings-members',
          label: '成员与角色',
          renderIcon: (active) => <Users {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'settings-sharing',
          label: '跨空间共享',
          count: counts.pendingShares > 0 ? counts.pendingShares : undefined,
          renderIcon: (active) => <Share2 {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'settings-storage',
          label: '存储与保留策略',
          renderIcon: (active) => <HardDrive {...navIconProps(active, 'sm')} />,
        },
        {
          route: 'settings-info',
          label: '空间信息与移交',
          renderIcon: (active) => <FolderKanban {...navIconProps(active, 'sm')} />,
        },
      ],
    },
  ];

  const breadcrumbKey = breadcrumbs.map((b) => b.label).join('/');

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-screen w-screen overflow-hidden flex bg-background text-foreground">
        {/* === LEFT SIDEBAR (232px, Saltmarsh borderless section rhythm, motion collapsible) === */}
        <motion.aside
          aria-hidden={!sidebarOpen}
          initial={false}
          animate={{
            width: sidebarOpen ? 232 : 0,
            opacity: sidebarOpen ? 1 : 0,
          }}
          transition={SPRING_SOFT}
          className={cn(
            'shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col select-none overflow-hidden',
            !sidebarOpen && 'border-r-0 pointer-events-none'
          )}
        >
          <div className="w-[232px] h-full flex flex-col">
            {/* Region 1: Top Brand / Space Identity Switcher + Collapse Button */}
            <div className="px-2.5 pt-3 pb-1.5 space-y-2">
              <div className="h-[34px] flex items-center justify-between gap-1 relative" ref={switcherRef}>
                <button
                  type="button"
                  aria-label={t('切换项目空间', 'Switch Workspace')}
                  aria-expanded={switcherOpen}
                  onClick={() => setSwitcherOpen((v) => !v)}
                  className={cn(
                    'h-[34px] px-2 rounded-[8px] flex items-center gap-2 min-w-0 max-w-[178px] text-left transition-colors duration-150 cursor-pointer overflow-hidden',
                    switcherOpen ? 'bg-sidebar-accent' : 'hover:bg-sidebar-accent/70'
                  )}
                >
                  <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                    <motion.span
                      key={scopeKey}
                      custom={dir}
                      initial={{
                        opacity: 0,
                        y: dir > 0 ? 10 : dir < 0 ? -10 : 7,
                        scale: 0.94,
                      }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{
                        opacity: 0,
                        y: dir > 0 ? -10 : dir < 0 ? 10 : -7,
                        scale: 0.94,
                      }}
                      transition={SPRING_SNAPPY}
                      className="flex items-center gap-2 min-w-0"
                    >
                      <span className="relative shrink-0 inline-flex items-center justify-center">
                        {scopeSeq > 0 && (
                          <motion.span
                            key={`orb-pulse-${scopeSeq}`}
                            aria-hidden="true"
                            initial={{ scale: 0.85, opacity: 0.65 }}
                            animate={{ scale: 1.75, opacity: 0 }}
                            transition={{ duration: 0.5, ease: EASE_QUINT }}
                            className="absolute inset-0 rounded-full ring-2 ring-jewel-cobalt/60 pointer-events-none"
                          />
                        )}
                        <EntityOrb
                          preset={scope === 'platform' ? 'nebula' : activeSpace.orb}
                          size="sm"
                          className="shrink-0"
                        />
                      </span>
                      <span className="text-[14px] font-semibold tracking-[-0.02em] text-foreground truncate">
                        {scope === 'platform' ? 'WAC-IIoT' : t(activeSpace.name)}
                      </span>
                    </motion.span>
                  </AnimatePresence>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform duration-200',
                      switcherOpen && 'rotate-180'
                    )}
                  />
                </button>

                <button
                  type="button"
                  aria-label={t('收起左侧边栏', 'Collapse sidebar')}
                  title={t('收起左侧边栏', 'Collapse sidebar')}
                  onClick={() => setSidebarOpen(false)}
                  className="w-7 h-7 rounded-[7px] inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/70 transition-colors shrink-0 cursor-pointer"
                >
                  <PanelLeftClose className="w-[16px] h-[16px]" />
                </button>

                <AnimatePresence>
                  {switcherOpen && (
                    <motion.div
                      key="workspace-switcher-menu"
                      role="menu"
                      aria-label={t('空间列表', 'Workspaces')}
                      initial={{ opacity: 0, y: -6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: EASE_QUINT }}
                      className="absolute left-0 right-0 top-[38px] z-40 rounded-[10px] bg-popover border border-border shadow-xs py-1.5"
                    >
                      {/* Top-anchored Platform Overview item (aligned 18px badge with space orbs below) */}
                      <div className="px-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setSwitcherOpen(false);
                            if (scope === 'space') {
                              onReturnToPlatform();
                            } else {
                              onSelectLevel1('spaces');
                            }
                          }}
                          className={cn(
                            'w-full px-2 py-1.5 rounded-[6px] flex items-center justify-between gap-2 text-left text-[12px] transition-colors duration-150 group cursor-pointer',
                            scope === 'platform'
                              ? 'bg-accent/80 font-medium text-foreground'
                              : 'text-foreground font-medium hover:bg-accent/70'
                          )}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {scope === 'space' ? (
                              <span className="w-[18px] h-[18px] rounded-[5px] bg-secondary border border-border group-hover:bg-background group-hover:border-border-hover inline-flex items-center justify-center shrink-0 transition-colors">
                                <ArrowLeft className="w-3 h-3 text-muted-foreground group-hover:text-foreground group-hover:-translate-x-0.5 transition-all duration-150" />
                              </span>
                            ) : (
                              <span className="w-[18px] h-[18px] rounded-[5px] bg-primary text-primary-foreground inline-flex items-center justify-center shrink-0">
                                <span className="w-2 h-2 rounded-full bg-gradient-to-tr from-[#38BDF8] via-[#60A5FA] to-[#A78BFA]" />
                              </span>
                            )}
                            <span className="truncate">
                              {scope === 'space'
                                ? t('返回平台总览', 'Platform Overview')
                                : t('WAC-IIoT 平台总览', 'WAC-IIoT Overview')}
                            </span>
                          </span>
                          {scope === 'platform' ? (
                            <Check className="w-3.5 h-3.5 text-jewel-cobalt shrink-0" />
                          ) : (
                            <span className="text-[10.5px] text-muted-foreground font-normal shrink-0">
                              {t('平台', 'Root')}
                            </span>
                          )}
                        </button>
                      </div>

                      <div className="my-1.5 border-t border-border" />

                      <div className="space-y-0.5 px-1">
                        {spaces.map((sp) => {
                          const isCurrent = scope === 'space' && sp.id === activeSpace.id;
                          return (
                            <button
                              key={sp.id}
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                if (scope === 'platform') {
                                  onEnterSpace(sp.id);
                                } else {
                                  onSwitchSpace(sp.id);
                                }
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
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Region 2: Global ⌘K Command Palette Trigger (unified 36px height, context-aware prompt) */}
              <button
                type="button"
                onClick={onOpenCommandPalette}
                aria-label={t('打开全局快搜', 'Open Quick Search')}
                className="w-full h-[36px] px-2.5 rounded-[9px] bg-card border border-border hover:border-border-hover shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex items-center justify-between gap-2 text-[13px] text-muted-foreground transition-all duration-150 active:scale-[0.99] cursor-pointer overflow-hidden"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Search className="w-[16px] h-[16px] text-muted-foreground shrink-0" />
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={scope}
                      initial={{ opacity: 0, y: dir >= 0 ? 6 : -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: dir >= 0 ? -6 : 6 }}
                      transition={{ duration: 0.18, ease: EASE_QUINT }}
                      className="truncate block"
                    >
                      {scope === 'platform'
                        ? t('全局快搜设备、通道…', 'Quick search…')
                        : t('搜索本空间设备、通道…', 'Search in space…')}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <kbd className="font-num text-[11px] leading-none text-muted-foreground px-1.5 py-1 rounded-[5px] bg-secondary/80 border border-border shrink-0">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* Region 3: Scrollable Navigation Tree — Choreographed Staggered Swap + Gliding Active Pill */}
            <nav
              aria-label={t('主导航', 'Primary navigation')}
              className="relative flex-1 overflow-y-auto overflow-x-hidden px-2.5 pt-2 pb-3"
            >
              <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                {scope === 'platform' ? (
                  <motion.div
                    key="nav-platform"
                    custom={dir}
                    variants={navContainerVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="space-y-0.5"
                  >
                    <div className="space-y-0.5">
                      {level1Items.map((item) => {
                        const active = level1Route === item.route;
                        return (
                          <motion.div key={item.route} custom={dir} variants={navItemVariants}>
                            <button
                              type="button"
                              onClick={() => onSelectLevel1(item.route)}
                              className={cn(
                                'relative group w-full h-[36px] px-2.5 rounded-[9px] flex items-center justify-between gap-2 text-[13px] transition-colors duration-150 cursor-pointer',
                                active
                                  ? 'text-foreground font-medium'
                                  : 'text-sidebar-foreground hover:bg-sidebar-accent/55 hover:text-foreground'
                              )}
                            >
                              {active && (
                                <motion.span
                                  layoutId="sidebar-active-pill-platform"
                                  transition={SPRING_SNAPPY}
                                  className="absolute inset-0 rounded-[9px] bg-sidebar-accent"
                                />
                              )}
                              <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                                {item.renderIcon(active)}
                                <span className="truncate">{t(item.label)}</span>
                              </span>
                              {item.count !== undefined && (
                                <span
                                  className={cn(
                                    'relative z-10 w-[18px] h-[18px] inline-flex items-center justify-center shrink-0 text-[12px] leading-none font-num transition-colors duration-150',
                                    active ? 'text-foreground/80 font-medium' : 'text-muted-foreground'
                                  )}
                                >
                                  {item.count}
                                </span>
                              )}
                            </button>
                          </motion.div>
                        );
                      })}
                    </div>

                    <motion.div
                      custom={dir}
                      variants={navItemVariants}
                      className="pt-5 pb-1.5 px-2.5 flex items-center justify-between"
                    >
                      <span className="text-[11.5px] font-medium text-muted-foreground">
                        {t('我的空间', 'My Spaces')}
                      </span>
                      <span className="w-[18px] h-[18px] inline-flex items-center justify-center shrink-0 text-[11px] leading-none font-num text-muted-foreground">
                        {spaces.length}
                      </span>
                    </motion.div>

                    <div className="space-y-0.5">
                      {spaces.map((sp) => (
                        <motion.div key={sp.id} custom={dir} variants={navItemVariants}>
                          <button
                            type="button"
                            onClick={() => onEnterSpace(sp.id)}
                            className="w-full px-2.5 py-2 rounded-[9px] flex items-center gap-2.5 text-left hover:bg-sidebar-accent/60 transition-colors duration-150 group cursor-pointer"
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
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`nav-${scopeKey}`}
                    custom={dir}
                    variants={navContainerVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="space-y-0.5"
                  >
                    {/* Module 1: Direct entry 设备管理 */}
                    <motion.div custom={dir} variants={navItemVariants}>
                      <button
                        type="button"
                        onClick={() => onSelectLevel2('devices')}
                        className={cn(
                          'relative group w-full h-[36px] px-2.5 rounded-[9px] flex items-center justify-between gap-2 text-[13px] transition-colors duration-150 cursor-pointer',
                          level2Route === 'devices'
                            ? 'text-foreground font-medium'
                            : 'text-sidebar-foreground hover:bg-sidebar-accent/55 hover:text-foreground'
                        )}
                      >
                        {level2Route === 'devices' && (
                          <motion.span
                            layoutId={`sidebar-active-pill-${scopeKey}`}
                            transition={SPRING_SNAPPY}
                            className="absolute inset-0 rounded-[9px] bg-sidebar-accent"
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                          <Cpu {...navIconProps(level2Route === 'devices')} />
                          <span className="truncate">{t('设备管理', 'Devices')}</span>
                        </span>
                        <span
                          className={cn(
                            'relative z-10 w-[18px] h-[18px] inline-flex items-center justify-center shrink-0 text-[12px] leading-none font-num transition-colors duration-150',
                            level2Route === 'devices' ? 'text-foreground/80 font-medium' : 'text-muted-foreground'
                          )}
                        >
                          {counts.devices}
                        </span>
                      </button>
                    </motion.div>

                    {/* Modules 2–6: Staggered Collapsible Accordions */}
                    {level2Groups.map((group) => {
                      const isOpen = openGroupId === group.id;
                      const hasActiveChild = group.children.some((c) => c.route === level2Route);
                      const groupHighlighted = hasActiveChild && !isOpen;

                      return (
                        <motion.div key={group.id} custom={dir} variants={navItemVariants} className="pt-0.5">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => toggleGroup(group.id)}
                            className={cn(
                              'relative group w-full h-[36px] px-2.5 rounded-[9px] flex items-center justify-between gap-2 text-[13px] transition-colors duration-150 cursor-pointer',
                              groupHighlighted
                                ? 'text-foreground font-medium'
                                : 'text-sidebar-foreground hover:bg-sidebar-accent/55 hover:text-foreground'
                            )}
                          >
                            {groupHighlighted && (
                              <motion.span
                                layoutId={`sidebar-active-pill-${scopeKey}`}
                                transition={SPRING_SNAPPY}
                                className="absolute inset-0 rounded-[9px] bg-sidebar-accent"
                              />
                            )}
                            <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                              {group.renderIcon(groupHighlighted)}
                              <span className="truncate font-medium">{t(group.label)}</span>
                            </span>
                            <span className="relative z-10 w-[18px] h-[18px] inline-flex items-center justify-center shrink-0">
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
                                        'relative group w-full h-[34px] px-2.5 rounded-[9px] flex items-center justify-between gap-2 text-[12.5px] transition-colors duration-150 cursor-pointer',
                                        active
                                          ? 'text-foreground font-medium'
                                          : 'text-muted-foreground hover:bg-sidebar-accent/55 hover:text-foreground'
                                      )}
                                    >
                                      {active && (
                                        <motion.span
                                          layoutId={`sidebar-active-pill-${scopeKey}`}
                                          transition={SPRING_SNAPPY}
                                          className="absolute inset-0 rounded-[9px] bg-sidebar-accent"
                                        />
                                      )}
                                      <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                                        {child.renderIcon(active)}
                                        <span className="truncate">{t(child.label)}</span>
                                      </span>
                                      {child.count !== undefined && (
                                        <span
                                          className={cn(
                                            'relative z-10 w-[18px] h-[18px] inline-flex items-center justify-center shrink-0 text-[12px] leading-none font-num transition-colors duration-150',
                                            active ? 'text-foreground/80 font-medium' : 'text-muted-foreground'
                                          )}
                                        >
                                          {child.count}
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </nav>

            {/* Fixed Bottom User Profile Trigger & Action Menu (Locked across EVERY page, zero top divider) */}
            <div className="p-2.5 relative" ref={profileRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-label={t('打开用户菜单', 'Open user menu')}
                onClick={() => setProfileMenuOpen((v) => !v)}
                className={cn(
                  'w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[9px] text-left transition-colors duration-150 cursor-pointer',
                  profileMenuOpen
                    ? 'bg-sidebar-accent text-foreground'
                    : 'hover:bg-sidebar-accent/70 text-foreground'
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <EntityOrb preset="aurora" size="sm" />
                  <span className="min-w-0">
                    <span className="block text-[12px] font-medium text-foreground truncate">
                      {locale === 'zh-CN'
                        ? `${userProfile.name} · ${userProfile.roleTitle}`
                        : `${userProfile.name} · East Ops`}
                    </span>
                    <span className="block text-[11px] text-muted-foreground font-num truncate">
                      {userProfile.email}
                    </span>
                  </span>
                </span>
                <ChevronExpandY className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    key="profile-popover"
                    role="menu"
                    aria-label={t('账号与安全设置', 'Account & Security')}
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: EASE_QUINT }}
                    className="absolute bottom-[60px] left-2 right-2 z-50 rounded-[11px] bg-popover border border-border shadow-md p-1.5 space-y-1"
                  >
                    {/* Compact Identity Header */}
                    <div className="px-2 py-1.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-foreground truncate">
                          {userProfile.name}
                        </div>
                        <div className="text-[10.5px] text-muted-foreground truncate">
                          {userProfile.systemRole}
                        </div>
                      </div>
                      <span
                        title={t('二次认证：硬件 MFA 令牌已绑定')}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-jewel-emerald-soft text-jewel-emerald text-[10px] font-medium shrink-0"
                      >
                        <ShieldCheck weight="Filled" className="w-2.5 h-2.5" />
                        <span>MFA</span>
                      </span>
                    </div>

                    <div className="border-t border-border" />

                    {/* Navigation & Settings Actions */}
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onOpenAccountSettings('profile');
                        }}
                        className="w-full h-8 px-2 rounded-[7px] flex items-center gap-2 text-[12px] text-foreground/90 hover:bg-sidebar-accent hover:text-foreground transition-colors cursor-pointer"
                      >
                        <Profile className="w-[14px] h-[14px] text-muted-foreground shrink-0" />
                        <span className="truncate">{t('个人资料与安全')}</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onOpenAccountSettings('preferences');
                        }}
                        className="w-full h-8 px-2 rounded-[7px] flex items-center gap-2 text-[12px] text-foreground/90 hover:bg-sidebar-accent hover:text-foreground transition-colors cursor-pointer"
                      >
                        <Settings className="w-[14px] h-[14px] text-muted-foreground shrink-0" />
                        <span className="truncate">{t('工作台偏好设置')}</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          if (scope === 'space') {
                            onSelectLevel2('settings-members');
                          } else {
                            onSelectLevel1('platform-audit');
                          }
                        }}
                        className="w-full h-8 px-2 rounded-[7px] flex items-center gap-2 text-[12px] text-foreground/90 hover:bg-sidebar-accent hover:text-foreground transition-colors cursor-pointer"
                      >
                        {scope === 'space' ? (
                          <Users className="w-[14px] h-[14px] text-muted-foreground shrink-0" />
                        ) : (
                          <ShieldCheck className="w-[14px] h-[14px] text-muted-foreground shrink-0" />
                        )}
                        <span className="truncate">
                          {scope === 'space' ? t('成员与角色') : t('全平台审计')}
                        </span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onOpenCommandPalette();
                        }}
                        className="w-full h-8 px-2 rounded-[7px] flex items-center justify-between gap-2 text-[12px] text-foreground/90 hover:bg-sidebar-accent hover:text-foreground transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Keyboard className="w-[14px] h-[14px] text-muted-foreground shrink-0" />
                          <span className="truncate">{t('快捷键与全局快搜')}</span>
                        </span>
                        <kbd className="font-num text-[10px] leading-none text-muted-foreground px-1.5 py-0.5 rounded-[4px] bg-secondary border border-border shrink-0">
                          ⌘K
                        </kbd>
                      </button>
                    </div>

                    <div className="border-t border-border" />

                    {/* Inline Unified Appearance & Language Quick Controls */}
                    <div className="px-1.5 py-1 space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] text-muted-foreground px-0.5">
                        <span>{t('外观主题')}</span>
                        <span>
                          {theme === 'system'
                            ? `${t('跟随系统')} · ${resolvedTheme === 'dark' ? t('夜间') : t('日间')}`
                            : theme === 'dark'
                            ? t('夜间模式')
                            : t('日间模式')}
                        </span>
                      </div>
                      <div
                        role="radiogroup"
                        aria-label={t('外观主题')}
                        className="grid grid-cols-3 gap-0.5 p-0.5 rounded-[8px] bg-secondary/80 border border-border"
                      >
                        {(
                          [
                            { value: 'light' as ThemeMode, label: '日间', fullLabel: '日间模式', Icon: Sun, activeColor: 'text-jewel-amber' },
                            { value: 'dark' as ThemeMode, label: '夜间', fullLabel: '夜间模式', Icon: Moon, activeColor: 'text-jewel-indigo' },
                            { value: 'system' as ThemeMode, label: '系统', fullLabel: '跟随系统', Icon: ThemeAuto, activeColor: 'text-foreground' },
                          ] as const
                        ).map(({ value, label, fullLabel, Icon, activeColor }) => {
                          const selected = theme === value;
                          return (
                            <button
                              key={value}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              aria-label={t(fullLabel)}
                              title={t(fullLabel)}
                              onClick={() => setTheme(value)}
                              className={cn(
                                'h-7 rounded-[6px] px-1 inline-flex items-center justify-center gap-1 text-[11px] transition-all duration-150 cursor-pointer',
                                selected
                                  ? 'bg-background text-foreground font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                                  : 'text-muted-foreground hover:text-foreground'
                              )}
                            >
                              <Icon
                                weight={selected ? 'Filled' : 'Outline'}
                                className={cn('w-3 h-3 shrink-0', selected ? activeColor : 'text-muted-foreground')}
                              />
                              <span className="whitespace-nowrap">{t(label)}</span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={toggleLocale}
                        className="w-full h-7 px-1.5 rounded-[6px] flex items-center justify-between text-[11.5px] text-muted-foreground hover:bg-sidebar-accent hover:text-foreground transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-jewel-indigo shrink-0" />
                          <span>{t('界面语言')}</span>
                        </span>
                        <span className="font-num text-[11px] text-foreground/80">
                          {locale === 'zh-CN' ? '简体中文' : 'English'}
                        </span>
                      </button>
                    </div>

                    <div className="border-t border-border" />

                    {/* Destructive Sign Out */}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onRequestSignOut();
                      }}
                      className="w-full h-8 px-2 rounded-[7px] flex items-center gap-2 text-[12px] font-medium text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                    >
                      <Logout className="w-[14px] h-[14px] shrink-0" />
                      <span>{t('退出登录')}</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.aside>

        {/* === CENTER COLUMN (Region 4 Topbar + Region 5 Main Canvas + Region 6 Floating Sheet) === */}
        <div className="flex-1 min-w-0 flex flex-col bg-background">
          {/* Region 4: Top Bar (Fixed 52px, directional breadcrumbs, morphing CTA & scope sweep hairline) */}
          <header className="relative h-[52px] shrink-0 bg-background border-b border-border px-6 flex items-center justify-between gap-4">
            {/* Scope-switch directional accent sweep line */}
            {scopeSeq > 0 && (
              <motion.span
                key={`scope-sweep-${scopeSeq}`}
                aria-hidden="true"
                initial={{
                  scaleX: 0,
                  opacity: 0.9,
                  transformOrigin: dir < 0 ? '100% 50%' : '0% 50%',
                }}
                animate={{
                  scaleX: [0, 1, 1],
                  opacity: [0.9, 0.75, 0],
                }}
                transition={{ duration: 0.56, ease: EASE_QUINT, times: [0, 0.55, 1] }}
                className="pointer-events-none absolute left-0 right-0 -bottom-px h-[2px] bg-gradient-to-r from-jewel-cobalt via-jewel-indigo to-jewel-teal"
              />
            )}

            {/* Left: Expand Sidebar trigger + Animated Breadcrumb Trail */}
            <div className="flex items-center gap-2 min-w-0">
              <AnimatePresence initial={false}>
                {!sidebarOpen && (
                  <motion.button
                    key="expand-sidebar-btn"
                    type="button"
                    aria-label={t('展开左侧边栏', 'Expand sidebar')}
                    title={t('展开左侧边栏', 'Expand sidebar')}
                    onClick={() => setSidebarOpen(true)}
                    initial={{ opacity: 0, scale: 0.85, x: -6 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.85, x: -6 }}
                    transition={{ duration: 0.16, ease: EASE_QUINT }}
                    className="w-7 h-7 rounded-[7px] inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors shrink-0 cursor-pointer"
                  >
                    <PanelLeftOpen className="w-[16px] h-[16px] rotate-180" />
                  </motion.button>
                )}
              </AnimatePresence>

              <nav
                aria-label={t('面包屑导航', 'Breadcrumb')}
                className="relative flex items-center min-w-0 text-[13px] overflow-hidden"
              >
                <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                  <motion.div
                    key={breadcrumbKey}
                    custom={dir}
                    initial={{
                      opacity: 0,
                      x: dir > 0 ? 14 : dir < 0 ? -14 : 6,
                    }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{
                      opacity: 0,
                      x: dir > 0 ? -10 : dir < 0 ? 10 : -4,
                    }}
                    transition={{ duration: 0.22, ease: EASE_QUINT }}
                    className="flex items-center gap-1.5 min-w-0"
                  >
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
                  </motion.div>
                </AnimatePresence>
              </nav>
            </div>

            {/* Right: [i18n Toggle] + [Day/Night Toggle] + [Animated Primary CTA] */}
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

              <div className="relative" ref={themeMenuRef}>
                <Button
                  type="button"
                  variant="icon-ghost"
                  size="icon"
                  aria-haspopup="menu"
                  aria-expanded={themeMenuOpen}
                  aria-label={
                    theme === 'system'
                      ? `${t('切换外观主题')}（${t('跟随系统')}）`
                      : theme === 'dark'
                      ? `${t('切换外观主题')}（${t('夜间模式')}）`
                      : `${t('切换外观主题')}（${t('日间模式')}）`
                  }
                  title={
                    theme === 'system'
                      ? `${t('外观主题')}：${t('跟随系统')}（${resolvedTheme === 'dark' ? t('夜间') : t('日间')}）`
                      : theme === 'dark'
                      ? `${t('外观主题')}：${t('夜间模式')}`
                      : `${t('外观主题')}：${t('日间模式')}`
                  }
                  onClick={() => setThemeMenuOpen((v) => !v)}
                  className={cn('group', themeMenuOpen && 'bg-accent text-foreground')}
                >
                  {theme === 'system' ? (
                    <ThemeAuto className="w-[15px] h-[15px] text-foreground/80 transition-transform duration-300 group-hover:rotate-180" />
                  ) : theme === 'dark' ? (
                    <Moon className="w-[15px] h-[15px] text-jewel-indigo transition-transform duration-300 group-hover:-rotate-12" />
                  ) : (
                    <Sun className="w-[15px] h-[15px] text-jewel-amber transition-transform duration-300 group-hover:rotate-45" />
                  )}
                </Button>

                <AnimatePresence>
                  {themeMenuOpen && (
                    <motion.div
                      key="theme-menu-popover"
                      role="menu"
                      aria-label={t('外观主题')}
                      initial={{ opacity: 0, y: -6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: EASE_QUINT }}
                      className="absolute right-0 top-[calc(100%+6px)] z-50 w-[176px] rounded-[10px] bg-popover border border-border shadow-xs p-1 space-y-0.5"
                    >
                      {(
                        [
                          {
                            value: 'light' as ThemeMode,
                            label: '日间模式',
                            Icon: Sun,
                            activeColor: 'text-jewel-amber',
                          },
                          {
                            value: 'dark' as ThemeMode,
                            label: '夜间模式',
                            Icon: Moon,
                            activeColor: 'text-jewel-indigo',
                          },
                          {
                            value: 'system' as ThemeMode,
                            label: '跟随系统',
                            Icon: ThemeAuto,
                            activeColor: 'text-foreground',
                            hint: resolvedTheme === 'dark' ? t('夜间') : t('日间'),
                          },
                        ] as const
                      ).map((opt) => {
                        const selected = theme === opt.value;
                        const Icon = opt.Icon;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="menuitemradio"
                            aria-checked={selected}
                            onClick={() => {
                              setTheme(opt.value);
                              setThemeMenuOpen(false);
                            }}
                            className={cn(
                              'w-full h-8 px-2.5 rounded-[7px] flex items-center justify-between gap-2 text-[12.5px] transition-colors duration-150 cursor-pointer',
                              selected
                                ? 'bg-sidebar-accent text-foreground font-medium'
                                : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground'
                            )}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <Icon
                                weight={selected ? 'Filled' : 'Outline'}
                                className={cn(
                                  'w-[14px] h-[14px] shrink-0',
                                  selected ? opt.activeColor : 'text-muted-foreground'
                                )}
                              />
                              <span className="truncate">{t(opt.label)}</span>
                            </span>
                            <span className="flex items-center gap-1.5 shrink-0">
                              {'hint' in opt && opt.hint && (
                                <span className="text-[11px] text-muted-foreground font-normal">
                                  {opt.hint}
                                </span>
                              )}
                              {selected && (
                                <Check className="w-3.5 h-3.5 text-jewel-cobalt shrink-0" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                {primaryAction && (
                  <motion.div
                    key={primaryAction.label}
                    custom={dir}
                    initial={{ opacity: 0, y: dir >= 0 ? 7 : -7, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: dir >= 0 ? -7 : 7, scale: 0.95 }}
                    transition={SPRING_SNAPPY}
                  >
                    <Button type="button" variant="default" onClick={primaryAction.onClick}>
                      {t(primaryAction.label)}
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </header>

          {/* Region 5: Main Canvas — Spatial Depth Transition (Platform ↔ Space, zero blank gap) */}
          <div className="flex-1 min-h-0 flex relative overflow-hidden">
            <main className="relative flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-background px-7 py-6">
              <AnimatePresence mode="popLayout" initial={false} custom={{ dir, isScopeSwitch }}>
                <motion.div
                  key={viewKey}
                  custom={{ dir, isScopeSwitch }}
                  variants={canvasVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="w-full will-change-transform"
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </main>

            {/* Region 6: Floating Detail Sheet */}
            <Sheet
              open={inspectorOpen}
              onClose={onCloseInspector}
              ariaLabel={t('实体详情抽屉', 'Entity Detail Sheet')}
            >
              {inspectorContent}
            </Sheet>

            {/* Animated Toast Feedback */}
            <AnimatePresence>
              {toastMessage && (
                <motion.div
                  key={toastMessage}
                  role="status"
                  aria-live="polite"
                  initial={{ opacity: 0, y: 12, x: '-50%', scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, x: '-50%', scale: 1 }}
                  exit={{ opacity: 0, y: 8, x: '-50%', scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  className="fixed bottom-5 left-1/2 z-50 px-3.5 py-2 rounded-[9px] bg-primary text-primary-foreground text-[12px] font-medium shadow-xs flex items-center gap-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-jewel-emerald" />
                  <span>{t(toastMessage)}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
