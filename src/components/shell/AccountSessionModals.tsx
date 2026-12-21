import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Copy,
  Globe,
  KeyRound,
  Lock,
  Logout,
  Moon,
  Profile,
  RefreshCcw,
  Settings,
  ShieldCheck,
  Sun,
  ThemeAuto,
} from '../primitives/Icons';
import { EntityOrb, ModalDialog } from '../primitives/CorePrimitives';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { cn } from '../../lib/utils';
import type { ThemeMode } from '../../utils/visualMetrics';

export interface UserAccountProfile {
  name: string;
  roleTitle: string;
  systemRole: string;
  email: string;
  phone: string;
  mfaDevice: string;
  alarmSoundEnabled: boolean;
  compactDensity: boolean;
}

export type AccountSettingsTab = 'profile' | 'security' | 'preferences';

interface ActiveSessionRow {
  id: string;
  device: string;
  location: string;
  ip: string;
  lastActive: string;
  current: boolean;
}

const INITIAL_SESSIONS: ActiveSessionRow[] = [
  {
    id: 'sess-current',
    device: 'Chrome 134 · macOS 15 运维终端',
    location: '上海 · 华东一期核心机房专线',
    ip: '10.20.1.48',
    lastActive: '当前会话 · 活跃',
    current: true,
  },
  {
    id: 'sess-pad',
    device: 'Safari · iPadOS 巡检平板',
    location: '上海 · 华东仓 A 巷道无线网段',
    ip: '10.20.12.209',
    lastActive: '42 分钟前',
    current: false,
  },
];

