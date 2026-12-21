import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Globe,
  Lock,
  Login,
  Moon,
  Server,
  ShieldCheck,
  Sun,
  ThemeAuto,
} from '../primitives/Icons';
import { Button } from '../ui/button';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { cn } from '../../lib/utils';
import type { ThemeMode } from '../../utils/visualMetrics';

export interface OidcSiteConfig {
  siteId: string;
  siteNameZh: string;
  siteNameEn: string;
  regionZh: string;
  regionEn: string;
  cidr: string;
  protocols: string;
  issuerUrl: string;
  clientId: string;
  redirectUri: string;
  scope: string;
  spacesPreview: {
    code: string;
    nameZh: string;
    nameEn: string;
    online: number;
    total: number;
    channels: number;
  }[];
}

export const OIDC_SITES: OidcSiteConfig[] = [
  {
    siteId: 'DG',
    siteNameZh: '东莞制造基地',
    siteNameEn: 'Dongguan Manufacturing',
    regionZh: '华南制造专网',
    regionEn: 'South China Industrial Net',
    cidr: '10.30.0.0/16',
    protocols: 'Modbus TCP · OPC UA · MQTT',
    issuerUrl: 'http://localhost:10014',
    clientId: 'wac-iiot-web',
    redirectUri: 'http://localhost:3000/auth/callback',
    scope: 'openid profile wac.site.dg wac.spaces',
    spacesPreview: [
      {
        code: 'SP-DG-P2',
        nameZh: '东莞二期 · 产线专网',
        nameEn: 'Dongguan P2 · Line',
        online: 31,
        total: 34,
        channels: 5,
      },
      {
        code: 'SP-EC-MAIN',
        nameZh: '华东仓 · 主空间',
        nameEn: 'East Hub · Primary',
        online: 48,
        total: 52,
        channels: 6,
      },
      {
        code: 'SP-UTIL-01',
        nameZh: '公辅能源 · 计量空间',
        nameEn: 'Utilities · Metering',
        online: 19,
        total: 19,
        channels: 3,
      },
    ],
  },
  {
    siteId: 'EC',
    siteNameZh: '华东核心机房',
    siteNameEn: 'East China Core',
    regionZh: '华东履约专网',
    regionEn: 'East China Core Net',
    cidr: '10.20.0.0/16',
    protocols: 'Modbus TCP · S7 · MQTT',
    issuerUrl: 'https://iam.ec.wac.internal',
    clientId: 'wac-iiot-web',
    redirectUri: 'https://console.ec.wac.internal/auth/callback',
    scope: 'openid profile wac.site.ec wac.spaces',
    spacesPreview: [
      {
        code: 'SP-EC-MAIN',
        nameZh: '华东仓 · 主空间',
        nameEn: 'East Hub · Primary',
        online: 48,
        total: 52,
        channels: 6,
      },
      {
        code: 'SP-UTIL-01',
        nameZh: '公辅能源 · 计量空间',
        nameEn: 'Utilities · Metering',
        online: 19,
        total: 19,
        channels: 3,
      },
      {
        code: 'SP-EXT-TEST',
        nameZh: '外部集成商 · 调试沙箱',
        nameEn: 'Integrator · Sandbox',
        online: 4,
        total: 6,
        channels: 2,
      },
    ],
  },
  {
    siteId: 'SH-DMZ',
    siteNameZh: '上海联调沙箱',
    siteNameEn: 'Shanghai DMZ Staging',
    regionZh: 'DMZ 外包隔离网段',
    regionEn: 'DMZ Staging Subnet',
    cidr: '10.90.0.0/16',
    protocols: 'MQTT · HTTP · CoAP',
    issuerUrl: 'https://iam.dmz.wac.internal',
    clientId: 'wac-iiot-web-staging',
    redirectUri: 'https://staging.wac.internal/auth/callback',
    scope: 'openid profile wac.site.dmz',
    spacesPreview: [
      {
        code: 'SP-EXT-TEST',
        nameZh: '外部集成商 · 调试沙箱',
        nameEn: 'Integrator · Sandbox',
        online: 4,
        total: 6,
        channels: 2,
      },
      {
        code: 'SP-EC-MAIN',
        nameZh: '华东仓 · 主空间',
        nameEn: 'East Hub · Primary',
        online: 48,
        total: 52,
        channels: 6,
      },
      {
        code: 'SP-DG-P2',
        nameZh: '东莞二期 · 产线专网',
        nameEn: 'Dongguan P2 · Line',
        online: 31,
        total: 34,
        channels: 5,
      },
    ],
  },
];

