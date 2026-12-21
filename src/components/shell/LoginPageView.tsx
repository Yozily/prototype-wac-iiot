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
import { EntityOrb } from '../primitives/CorePrimitives';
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
  issuerUrl: string;
  clientId: string;
  redirectUri: string;
  scope: string;
  spacesPreview: { nameZh: string; nameEn: string; orb: 'aurora' | 'nebula' | 'solar' | 'lagoon' }[];
}

export const OIDC_SITES: OidcSiteConfig[] = [
  {
    siteId: 'DG',
    siteNameZh: '东莞制造基地站点',
    siteNameEn: 'Dongguan Manufacturing Site',
    regionZh: '华南制造专网 · 10.30.0.0/16',
    regionEn: 'South China Industrial Net · 10.30.0.0/16',
    issuerUrl: 'http://localhost:10014',
    clientId: 'wac-iiot-web',
    redirectUri: 'http://localhost:3000/auth/callback',
    scope: 'openid profile wac.site.dg wac.spaces',
    spacesPreview: [
      { nameZh: '东莞二期 · 产线专网', nameEn: 'Dongguan P2 · Line Net', orb: 'nebula' },
      { nameZh: '华东仓 · 主空间', nameEn: 'East Hub · Primary', orb: 'aurora' },
      { nameZh: '公辅能源 · 计量空间', nameEn: 'Utilities · Metering', orb: 'lagoon' },
    ],
  },
  {
    siteId: 'EC',
    siteNameZh: '华东一期核心站点',
    siteNameEn: 'East China Core Site',
    regionZh: '华东履约专网 · 10.20.0.0/16',
    regionEn: 'East China Core Net · 10.20.0.0/16',
    issuerUrl: 'https://iam.ec.wac.internal',
    clientId: 'wac-iiot-web',
    redirectUri: 'https://console.ec.wac.internal/auth/callback',
    scope: 'openid profile wac.site.ec wac.spaces',
    spacesPreview: [
      { nameZh: '华东仓 · 主空间', nameEn: 'East Hub · Primary', orb: 'aurora' },
      { nameZh: '公辅能源 · 计量空间', nameEn: 'Utilities · Metering', orb: 'lagoon' },
      { nameZh: '外部集成商 · 调试沙箱', nameEn: 'Integrator · Sandbox', orb: 'solar' },
    ],
  },
  {
    siteId: 'SH-DMZ',
    siteNameZh: '上海集成联调沙箱站',
    siteNameEn: 'Shanghai DMZ Staging Site',
    regionZh: 'DMZ 外包隔离网段 · 10.90.0.0/16',
    regionEn: 'DMZ Staging Subnet · 10.90.0.0/16',
    issuerUrl: 'https://iam.dmz.wac.internal',
    clientId: 'wac-iiot-web-staging',
    redirectUri: 'https://staging.wac.internal/auth/callback',
    scope: 'openid profile wac.site.dmz',
    spacesPreview: [
      { nameZh: '外部集成商 · 调试沙箱', nameEn: 'Integrator · Sandbox', orb: 'solar' },
      { nameZh: '华东仓 · 主空间', nameEn: 'East Hub · Primary', orb: 'aurora' },
      { nameZh: '东莞二期 · 产线专网', nameEn: 'Dongguan P2 · Line Net', orb: 'nebula' },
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
    <div className="min-h-screen w-full bg-background text-foreground grid grid-cols-1 lg:grid-cols-[1.08fr_1fr]">
      {/* === LEFT ARCHITECTURAL BRAND & OIDC TOPOLOGY STAGE === */}
      <aside className="relative hidden lg:flex flex-col justify-between p-10 xl:p-14 bg-sidebar border-r border-border overflow-hidden">
        {/* Quiet Architectural Coordinate Dot Field (3.5% ink) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.42] dark:opacity-[0.22]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, var(--border) 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Top Single-Line Brand Mark */}
        <div className="relative z-10 flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-[8px] bg-primary text-primary-foreground inline-flex items-center justify-center shrink-0">
            <span className="w-3 h-3 rounded-full bg-gradient-to-tr from-[#38BDF8] via-[#60A5FA] to-[#A78BFA]" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-foreground whitespace-nowrap">
            WAC-IIoT
          </span>
        </div>

        {/* Center Editorial Story + Live Site-Linked OIDC Architecture Diagram */}
        <div className="relative z-10 max-w-[520px] space-y-8 my-auto py-8">
          <div className="space-y-3.5">
            <p className="text-[12.5px] font-medium text-muted-foreground tracking-normal">
              {t('工业物联网控制平面', 'Industrial IoT Control Plane')}
              <span aria-hidden="true" className="mx-2 text-border-hover">
                ·
              </span>
              <span>Flare IAM OIDC (PKCE)</span>
            </p>
            <h2 className="text-[30px] xl:text-[32px] leading-[1.24] font-semibold tracking-tight text-foreground [text-wrap:balance]">
              {t(
                '统一站点安全接入与多空间工业治理工作台',
                'Unified Site SSO & Multi-Space Industrial Control Plane'
              )}
            </h2>
            <p className="text-[13.5px] leading-[1.7] text-muted-foreground max-w-[460px]">
              {t(
                '通过中心化 OIDC (PKCE) 零口令鉴权进入对应工业站点，统一治理隔离项目空间、1:1 专有采集通道与 L2 双人反控审批闭环。',
                'Enter your industrial deployment site via zero-password OIDC (PKCE) SSO for isolated workspaces, conflict-free polling channels, and dual-approval control.'
              )}
            </p>
          </div>

          {/* Flat Single-Elevation Hairline Topology Diagram (Updates live when Site changes) */}
          <div className="pt-6 border-t border-border space-y-5">
            <div className="flex items-center justify-between text-[11.5px] text-muted-foreground">
              <span>{t('单点认证与空间路由链路', 'Authentication & Space Routing Path')}</span>
              <span className="font-num text-foreground/80">
                {locale === 'zh-CN' ? activeSite.regionZh : activeSite.regionEn}
              </span>
            </div>

            {/* 3-Node Horizontal Engineering Flow */}
            <div className="grid grid-cols-[1fr_28px_1fr_28px_1.15fr] items-center gap-0">
              {/* Node 1: Flare IAM */}
              <div className="rounded-[10px] bg-card border border-border px-3.5 py-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                  <Lock className="w-3.5 h-3.5 text-jewel-indigo shrink-0" />
                  <span className="truncate">Flare IAM</span>
                </div>
                <div className="text-[11px] font-num text-muted-foreground truncate">
                  PKCE · S256
                </div>
              </div>

              {/* Hairline Connector 1 */}
              <div className="flex items-center justify-center" aria-hidden="true">
                <div className="w-full h-px bg-border relative">
                  <span className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 border-t border-r border-muted-foreground/60 rotate-45" />
                </div>
              </div>

              {/* Node 2: Active Site Gateway */}
              <motion.div
                key={activeSite.siteId}
                initial={{ opacity: 0.65, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE_QUINT }}
                className="rounded-[10px] bg-card border border-border px-3.5 py-3 space-y-1"
              >
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                  <Server className="w-3.5 h-3.5 text-jewel-cobalt shrink-0" />
                  <span className="font-num truncate">Site · {activeSite.siteId}</span>
                </div>
                <div className="text-[11px] font-num text-muted-foreground truncate">
                  {activeSite.clientId}
                </div>
              </motion.div>

              {/* Hairline Connector 2 */}
              <div className="flex items-center justify-center" aria-hidden="true">
                <div className="w-full h-px bg-border relative">
                  <span className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 border-t border-r border-muted-foreground/60 rotate-45" />
                </div>
              </div>

              {/* Node 3: Authorized Spaces Preview */}
              <div className="rounded-[10px] bg-card border border-border px-3.5 py-2.5 space-y-1.5">
                {activeSite.spacesPreview.map((sp) => (
                  <div key={sp.nameZh} className="flex items-center gap-2 min-w-0">
                    <EntityOrb preset={sp.orb} size="xs" />
                    <span className="text-[11.5px] text-foreground/90 truncate">
                      {locale === 'zh-CN' ? sp.nameZh : sp.nameEn}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Quiet Unboxed Trust Metadata */}
        <div className="relative z-10 flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[12px] text-muted-foreground">
          <span>OIDC 2.0 + PKCE</span>
          <span aria-hidden="true">·</span>
          <span>{t('1:1 通道独占防冲突', '1:1 Exclusive Channel Guard')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('L2 双人反控审计闭环', 'L2 Dual-Approval Audit')}</span>
        </div>
      </aside>

      {/* === RIGHT AUTHENTICATION STAGE === */}
      <main className="relative flex flex-col justify-between px-6 py-6 sm:px-10 lg:px-14 bg-background">
        {/* Top Utility Row: Mobile Brand + Language & Unified Appearance Controls */}
        <header className="flex items-center justify-between lg:justify-end gap-3">
          <div className="flex lg:hidden items-center gap-2">
            <span className="w-6 h-6 rounded-[7px] bg-primary text-primary-foreground inline-flex items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-[#38BDF8] via-[#60A5FA] to-[#A78BFA]" />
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
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: EASE_QUINT }}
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

        {/* Centered Single-Elevation Auth Column (Direct Evolution of Flare IAM OIDC Reference) */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
          transition={{ duration: 0.26, ease: EASE_QUINT }}
          className="w-full max-w-[420px] mx-auto my-auto py-8 space-y-6"
        >
          {/* Interactive Site Selector (Honors [Server] 站点：DG from reference, upgraded to functional dropdown) */}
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
              <span className="text-muted-foreground text-[12px] truncate max-w-[150px]">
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
                  initial={{ opacity: 0, y: -4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.15, ease: EASE_QUINT }}
                  className="absolute left-0 top-[calc(100%+6px)] z-40 w-[300px] rounded-[10px] bg-popover border border-border shadow-md p-1 space-y-0.5"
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
                          <div className="flex items-center gap-1.5 text-[12.5px] font-medium">
                            <span className="font-num font-semibold">{site.siteId}</span>
                            <span className="text-muted-foreground font-normal truncate">
                              {locale === 'zh-CN' ? site.siteNameZh : site.siteNameEn}
                            </span>
                          </div>
                          <div className="text-[11px] font-num text-muted-foreground truncate mt-0.5">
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

          {/* Heading & Description (Exact Domain Copy from Reference) */}
          <div className="space-y-2">
            <h1 className="text-[26px] leading-[1.25] font-semibold tracking-tight text-foreground">
              {t('登录 WAC IIoT 控制台', 'Sign in to WAC IIoT Console')}
            </h1>
            <p className="text-[13.5px] leading-[1.6] text-muted-foreground">
              {t(
                '通过 Flare IAM OIDC (PKCE) 安全认证进入站点与管理空间。',
                'Authenticate via Flare IAM OIDC (PKCE) to access your site and managed spaces.'
              )}
            </p>
          </div>

          {/* Quiet Session Sign-Out Confirmation Notice (only after explicit logout) */}
          {justSignedOut && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-[9px] bg-jewel-emerald-soft/70 border border-jewel-emerald/20 text-[12px] text-jewel-emerald">
              <ShieldCheck weight="Filled" className="w-3.5 h-3.5 shrink-0" />
              <span>
                {t(
                  '已安全注销本地 OIDC 会话，可随时通过 Flare IAM 重新登录。',
                  'Local OIDC session signed out safely. You may sign back in anytime.'
                )}
              </span>
            </div>
          )}

          {/* Hairline OIDC Metadata Ledger (Flat single-elevation surface, crisp tabular alignment) */}
          <div className="rounded-[12px] bg-muted/55 border border-border divide-y divide-border overflow-hidden">
            <div className="px-4 py-3 flex items-center justify-between gap-4 text-[13px]">
              <span className="text-muted-foreground shrink-0">
                {t('当前站点标识 (SiteId)', 'Current Site ID')}
              </span>
              <span className="font-semibold font-num text-foreground">{activeSite.siteId}</span>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-4 text-[13px]">
              <span className="text-muted-foreground shrink-0">{t('认证中心', 'Identity Issuer')}</span>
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
              className="w-full h-11 rounded-[10px] text-[13.5px] font-medium gap-2"
            >
              {authPhase === 'idle' ? (
                <>
                  <Login className="w-[16px] h-[16px] shrink-0" />
                  <span>{t('使用 Flare IAM 登录', 'Sign in with Flare IAM')}</span>
                </>
              ) : authPhase === 'pkce' ? (
                <>
                  <Lock className="w-[15px] h-[15px] shrink-0" />
                  <span>{t('正在发起 OIDC (PKCE) 安全校验…', 'Initiating OIDC (PKCE) handshake…')}</span>
                </>
              ) : (
                <>
                  <ShieldCheck weight="Filled" className="w-[15px] h-[15px] shrink-0" />
                  <span>
                    {t(
                      `认证通过，正在进入站点 ${activeSite.siteId}…`,
                      `Verified, entering Site ${activeSite.siteId}…`
                    )}
                  </span>
                </>
              )}
            </Button>

            {/* Collapsible OIDC PKCE Technical Diagnostics (Hidden by default to keep surface pure) */}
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
                <span>{t('查看 OIDC 授权参数', 'View OIDC authorization parameters')}</span>
              </button>

              <AnimatePresence initial={false}>
                {oidcDetailsOpen && (
                  <motion.div
                    key="oidc-diag"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: EASE_QUINT }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2.5 pt-2.5 border-t border-border space-y-1.5 text-[11.5px]">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">Grant / Challenge</span>
                        <span className="font-num text-foreground/85">authorization_code · S256</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">Scope</span>
                        <span className="font-num text-foreground/85 truncate">{activeSite.scope}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">Redirect URI</span>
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
          <span>WAC-IIoT Console</span>
          <span className="font-num">Flare IAM · OIDC PKCE</span>
        </footer>
      </main>
    </div>
  );
}