export function AccountSettingsModal({
  open,
  initialTab = 'profile',
  profile,
  onClose,
  onSaveProfile,
  onNotify,
}: {
  open: boolean;
  initialTab?: AccountSettingsTab;
  profile: UserAccountProfile;
  onClose: () => void;
  onSaveProfile: (next: UserAccountProfile) => void;
  onNotify: (msg: string) => void;
}) {
  const { theme, resolvedTheme, setTheme, locale, setLocale, t } = useAppPreferences();
  const [activeTab, setActiveTab] = useState<AccountSettingsTab>(initialTab);
  const [draft, setDraft] = useState<UserAccountProfile>(profile);
  const [sessions, setSessions] = useState<ActiveSessionRow[]>(INITIAL_SESSIONS);
  const [apiTokenSuffix, setApiTokenSuffix] = useState('9f4a8c');
  const [copiedToken, setCopiedToken] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setDraft(profile);
      setCopiedToken(false);
    }
  }, [open, initialTab, profile]);

  const handleSave = () => {
    const trimmedName = draft.name.trim() || profile.name;
    const trimmedRole = draft.roleTitle.trim() || profile.roleTitle;
    const trimmedEmail = draft.email.trim() || profile.email;
    onSaveProfile({
      ...draft,
      name: trimmedName,
      roleTitle: trimmedRole,
      email: trimmedEmail,
    });
    onNotify(t('已保存个人账号与工作台偏好设置', 'Account & workspace preferences saved'));
    onClose();
  };

  const handleCopyToken = () => {
    const maskedVal = `wac_pat_live_84b2...${apiTokenSuffix}`;
    navigator.clipboard?.writeText(maskedVal).catch(() => {});
    setCopiedToken(true);
    onNotify(t('已复制个人 CLI 访问凭证（脱敏标识）', 'Personal access token copied'));
    window.setTimeout(() => setCopiedToken(false), 1800);
  };

  const handleRotateToken = () => {
    const nextSuffix = Math.random().toString(16).slice(2, 8);
    setApiTokenSuffix(nextSuffix);
    onNotify(t('已轮换个人 API Token，旧凭证已即时吊销', 'Personal API token rotated'));
  };

  const handleRevokeSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    onNotify(t('已强制下线该远程巡检终端会话', 'Remote session revoked'));
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={t('账号与工作台设置', 'Account & Workspace Settings')}
      description={t(
        '管理个人运维身份、硬件 MFA 凭证、在线会话与界面偏好',
        'Manage identity, hardware MFA credentials, active sessions, and preferences'
      )}
      maxWidth="max-w-[560px]"
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {t('取消', 'Cancel')}
          </Button>
          <Button type="button" variant="default" size="sm" onClick={handleSave}>
            {t('保存更改', 'Save Changes')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Hairline Tab Switcher */}
        <div
          role="tablist"
          aria-label={t('账号设置分区', 'Account settings sections')}
          className="grid grid-cols-3 gap-1 p-1 rounded-[9px] bg-secondary/80 border border-border"
        >
          {(
            [
              { id: 'profile' as AccountSettingsTab, label: '个人资料', Icon: Profile },
              { id: 'security' as AccountSettingsTab, label: '安全与凭证', Icon: ShieldCheck },
              { id: 'preferences' as AccountSettingsTab, label: '工作台偏好', Icon: Settings },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={cn(
                  'h-8 rounded-[7px] px-2 inline-flex items-center justify-center gap-1.5 text-[12px] transition-all duration-150 cursor-pointer',
                  active
                    ? 'bg-background text-foreground font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon
                  weight={active ? 'Filled' : 'Outline'}
                  className={cn('w-3.5 h-3.5 shrink-0', active ? 'text-jewel-cobalt' : 'text-muted-foreground')}
                />
                <span className="truncate">{t(label)}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Profile */}
        {activeTab === 'profile' && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-3 p-3 rounded-[10px] bg-muted/40 border border-border">
              <EntityOrb preset="aurora" size="md" />
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-semibold text-foreground truncate">
                  {draft.name || profile.name}
                </div>
                <div className="text-[11.5px] text-muted-foreground truncate">
                  {draft.systemRole} · {draft.email}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-jewel-emerald-soft text-jewel-emerald border border-jewel-emerald/20 shrink-0">
                <ShieldCheck weight="Filled" className="w-3 h-3" />
                <span>MFA</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="account-name-input" className="block text-[11.5px] text-muted-foreground mb-1">
                  {t('显示姓名', 'Display Name')}
                </label>
                <Input
                  id="account-name-input"
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div>
                <label htmlFor="account-role-input" className="block text-[11.5px] text-muted-foreground mb-1">
                  {t('运维头衔', 'Job Title')}
                </label>
                <Input
                  id="account-role-input"
                  value={draft.roleTitle}
                  onChange={(e) => setDraft((prev) => ({ ...prev, roleTitle: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="account-email-input" className="block text-[11.5px] text-muted-foreground mb-1">
                  {t('工作邮箱', 'Work Email')}
                </label>
                <Input
                  id="account-email-input"
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
                  className="font-num"
                />
              </div>
              <div>
                <label htmlFor="account-phone-input" className="block text-[11.5px] text-muted-foreground mb-1">
                  {t('告警值守电话', 'On-Call Phone')}
                </label>
                <Input
                  id="account-phone-input"
                  value={draft.phone}
                  onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
                  className="font-num"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Security & Credentials */}
        {activeTab === 'security' && (
          <div className="space-y-3.5">
            <div className="p-3 rounded-[10px] border border-border bg-card flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-[8px] bg-jewel-emerald-soft text-jewel-emerald inline-flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium text-foreground">
                    {t('硬件 MFA 二次认证已启用', 'Hardware MFA Enabled')}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {draft.mfaDevice} · {t('用于 L2 双人反控复核签名', 'Used for L2 dual-approval signing')}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-medium text-jewel-emerald shrink-0">
                {t('已绑定', 'Bound')}
              </span>
            </div>

            <div className="p-3 rounded-[10px] border border-border bg-card space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[12px] font-medium text-foreground">
                  <KeyRound className="w-3.5 h-3.5 text-jewel-indigo" />
                  <span>{t('个人 CLI / API 访问令牌', 'Personal CLI / API Token')}</span>
                </span>
                <button
                  type="button"
                  onClick={handleRotateToken}
                  className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCcw className="w-3 h-3" />
                  <span>{t('轮换凭证', 'Rotate')}</span>
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 px-2.5 h-8 rounded-[7px] bg-muted/60 border border-border">
                <span className="text-[12px] font-num text-foreground/85 truncate">
                  wac_pat_live_84b2••••••••{apiTokenSuffix}
                </span>
                <button
                  type="button"
                  onClick={handleCopyToken}
                  className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedToken ? (
                    <>
                      <Check className="w-3 h-3 text-jewel-emerald" />
                      <span className="text-jewel-emerald">{t('已复制', 'Copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>{t('复制', 'Copy')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11.5px] font-medium text-muted-foreground">
                {t('已登录终端会话', 'Active Sessions')} ({sessions.length})
              </div>
              <div className="divide-y divide-border rounded-[10px] border border-border bg-card overflow-hidden">
                {sessions.map((s) => (
                  <div key={s.id} className="px-3 py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[12px] font-medium text-foreground truncate">
                        {s.device}
                      </div>
                      <div className="text-[11px] text-muted-foreground font-num truncate">
                        {s.ip} · {s.location} · {s.lastActive}
                      </div>
                    </div>
                    {s.current ? (
                      <span className="text-[11px] text-jewel-emerald shrink-0">
                        {t('本机', 'Current')}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRevokeSession(s.id)}
                        className="text-[11px] text-destructive hover:underline shrink-0 cursor-pointer"
                      >
                        {t('下线', 'Revoke')}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Preferences */}
        {activeTab === 'preferences' && (
          <div className="space-y-3.5">
            <div className="p-3 rounded-[10px] border border-border bg-card space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-foreground">{t('外观主题')}</span>
                <span className="text-[11px] text-muted-foreground">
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
                className="grid grid-cols-3 gap-1 p-1 rounded-[8px] bg-secondary/80 border border-border"
              >
                {(
                  [
                    { value: 'light' as ThemeMode, label: '日间模式', Icon: Sun, activeColor: 'text-jewel-amber' },
                    { value: 'dark' as ThemeMode, label: '夜间模式', Icon: Moon, activeColor: 'text-jewel-indigo' },
                    { value: 'system' as ThemeMode, label: '跟随系统', Icon: ThemeAuto, activeColor: 'text-foreground' },
                  ] as const
                ).map(({ value, label, Icon, activeColor }) => {
                  const selected = theme === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setTheme(value)}
                      className={cn(
                        'h-8 rounded-[6px] px-2 inline-flex items-center justify-center gap-1.5 text-[12px] transition-all duration-150 cursor-pointer',
                        selected
                          ? 'bg-background text-foreground font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <Icon
                        weight={selected ? 'Filled' : 'Outline'}
                        className={cn('w-3.5 h-3.5 shrink-0', selected ? activeColor : 'text-muted-foreground')}
                      />
                      <span>{t(label)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3 rounded-[10px] border border-border bg-card flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-jewel-indigo" />
                <div>
                  <div className="text-[12.5px] font-medium text-foreground">{t('界面语言')}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {t('即时切换全站导航与工程术语语言', 'Switch console language immediately')}
                  </div>
                </div>
              </div>
              <div className="inline-flex p-0.5 rounded-[7px] bg-secondary/80 border border-border">
                <button
                  type="button"
                  onClick={() => setLocale('zh-CN')}
                  className={cn(
                    'h-7 px-2.5 rounded-[5px] text-[11.5px] transition-colors cursor-pointer',
                    locale === 'zh-CN'
                      ? 'bg-background text-foreground font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  简体中文
                </button>
                <button
                  type="button"
                  onClick={() => setLocale('en-US')}
                  className={cn(
                    'h-7 px-2.5 rounded-[5px] text-[11.5px] transition-colors cursor-pointer',
                    locale === 'en-US'
                      ? 'bg-background text-foreground font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  English
                </button>
              </div>
            </div>

            <div className="divide-y divide-border rounded-[10px] border border-border bg-card overflow-hidden">
              <label className="px-3 py-2.5 flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-[12.5px] font-medium text-foreground">
                    {t('严重告警语音提示', 'Critical Alarm Audio Chime')}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {t('L2/L3 级别通道断连或安全锁止告警触发提示音', 'Play alert tone for L2/L3 critical alarms')}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.alarmSoundEnabled}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, alarmSoundEnabled: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#2563EB] cursor-pointer"
                />
              </label>

              <label className="px-3 py-2.5 flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-[12.5px] font-medium text-foreground">
                    {t('高密度工程列表模式', 'High-Density Engineering Tables')}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {t('适合大屏值守监控，减少列表行纵向留白', 'Compact table rows for monitoring walls')}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.compactDensity}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, compactDensity: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#2563EB] cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}

export function SignOutConfirmModal({
  open,
  profile,
  onClose,
  onConfirm,
}: {
  open: boolean;
  profile: UserAccountProfile;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t } = useAppPreferences();

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={t('退出当前登录会话', 'Sign Out of Active Session')}
      description={t(
        '退出后将注销本机硬件 MFA 鉴权令牌，返回安全登录门户',
        'Signing out will terminate your local hardware MFA session token'
      )}
      maxWidth="max-w-[420px]"
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {t('取消', 'Cancel')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={onConfirm}
            className="gap-1.5"
          >
            <Logout className="w-3.5 h-3.5" />
            <span>{t('确认退出登录', 'Sign Out')}</span>
          </Button>
        </>
      }
    >
      <div className="p-3 rounded-[10px] border border-border bg-muted/40 flex items-center gap-3">
        <EntityOrb preset="aurora" size="sm" />
        <div className="min-w-0">
          <div className="text-[12.5px] font-medium text-foreground truncate">
            {profile.name} · {profile.roleTitle}
          </div>
          <div className="text-[11.5px] text-muted-foreground font-num truncate">
            {profile.email}
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}

export function SignedOutGate({
  profile,
  onSignIn,
}: {
  profile: UserAccountProfile;
  onSignIn: (email: string) => void;
}) {
  const { theme, setTheme, locale, toggleLocale, t } = useAppPreferences();
  const [emailInput, setEmailInput] = useState(profile.email);
  const [mfaCode, setMfaCode] = useState('482 910');

  return (
    <div className="h-screen w-screen bg-background text-foreground flex flex-col justify-between p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-[7px] bg-primary text-primary-foreground inline-flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-[#38BDF8] via-[#60A5FA] to-[#A78BFA]" />
          </span>
          <span className="text-[13.5px] font-semibold tracking-tight">WAC-IIoT</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="icon-ghost"
            size="sm"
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
            aria-label={t('切换外观主题')}
            onClick={() =>
              setTheme(theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system')
            }
          >
            {theme === 'system' ? (
              <ThemeAuto className="w-[15px] h-[15px] text-foreground/80" />
            ) : theme === 'dark' ? (
              <Moon className="w-[15px] h-[15px] text-jewel-indigo" />
            ) : (
              <Sun className="w-[15px] h-[15px] text-jewel-amber" />
            )}
          </Button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[380px] mx-auto rounded-[14px] bg-card border border-border shadow-xs p-6 space-y-5"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-jewel-emerald-soft text-jewel-emerald text-[11px] font-medium">
            <ShieldCheck weight="Filled" className="w-3 h-3" />
            <span>{t('会话已安全注销', 'Session Signed Out Safely')}</span>
          </div>
          <h1 className="text-[18px] font-semibold tracking-tight text-foreground">
            {t('登录 WAC-IIoT 工业平台', 'Sign in to WAC-IIoT')}
          </h1>
          <p className="text-[12.5px] text-muted-foreground">
            {t(
              '请使用运维账号与硬件 MFA 动态口令重新进入两级空间控制台。',
              'Authenticate with your operator email and hardware MFA token.'
            )}
          </p>
        </div>

        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            onSignIn(emailInput.trim() || profile.email);
          }}
        >
          <div>
            <label htmlFor="signin-email" className="block text-[11.5px] text-muted-foreground mb-1">
              {t('运维账号邮箱', 'Operator Email')}
            </label>
            <Input
              id="signin-email"
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="font-num"
              required
            />
          </div>
          <div>
            <label htmlFor="signin-mfa" className="block text-[11.5px] text-muted-foreground mb-1">
              {t('硬件 MFA 动态令牌', 'Hardware MFA Code')}
            </label>
            <Input
              id="signin-mfa"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              className="font-num tracking-widest"
              required
            />
          </div>
          <Button type="submit" variant="default" className="w-full h-9">
            {t('重新登录工作台', 'Sign In Again')}
          </Button>
        </form>
      </motion.div>

      <div className="text-center text-[11px] text-muted-foreground font-num">
        WAC-IIoT · Minimalist Industrial Control Plane · Audit-Signed Session
      </div>
    </div>
  );
}