const EASE_QUINT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function LoginPageView({
  initialSiteId = 'DG',
  justSignedOut = false,
  onAuthenticated,
}: {
  initialSiteId?: string;
  justSignedOut?: boolean;
  onAuthenticated: (site: OidcSiteConfig) => void;
}) {
  const { theme, resolvedTheme, setTheme, locale, toggleLocale, t } = useAppPreferences();
  const [selectedSiteId, setSelectedSiteId] = useState(initialSiteId);
  const [siteMenuOpen, setSiteMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [oidcDetailsOpen, setOidcDetailsOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [authPhase, setAuthPhase] = useState<'idle' | 'pkce' | 'verified'>('idle');

  const siteMenuRef = useRef<HTMLDivElement>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);

  const activeSite = OIDC_SITES.find((s) => s.siteId === selectedSiteId) ?? OIDC_SITES[0];
  const totalOnline = activeSite.spacesPreview.reduce((acc, s) => acc + s.online, 0);
  const totalDevices = activeSite.spacesPreview.reduce((acc, s) => acc + s.total, 0);
  const totalChannels = activeSite.spacesPreview.reduce((acc, s) => acc + s.channels, 0);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (siteMenuRef.current && !siteMenuRef.current.contains(e.target as Node)) {
        setSiteMenuOpen(false);
      }
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSiteMenuOpen(false);
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    const id = window.setTimeout(() => setCopiedKey(null), 1600);
    timersRef.current.push(id);
  };

  const handleFlareIamLogin = () => {
    if (authPhase !== 'idle') return;
    setSiteMenuOpen(false);
    setAuthPhase('pkce');

    const t1 = window.setTimeout(() => {
      setAuthPhase('verified');
    }, 340);

    const t2 = window.setTimeout(() => {
      onAuthenticated(activeSite);
    }, 680);

    timersRef.current.push(t1, t2);
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground grid grid-cols-1 lg:grid-cols-[1.12fr_1fr]">
      {/* === LEFT ARCHITECTURAL INDUSTRIAL STAGE (COMPOSED, ORTHOGONAL, ZERO GLOW) === */}
      <aside className="relative hidden lg:flex flex-col justify-between p-10 xl:p-14 bg-sidebar border-r border-border overflow-hidden select-none">
        {/* Precision Orthogonal Engineering Grid (4% ink hairline drafting surface) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.45] dark:opacity-[0.3]"
          style={{
            backgroundImage:
              'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        {/* Quiet edge vignette so the drafting grid recedes calmly into borders */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,var(--sidebar)_98%)]"
        />

        {/* Top Single-Line Brand Lockup */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-[7px] bg-primary text-primary-foreground inline-flex items-center justify-center shrink-0">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-primary-foreground/90" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-foreground whitespace-nowrap">
              WAC-IIoT
            </span>
          </div>
          <span className="text-[11.5px] font-num text-muted-foreground">
            {activeSite.cidr}
          </span>
        </div>

        {/* Center Composed Industrial Schematic Plate (Orthogonal 3-Tier Control Architecture) */}
        <div className="relative z-10 my-auto py-8 flex items-center justify-center">
          <div className="relative w-full max-w-[464px] p-5">
            {/* Subtle CAD Corner Registration Marks */}
            <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-border-hover" />
            <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-border-hover" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-border-hover" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-border-hover" />

            <motion.div
              key={activeSite.siteId}
              initial={{ opacity: 0.7 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18, ease: EASE_QUINT }}
              className="space-y-0"
            >
              {/* Tier 01: Identity Authority Bar */}
              <div className="rounded-[8px] bg-card border border-border px-4 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Lock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="text-[12.5px] font-medium text-foreground truncate">
                    Flare IAM
                  </span>
                </div>
                <span className="text-[11.5px] font-num text-muted-foreground shrink-0">
                  OIDC 2.0 · PKCE S256
                </span>
              </div>

              {/* Orthogonal Vertical Trunk 1 */}
              <div className="h-6 flex flex-col items-center justify-center" aria-hidden="true">
                <div className="w-px h-full bg-border-hover relative">
                  <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-sidebar border border-border-hover" />
                </div>
              </div>

              {/* Tier 02: Site Gateway Core */}
              <div className="rounded-[8px] bg-card border border-border overflow-hidden">
                <div className="px-4 py-3.5 flex items-baseline justify-between gap-4 border-b border-border">
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="text-[22px] leading-none font-semibold font-num tracking-tight text-foreground">
                      {activeSite.siteId}
                    </span>
                    <span className="text-[12.5px] text-muted-foreground truncate">
                      {locale === 'zh-CN' ? activeSite.siteNameZh : activeSite.siteNameEn}
                    </span>
                  </div>
                  <span className="text-[11.5px] font-num text-muted-foreground shrink-0">
                    {activeSite.cidr}
                  </span>
                </div>

                {/* Crisp 3-Column Tabular Site Telemetry Summary */}
                <div className="grid grid-cols-3 divide-x divide-border bg-muted/35">
                  <div className="px-3.5 py-2.5">
                    <div className="text-[10.5px] text-muted-foreground">
                      {t('隔离空间', 'Spaces')}
                    </div>
                    <div className="text-[14px] font-semibold font-num text-foreground mt-0.5">
                      {activeSite.spacesPreview.length}
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <div className="text-[10.5px] text-muted-foreground">
                      {t('专有通道', 'Channels')}
                    </div>
                    <div className="text-[14px] font-semibold font-num text-foreground mt-0.5">
                      {totalChannels}
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5">
                    <div className="text-[10.5px] text-muted-foreground">
                      {t('在线设备', 'Devices')}
                    </div>
                    <div className="text-[14px] font-semibold font-num text-foreground mt-0.5">
                      {totalOnline}
                      <span className="text-muted-foreground font-normal">/{totalDevices}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Orthogonal Vertical Trunk 2 */}
              <div className="h-6 flex flex-col items-center justify-center" aria-hidden="true">
                <div className="w-px h-full bg-border-hover relative">
                  <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-sidebar border border-border-hover" />
                </div>
              </div>

              {/* Tier 03: Isolated Project Spaces Rack Ledger */}
              <div className="rounded-[8px] bg-card border border-border divide-y divide-border overflow-hidden">
                {activeSite.spacesPreview.map((sp) => {
                  const pct = Math.round((sp.online / sp.total) * 100);
                  return (
                    <div
                      key={sp.code}
                      className="px-4 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span className="text-[11px] font-num text-muted-foreground w-[76px] shrink-0">
                          {sp.code}
                        </span>
                        <span className="text-[12.5px] font-medium text-foreground truncate">
                          {locale === 'zh-CN' ? sp.nameZh : sp.nameEn}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="w-12 h-[3px] bg-secondary rounded-full overflow-hidden">
                          <div
                            className="h-full bg-foreground/65 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11.5px] font-num text-muted-foreground w-[38px] text-right">
                          {sp.online}/{sp.total}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Bottom Grounded Industrial Signature */}
        <div className="relative z-10 flex items-end justify-between gap-6">
          <div className="space-y-1">
            <h2 className="text-[20px] xl:text-[22px] leading-[1.25] font-semibold tracking-tight text-foreground">
              {t('工业物联网控制平面', 'Industrial IoT Control Plane')}
            </h2>
            <p className="text-[12px] text-muted-foreground font-num">
              {locale === 'zh-CN' ? activeSite.regionZh : activeSite.regionEn}
              <span aria-hidden="true" className="mx-2 text-border-hover">
                ·
              </span>
              {activeSite.protocols}
            </p>
          </div>
        </div>
      </aside>

      {/* === RIGHT AUTHENTICATION STAGE (FOCUSED & ZERO-CLUTTER) === */}
      <main className="relative flex flex-col justify-between px-6 py-6 sm:px-10 lg:px-14 bg-background">
        {/* Top Utility Row: Mobile Brand + Language & Unified 3-State Theme */}
        <header className="flex items-center justify-between lg:justify-end gap-3">
          <div className="flex lg:hidden items-center gap-2">
            <span className="w-6 h-6 rounded-[6px] bg-primary text-primary-foreground inline-flex items-center justify-center">
              <span className="w-2 h-2 rounded-[2px] bg-primary-foreground/90" />
            </span>
            <span className="text-[14px] font-semibold tracking-tight">WAC-IIoT</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="icon-ghost"
              size="sm"
              aria-label={locale === 'zh-CN' ? 'Switch to English' : '切换为简体中文'}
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
                aria-label={t('切换外观主题')}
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
                    key="login-theme-menu"
                    role="menu"
                    aria-label={t('外观主题')}
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
                    exit={{ opacity: 0, y: -3 }}
                    transition={{ duration: 0.14, ease: EASE_QUINT }}
                    className="absolute right-0 top-[calc(100%+6px)] z-50 w-[176px] rounded-[10px] bg-popover border border-border shadow-xs p-1 space-y-0.5"
                  >
                    {(
                      [
                        { value: 'light' as ThemeMode, label: '日间模式', Icon: Sun, activeColor: 'text-jewel-amber' },
                        { value: 'dark' as ThemeMode, label: '夜间模式', Icon: Moon, activeColor: 'text-jewel-indigo' },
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
                            'w-full h-8 px-2.5 rounded-[7px] flex items-center justify-between gap-2 text-[12.5px] transition-colors cursor-pointer',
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
                            {selected && <Check className="w-3.5 h-3.5 text-jewel-cobalt shrink-0" />}
                          </span>
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Centered Single-Elevation Auth Column */}
        <motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
          transition={{ duration: 0.2, ease: EASE_QUINT }}
          className="w-full max-w-[392px] mx-auto my-auto py-8 space-y-6"
        >
          {/* Interactive Site Selector */}
          <div className="relative inline-block" ref={siteMenuRef}>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={siteMenuOpen}
              aria-label={t('选择目标站点', 'Select target site')}
              onClick={() => setSiteMenuOpen((v) => !v)}
              className={cn(
                'h-8 px-2.5 rounded-[8px] border border-border bg-card hover:border-border-hover hover:bg-muted/50 inline-flex items-center gap-2 text-[12.5px] text-foreground transition-colors cursor-pointer',
                siteMenuOpen && 'border-border-hover bg-muted/60'
              )}
            >
              <Server className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">{t('站点：', 'Site: ')}</span>
              <span className="font-semibold font-num text-foreground">{activeSite.siteId}</span>
              <span aria-hidden="true" className="text-border-hover">
                ·
              </span>
              <span className="text-muted-foreground text-[12px] truncate max-w-[140px]">
                {locale === 'zh-CN' ? activeSite.siteNameZh : activeSite.siteNameEn}
              </span>
              <ChevronDown
                className={cn(
                  'w-3.5 h-3.5 text-muted-foreground transition-transform duration-150 shrink-0',
                  siteMenuOpen && 'rotate-180'
                )}
              />
            </button>

            <AnimatePresence>
              {siteMenuOpen && (
                <motion.div
                  key="site-dropdown"
                  role="listbox"
                  aria-label={t('工业站点列表', 'Industrial sites')}
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.14, ease: EASE_QUINT }}
                  className="absolute left-0 top-[calc(100%+6px)] z-40 w-[290px] rounded-[10px] bg-popover border border-border shadow-md p-1 space-y-0.5"
                >
                  {OIDC_SITES.map((site) => {
                    const selected = site.siteId === activeSite.siteId;
                    return (
                      <button
                        key={site.siteId}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setSelectedSiteId(site.siteId);
                          setSiteMenuOpen(false);
                        }}
                        className={cn(
                          'w-full px-2.5 py-2 rounded-[7px] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer',
                          selected
                            ? 'bg-sidebar-accent text-foreground'
                            : 'text-foreground/85 hover:bg-sidebar-accent/60'
                        )}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[12.5px] leading-[18px] font-medium">
                            <span className="font-num font-semibold">{site.siteId}</span>
                            <span className="text-muted-foreground font-normal truncate">
                              {locale === 'zh-CN' ? site.siteNameZh : site.siteNameEn}
                            </span>
                          </div>
                          <div className="text-[11px] leading-[16px] font-num text-muted-foreground truncate mt-0.5">
                            {site.issuerUrl}
                          </div>
                        </div>
                        {selected && <Check className="w-3.5 h-3.5 text-jewel-cobalt shrink-0" />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Minimal Heading */}
          <div className="space-y-1.5">
            <h1 className="text-[26px] leading-[1.24] font-semibold tracking-tight text-foreground">
              {t('登录 WAC IIoT 控制台', 'Sign in to WAC IIoT')}
            </h1>
            <p className="text-[13px] leading-[1.5] text-muted-foreground">
              {t('Flare IAM OIDC (PKCE) 安全认证', 'Flare IAM OIDC (PKCE) SSO')}
            </p>
          </div>

          {/* Compact Sign-Out Confirmation (only after explicit sign-out) */}
          {justSignedOut && (
            <div className="flex items-center gap-2 text-[12px] text-jewel-emerald">
              <ShieldCheck weight="Filled" className="w-3.5 h-3.5 shrink-0" />
              <span>{t('已退出当前 OIDC 会话', 'Signed out of OIDC session')}</span>
            </div>
          )}

          {/* Hairline OIDC Metadata Ledger */}
          <div className="rounded-[10px] bg-muted/55 border border-border divide-y divide-border overflow-hidden">
            <div className="px-4 py-3 flex items-center justify-between gap-4 text-[13px]">
              <span className="text-muted-foreground shrink-0">
                {t('当前站点标识 (SiteId)', 'Site ID')}
              </span>
              <span className="font-semibold font-num text-foreground">{activeSite.siteId}</span>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-4 text-[13px]">
              <span className="text-muted-foreground shrink-0">{t('认证中心', 'Issuer')}</span>
              <span className="flex items-center gap-1.5 min-w-0">
                <span className="font-num text-foreground truncate">{activeSite.issuerUrl}</span>
                <button
                  type="button"
                  aria-label={t('复制认证中心地址', 'Copy issuer URL')}
                  title={t('复制认证中心地址', 'Copy issuer URL')}
                  onClick={() => handleCopy('issuer', activeSite.issuerUrl)}
                  className="w-6 h-6 rounded-[6px] inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-background/80 transition-colors shrink-0 cursor-pointer"
                >
                  {copiedKey === 'issuer' ? (
                    <Check className="w-3.5 h-3.5 text-jewel-emerald" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </span>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-4 text-[13px]">
              <span className="text-muted-foreground shrink-0">{t('客户端 ID', 'Client ID')}</span>
              <span className="font-num text-foreground">{activeSite.clientId}</span>
            </div>
          </div>

          {/* Primary Single Focal CTA */}
          <div className="space-y-3">
            <Button
              type="button"
              variant="default"
              disabled={authPhase !== 'idle'}
              onClick={handleFlareIamLogin}
              className="w-full h-11 rounded-[9px] text-[13.5px] font-medium gap-2"
            >
              {authPhase === 'idle' ? (
                <>
                  <Login className="w-[16px] h-[16px] shrink-0" />
                  <span>{t('使用 Flare IAM 登录', 'Sign in with Flare IAM')}</span>
                </>
              ) : authPhase === 'pkce' ? (
                <>
                  <Lock className="w-[15px] h-[15px] shrink-0" />
                  <span>{t('正在进行 PKCE 鉴权…', 'Verifying PKCE…')}</span>
                </>
              ) : (
                <>
                  <ShieldCheck weight="Filled" className="w-[15px] h-[15px] shrink-0" />
                  <span>
                    {t(`正在进入站点 ${activeSite.siteId}…`, `Entering Site ${activeSite.siteId}…`)}
                  </span>
                </>
              )}
            </Button>

            {/* Collapsible OIDC Parameters */}
            <div>
              <button
                type="button"
                aria-expanded={oidcDetailsOpen}
                onClick={() => setOidcDetailsOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <ChevronRight
                  className={cn(
                    'w-3.5 h-3.5 transition-transform duration-150',
                    oidcDetailsOpen && 'rotate-90'
                  )}
                />
                <span>{t('OIDC 授权参数', 'OIDC Parameters')}</span>
              </button>

              <AnimatePresence initial={false}>
                {oidcDetailsOpen && (
                  <motion.div
                    key="oidc-diag"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.16, ease: EASE_QUINT }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2.5 pt-2.5 border-t border-border space-y-1.5 text-[11.5px]">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">Grant</span>
                        <span className="font-num text-foreground/85">authorization_code · S256</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">Scope</span>
                        <span className="font-num text-foreground/85 truncate">{activeSite.scope}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">Callback</span>
                        <span className="font-num text-foreground/85 truncate">
                          {activeSite.redirectUri}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.section>

        {/* Quiet Single-Line Footer */}
        <footer className="flex items-center justify-between text-[11.5px] text-muted-foreground">
          <span>WAC-IIoT</span>
          <span className="font-num">PKCE · S256</span>
        </footer>
      </main>
    </div>
  );
}
