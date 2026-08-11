import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import {
  User, SlidersHorizontal, Bell, Shield, Database,
  Camera, Check, Eye, EyeOff, Search, X, Globe,
  Download, Trash2, LogOut, ChevronRight, AlertTriangle,
  Smartphone, Monitor, Clock, Lock, CheckCircle2, Loader2,
  RefreshCw, FileText, HardDrive, Wand2,
} from 'lucide-react';
import { supabase } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';
import { useCurrency, CURRENCIES, ALL_CURRENCIES, Currency, NotifSettings, DEFAULT_NOTIF_SETTINGS } from '../context/CurrencyContext';
import { useFinance } from '../context/FinanceContext';
import { useBudget } from '../context/BudgetContext';
import { useGoals } from '../context/GoalsContext';
import { api } from '../utils/api';

/* ── Types ───────────────────────────────────────────────────────── */
type Tab = 'account' | 'preferences' | 'notifications' | 'security' | 'data';

/* ── Preset avatars ──────────────────────────────────────────────── */
const PRESET_AVATARS = [
  { id: 1, url: 'https://images.unsplash.com/photo-1689600944138-da3b150d9cb8?w=200&q=80' },
  { id: 2, url: 'https://images.unsplash.com/photo-1576558656222-ba66febe3dec?w=200&q=80' },
  { id: 3, url: 'https://images.unsplash.com/photo-1672390933634-6ccb1da5fa40?w=200&q=80' },
  { id: 4, url: 'https://images.unsplash.com/photo-1775036422860-53d6582d510d?w=200&q=80' },
  { id: 5, url: 'https://images.unsplash.com/photo-1771894431319-7eb49cda5adb?w=200&q=80' },
  { id: 6, url: 'https://images.unsplash.com/photo-1582657233895-0f37a3f150c0?w=200&q=80' },
  { id: 7, url: 'https://images.unsplash.com/photo-1618590067690-2db34a87750a?w=200&q=80' },
  { id: 8, url: 'https://images.unsplash.com/photo-1738566061505-556830f8b8f5?w=200&q=80' },
];

/* ── Helper: resize image via canvas ────────────────────────────── */
function resizeToDataUrl(file: File, size = 120): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      const s = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

/* ── Helper: download file ───────────────────────────────────────── */
function downloadBlob(content: string, filename: string, mime = 'text/csv') {
  const blob = new Blob([content], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/* ── Helper: detect browser/OS ──────────────────────────────────── */
function getBrowserInfo() {
  const ua = navigator.userAgent;
  const browser =
    ua.includes('Edg')    ? 'Edge'    :
    ua.includes('Firefox')? 'Firefox' :
    ua.includes('Chrome') ? 'Chrome'  :
    ua.includes('Safari') ? 'Safari'  : 'Browser';
  const os =
    ua.includes('Windows') ? 'Windows' :
    ua.includes('Mac')     ? 'macOS'   :
    ua.includes('Android') ? 'Android' :
    ua.includes('iPhone') || ua.includes('iPad') ? 'iOS' :
    ua.includes('Linux')   ? 'Linux'   : 'Device';
  return { browser, os };
}

/* ── Shared components ───────────────────────────────────────────── */
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex w-11 h-6 rounded-full transition-colors duration-200 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-[#6900FD]/30
                  ${checked ? 'bg-[#6900FD]' : 'bg-slate-200'}`}
    >
      <motion.span
        animate={{ x: checked ? 20 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
      />
    </button>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.04)] p-6 ${className}`}>
      {children}
    </div>
  );
}

function CardHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-5 pb-4 border-b border-slate-100">
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-0.5">{description}</p>}
    </div>
  );
}

function SaveBtn({ loading, onClick, label = 'Save Changes' }: { loading?: boolean; onClick?: () => void; label?: string }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
      type={onClick ? 'button' : 'submit'}
      onClick={onClick}
      disabled={loading}
      className="flex items-center gap-2 px-6 py-2.5 bg-[#6900FD] hover:bg-[#5B00DB] text-white
                 text-sm font-semibold rounded-full shadow-lg shadow-purple-500/20 transition-all disabled:opacity-60"
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
      {label}
    </motion.button>
  );
}

function InputField({
  label, value, onChange, type = 'text', readOnly, rightSlot, placeholder,
}: {
  label: string; value: string; onChange?: (v: string) => void;
  type?: string; readOnly?: boolean; rightSlot?: React.ReactNode; placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  const inputType = type === 'password' ? (show ? 'text' : 'password') : type;
  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={inputType}
          value={value}
          readOnly={readOnly}
          placeholder={placeholder}
          onChange={e => onChange?.(e.target.value)}
          className={`w-full px-4 py-3 rounded-xl border text-sm transition-all
                      ${readOnly
                        ? 'bg-slate-50 border-slate-200 text-slate-500 cursor-default'
                        : 'bg-white border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD]'
                      } ${type === 'password' ? 'pr-10' : ''}`}
        />
        {type === 'password' && (
          <button type="button" onClick={() => setShow(s => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
        {rightSlot && <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightSlot}</div>}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   TAB 1 — ACCOUNT
══════════════════════════════════════════════════════════════════ */
function AccountTab() {
  const { user } = useAuth();
  const { avatarUrl, setAvatarUrl } = useCurrency();

  const [name,        setName]        = useState(user?.user_metadata?.name ?? '');
  const [preview,     setPreview]     = useState<string | null>(avatarUrl);
  const [saving,      setSaving]      = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const email       = user?.email ?? '';
  const createdAt   = user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—';
  const userInitial = name.charAt(0).toUpperCase() || email.charAt(0).toUpperCase();

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeToDataUrl(file);
      setPreview(dataUrl);
    } catch { toast.error('Could not process image'); }
  };

  const handlePreset = (url: string) => setPreview(url);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updates: any = {};
      if (name !== user?.user_metadata?.name) updates.data = { name };
      if (Object.keys(updates).length > 0) {
        const { error } = await supabase.auth.updateUser(updates);
        if (error) throw error;
      }
      if (preview !== avatarUrl) await setAvatarUrl(preview);
      toast.success('Profile updated successfully.');
    } catch (err: any) {
      toast.error(`Failed to save: ${err.message}`);
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">
      {/* Avatar */}
      <Card>
        <CardHeader title="Profile Picture" description="Choose a preset or upload your own photo." />
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 mb-5">
          {/* Current avatar */}
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-full overflow-hidden ring-2 ring-purple-200 bg-purple-50 flex items-center justify-center">
              {preview ? (
                <img src={preview} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-bold text-[#6900FD]">{userInitial}</span>
              )}
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-7 h-7 bg-[#6900FD] rounded-full flex items-center justify-center shadow-md hover:bg-[#5B00DB] transition-colors"
            >
              <Camera className="w-3.5 h-3.5 text-white" />
            </button>
          </div>

          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-700 mb-2">Upload a photo</p>
            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-dashed border-slate-300
                         text-sm text-slate-500 hover:border-[#6900FD] hover:text-[#6900FD] hover:bg-purple-50 transition-all"
            >
              <Camera className="w-4 h-4" /> Upload Photo
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
            {preview && (
              <button onClick={() => setPreview(null)} className="mt-2 text-xs text-rose-500 hover:underline flex items-center gap-1">
                <X className="w-3 h-3" /> Remove photo
              </button>
            )}
          </div>
        </div>

        {/* Preset grid */}
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Or choose a preset</p>
        <div className="grid grid-cols-8 gap-2">
          {PRESET_AVATARS.map(a => (
            <button key={a.id} onClick={() => handlePreset(a.url)}
              className={`aspect-square rounded-xl overflow-hidden ring-2 transition-all hover:scale-105
                          ${preview === a.url ? 'ring-[#6900FD] ring-offset-1' : 'ring-transparent'}`}>
              <img src={a.url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </Card>

      {/* Personal info */}
      <Card>
        <CardHeader title="Personal Information" />
        <div className="space-y-4">
          <InputField label="Full Name" value={name} onChange={setName} placeholder="Enter your name" />
          <InputField
            label="Email Address"
            value={email}
            readOnly
            rightSlot={
              <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" /> Verified
              </span>
            }
          />
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Account Created</label>
            <p className="flex items-center gap-2 text-sm text-slate-500 px-4 py-3 bg-slate-50 rounded-xl border border-slate-200">
              <Clock className="w-4 h-4 text-slate-400" /> {createdAt}
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <SaveBtn loading={saving} onClick={handleSave} />
        </div>
      </Card>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   TAB 2 — PREFERENCES
══════════════════════════════════════════════════════════════════ */
function CurrencyPickerInline({
  current, onSelect,
}: { current: Currency; onSelect: (c: Currency) => void }) {
  const [query, setQuery] = useState('');
  const [open,  setOpen]  = useState(false);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_CURRENCIES;
    return ALL_CURRENCIES.filter(c => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="space-y-3">
      {/* Featured cards */}
      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
        {CURRENCIES.map(c => {
          const sel = current.code === c.code;
          return (
            <motion.button key={c.code} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(c)}
              className={`flex flex-col items-center gap-1 py-3 px-1 rounded-xl border-2 transition-colors text-center
                          ${sel ? 'border-[#6900FD] bg-purple-50' : 'border-slate-100 bg-white hover:border-purple-200'}`}>
              <span className="text-2xl">{c.flag}</span>
              <span className={`text-sm font-black ${sel ? 'text-[#6900FD]' : 'text-slate-700'}`}>{c.symbol}</span>
              <span className={`text-[10px] font-bold ${sel ? 'text-[#6900FD]' : 'text-slate-500'}`}>{c.code}</span>
              {sel && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                  className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#6900FD] flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                </motion.div>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* More currencies */}
      <button onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-slate-200
                   text-sm text-slate-500 hover:border-[#6900FD]/50 hover:text-[#6900FD] hover:bg-purple-50/40 transition-all">
        <Globe className="w-4 h-4" />
        {open ? 'Close' : 'More currencies'} · {current.name} ({current.symbol}) selected
      </button>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-3 border-b border-slate-100 relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="text" placeholder="Search currencies..." value={query} onChange={e => setQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 rounded-lg border border-slate-200
                             focus:outline-none focus:border-[#6900FD] focus:ring-1 focus:ring-[#6900FD]/20" />
              </div>
              <div className="max-h-52 overflow-y-auto">
                {filtered.map(c => (
                  <button key={c.code} onClick={() => { onSelect(c); setOpen(false); setQuery(''); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 border-b border-slate-50 last:border-0 transition-colors text-left
                                ${current.code === c.code ? 'bg-purple-50' : 'hover:bg-slate-50'}`}>
                    <span className="text-xl w-7 flex-shrink-0">{c.flag}</span>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-bold text-slate-800">{c.code}</span>
                      <span className="text-xs text-slate-400 ml-2">{c.name}</span>
                    </div>
                    {current.code === c.code && <Check className="w-4 h-4 text-[#6900FD] flex-shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PreferencesTab() {
  const { currency, setCurrency, monthlyBudget, setMonthlyBudget, monthlySavingsGoal, setMonthlySavingsGoal } = useCurrency();
  const [pendingCurrency, setPendingCurrency] = useState(currency);
  const [budget,  setBudget]  = useState(monthlyBudget  > 0 ? String(monthlyBudget)  : '');
  const [savings, setSavings] = useState(monthlySavingsGoal > 0 ? String(monthlySavingsGoal) : '');
  const [saving,  setSaving]  = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setCurrency(pendingCurrency);
      if (parseFloat(budget) > 0)  await setMonthlyBudget(parseFloat(budget));
      if (parseFloat(savings) > 0) await setMonthlySavingsGoal(parseFloat(savings));
      toast.success('Preferences updated.');
    } catch { toast.error('Failed to save preferences.'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Currency" description="Choose how amounts display across FinWise. No conversion is applied." />
        <CurrencyPickerInline current={pendingCurrency} onSelect={setPendingCurrency} />
      </Card>

      <Card>
        <CardHeader title="Financial Goals" description="These targets power your budget insights and spending analysis." />
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Monthly Budget Goal
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold select-none text-sm">{pendingCurrency.symbol}</span>
              <input type="number" min="0" value={budget} onChange={e => setBudget(e.target.value)} placeholder="e.g. 20000"
                className="w-full pl-8 pr-4 py-3 rounded-xl border border-slate-200 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all" />
            </div>
            <p className="text-xs text-slate-400 mt-1">Used for budget planning and spending insights</p>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Monthly Savings Goal
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold select-none text-sm">{pendingCurrency.symbol}</span>
              <input type="number" min="0" value={savings} onChange={e => setSavings(e.target.value)} placeholder="e.g. 5000"
                className="w-full pl-8 pr-4 py-3 rounded-xl border border-slate-200 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#6900FD]/20 focus:border-[#6900FD] transition-all" />
            </div>
            <p className="text-xs text-slate-400 mt-1">Used for goal recommendations and savings insights</p>
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <SaveBtn loading={saving} onClick={handleSave} />
        </div>
      </Card>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   TAB 3 — NOTIFICATIONS
══════════════════════════════════════════════════════════════════ */
interface NotifRow { key: keyof NotifSettings; label: string; description: string; examples: string[] }

const NOTIF_ROWS: NotifRow[] = [
  { key: 'budgetAlerts',       label: 'Budget Alerts',                description: 'Get alerted when approaching or exceeding a budget limit.',     examples: ['50% budget used', '90% budget used', '100% budget reached'] },
  { key: 'goalProgress',       label: 'Goal Progress Updates',         description: 'Celebrate milestones as you fund your savings goals.',          examples: ['Goal reached 50%', 'Goal completed 🎉', 'Goal behind schedule'] },
  { key: 'recurringReminders', label: 'Recurring Transaction Reminders', description: 'Be reminded when recurring transactions are logged.',          examples: ['Salary incoming', 'Subscription logged', 'Bill payment recorded'] },
  { key: 'monthlySummary',     label: 'Monthly Financial Summary',    description: 'Receive a summary of your finances each month.',                 examples: ['Your monthly report is ready'] },
  { key: 'productUpdates',     label: 'Product Updates',              description: 'Stay informed about new FinWise features and improvements.',     examples: ['New feature available'] },
];

function NotificationsTab() {
  const { notifSettings, setNotifSettings } = useCurrency();
  const [local,   setLocal]  = useState<NotifSettings>({ ...notifSettings });
  const [saving,  setSaving] = useState(false);

  const handleToggle = (key: keyof NotifSettings, val: boolean) => {
    setLocal(prev => ({ ...prev, [key]: val }));
  };

  const enableAll  = () => setLocal(Object.fromEntries(Object.keys(local).map(k => [k, true]))  as NotifSettings);
  const disableAll = () => setLocal(Object.fromEntries(Object.keys(local).map(k => [k, false])) as NotifSettings);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setNotifSettings(local);
      toast.success('Notification preferences saved.');
    } catch { toast.error('Failed to save.'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Notification Controls</h3>
            <p className="text-sm text-slate-500 mt-0.5">Choose which alerts you want to receive.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={enableAll}  className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#6900FD]/10 text-[#6900FD] hover:bg-[#6900FD]/20 transition-colors">Enable All</button>
            <button onClick={disableAll} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">Disable All</button>
          </div>
        </div>

        <div className="space-y-0.5">
          {NOTIF_ROWS.map((row, i) => (
            <motion.div
              key={row.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-start justify-between gap-4 py-4 border-b border-slate-50 last:border-0"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-800">{row.label}</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${local[row.key] ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                    {local[row.key] ? 'ON' : 'OFF'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{row.description}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {row.examples.map(ex => (
                    <span key={ex} className="text-[11px] text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-full">{ex}</span>
                  ))}
                </div>
              </div>
              <Toggle checked={local[row.key]} onChange={v => handleToggle(row.key, v)} />
            </motion.div>
          ))}
        </div>

        <div className="mt-5 flex justify-end">
          <SaveBtn loading={saving} onClick={handleSave} />
        </div>
      </Card>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   TAB 4 — SECURITY
══════════════════════════════════════════════════════════════════ */
function SecurityTab() {
  const { user, session, signOut } = useAuth();
  const [current, setCurrent] = useState('');
  const [next,    setNext]    = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const { browser, os } = useMemo(() => getBrowserInfo(), []);
  const lastLogin = session?.created_at
    ? new Date(session.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : 'Unknown';

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (next.length < 8)        { setPwError('Password must be at least 8 characters.'); return; }
    if (next !== confirm)        { setPwError('Passwords do not match.'); return; }

    setPwSaving(true);
    try {
      // Verify current password
      const { error: authErr } = await supabase.auth.signInWithPassword({ email: user!.email!, password: current });
      if (authErr) { setPwError('Current password is incorrect.'); return; }
      // Update password
      const { error: updateErr } = await supabase.auth.updateUser({ password: next });
      if (updateErr) throw updateErr;
      toast.success('Password changed successfully.');
      setCurrent(''); setNext(''); setConfirm('');
    } catch (err: any) {
      setPwError(err.message ?? 'Failed to change password.');
    } finally { setPwSaving(false); }
  };

  const handleLogoutAll = async () => {
    setLogoutLoading(true);
    try {
      await supabase.auth.signOut({ scope: 'others' as any });
      toast.success('All other sessions logged out.');
    } catch { toast.error('Failed to log out other sessions.'); }
    finally { setLogoutLoading(false); setShowLogoutModal(false); }
  };

  return (
    <div className="space-y-5">
      {/* Change password */}
      <Card>
        <CardHeader title="Change Password" description="Use a strong password with at least 8 characters." />
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <InputField label="Current Password" value={current} onChange={setCurrent} type="password" placeholder="••••••••" />
          <InputField label="New Password"     value={next}    onChange={setNext}    type="password" placeholder="Min. 8 characters" />
          <InputField label="Confirm Password" value={confirm} onChange={setConfirm} type="password" placeholder="Repeat new password" />
          {pwError && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex items-center gap-2 text-sm text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {pwError}
            </motion.p>
          )}
          <div className="flex justify-end">
            <SaveBtn loading={pwSaving} label="Change Password" />
          </div>
        </form>
      </Card>

      {/* Session info */}
      <Card>
        <CardHeader title="Active Session" description="Your current login session." />
        <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-[#6900FD] flex items-center justify-center flex-shrink-0">
            <Monitor className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-800">{browser} on {os}</p>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Last login: {lastLogin}
            </p>
          </div>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full flex-shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active
          </span>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-800">Logout All Devices</p>
            <p className="text-xs text-slate-500 mt-0.5">End all sessions except the current one.</p>
          </div>
          <button
            onClick={() => setShowLogoutModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Logout All
          </button>
        </div>
      </Card>

      {/* Logout-all confirmation modal */}
      <AnimatePresence>
        {showLogoutModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={e => { if (e.target === e.currentTarget) setShowLogoutModal(false); }}>
            <motion.div initial={{ scale: 0.92, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
              <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-rose-50 mx-auto mb-4">
                <LogOut className="w-6 h-6 text-rose-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900 text-center mb-2">Logout All Devices?</h3>
              <p className="text-sm text-slate-500 text-center mb-6">This will end all active sessions except the current one. You'll stay logged in on this device.</p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogoutModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
                <button onClick={handleLogoutAll} disabled={logoutLoading}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition-colors flex items-center justify-center gap-2">
                  {logoutLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                  Yes, Logout
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   TAB 5 — DATA & PRIVACY
══════════════════════════════════════════════════════════════════ */
function DataPrivacyTab() {
  const { user, signOut }       = useAuth();
  const { transactions }        = useFinance();
  const { budgets }             = useBudget();
  const { goals }               = useGoals();
  const { formatCurrency, currency, monthlyBudget, monthlySavingsGoal, notifSettings } = useCurrency();

  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);

  const exportCSV = useCallback((type: 'transactions' | 'budgets' | 'goals') => {
    setExporting(type);
    setTimeout(() => {
      if (type === 'transactions') {
        const header = ['Date', 'Type', 'Category', 'Description', 'Amount'];
        const rows = transactions.map(t => [
          t.date, t.type, t.category,
          `"${(t.description || '').replace(/"/g, '""')}"`,
          t.type === 'income' ? `+${t.amount}` : `-${t.amount}`,
        ]);
        downloadBlob([header, ...rows].map(r => r.join(',')).join('\n'), 'finwise-transactions.csv');
      } else if (type === 'budgets') {
        const header = ['Category', 'Limit', 'Period'];
        const rows = budgets.map(b => [b.category, b.limit, b.period]);
        downloadBlob([header, ...rows].map(r => r.join(',')).join('\n'), 'finwise-budgets.csv');
      } else {
        const header = ['Name', 'Target', 'Saved', 'Progress', 'Deadline'];
        const rows = goals.map(g => [
          `"${g.name}"`, g.targetAmount, g.savedAmount,
          `${Math.round((g.savedAmount / g.targetAmount) * 100)}%`,
          g.deadline ?? '—',
        ]);
        downloadBlob([header, ...rows].map(r => r.join(',')).join('\n'), 'finwise-goals.csv');
      }
      setExporting(null);
      toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} exported successfully.`);
    }, 600);
  }, [transactions, budgets, goals]);

  const downloadAllData = useCallback(() => {
    setExporting('all');
    setTimeout(() => {
      const data = {
        exportedAt:  new Date().toISOString(),
        preferences: { currency: currency.code, monthlyBudget, monthlySavingsGoal, notifSettings },
        transactions, budgets, goals,
      };
      downloadBlob(JSON.stringify(data, null, 2), 'finwise-data.json', 'application/json');
      setExporting(null);
      toast.success('Data package downloaded.');
    }, 600);
  }, [transactions, budgets, goals, currency, monthlyBudget, monthlySavingsGoal, notifSettings]);

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') return;
    setDeleteLoading(true);
    try {
      await api.delete('/delete-account');
      await signOut();
      toast.success('Account deleted.');
    } catch (err: any) {
      toast.error(`Failed to delete account: ${err.message}`);
    } finally { setDeleteLoading(false); setShowDeleteModal(false); }
  };

  const ExportBtn = ({ label, onClick, type }: { label: string; onClick: () => void; type: string }) => (
    <button onClick={onClick} disabled={!!exporting}
      className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700
                 hover:border-[#6900FD]/40 hover:text-[#6900FD] hover:bg-purple-50 transition-all disabled:opacity-50">
      {exporting === type ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
      {label}
    </button>
  );

  return (
    <div className="space-y-5">
      {/* Export */}
      <Card>
        <CardHeader title="Export Data" description="Download your financial data as CSV files." />
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-slate-700 mb-2">Export as CSV</p>
            <div className="flex flex-wrap gap-2">
              <ExportBtn label="Transactions" type="transactions" onClick={() => exportCSV('transactions')} />
              <ExportBtn label="Budgets"      type="budgets"      onClick={() => exportCSV('budgets')}      />
              <ExportBtn label="Goals"        type="goals"        onClick={() => exportCSV('goals')}        />
            </div>
            <p className="text-xs text-slate-400 mt-2">
              {transactions.length} transactions · {budgets.length} budgets · {goals.length} goals
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <p className="text-sm font-semibold text-slate-700 mb-1">Download My Data</p>
            <p className="text-xs text-slate-500 mb-3">Full data package as JSON — includes all transactions, goals, budgets, and preferences.</p>
            <button onClick={downloadAllData} disabled={!!exporting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold
                         hover:bg-slate-700 transition-colors disabled:opacity-50">
              {exporting === 'all' ? <Loader2 className="w-4 h-4 animate-spin" /> : <HardDrive className="w-4 h-4" />}
              Download Data Package
            </button>
          </div>
        </div>
      </Card>

      {/* Danger zone */}
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-rose-800">Danger Zone</h3>
            <p className="text-sm text-rose-600 mt-0.5">Irreversible actions that affect your account.</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-rose-200 p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-800">Delete Account</p>
            <p className="text-xs text-slate-500 mt-0.5">Permanently delete your account and all associated data. This cannot be undone.</p>
          </div>
          <button onClick={() => setShowDeleteModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors flex-shrink-0">
            <Trash2 className="w-4 h-4" /> Delete Account
          </button>
        </div>
      </div>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={e => { if (e.target === e.currentTarget) { setShowDeleteModal(false); setDeleteConfirm(''); } }}>
            <motion.div initial={{ scale: 0.92, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.92, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
              <div className="w-12 h-12 rounded-xl bg-rose-50 mx-auto mb-4 flex items-center justify-center">
                <Trash2 className="w-6 h-6 text-rose-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900 text-center mb-1">Delete Your Account?</h3>
              <p className="text-sm text-slate-500 text-center mb-4">
                This will permanently delete your account, all transactions, budgets, goals, and preferences.
                <span className="block font-semibold text-rose-600 mt-1">This action cannot be undone.</span>
              </p>
              <div className="mb-4">
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Type DELETE to confirm
                </label>
                <input type="text" value={deleteConfirm} onChange={e => setDeleteConfirm(e.target.value)}
                  placeholder="DELETE"
                  className="w-full px-4 py-3 rounded-xl border-2 border-rose-200 text-sm font-mono
                             focus:outline-none focus:border-rose-500 transition-colors" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => { setShowDeleteModal(false); setDeleteConfirm(''); }}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
                <button onClick={handleDeleteAccount} disabled={deleteConfirm !== 'DELETE' || deleteLoading}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-40 transition-colors flex items-center justify-center gap-2">
                  {deleteLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   MAIN SETTINGS PAGE
══════════════════════════════════════════════════════════════════ */
const NAV_ITEMS: { id: Tab; label: string; icon: React.ElementType; desc: string }[] = [
  { id: 'account',       label: 'Account',       icon: User,              desc: 'Profile & avatar'           },
  { id: 'preferences',   label: 'Preferences',   icon: SlidersHorizontal, desc: 'Currency & goals'           },
  { id: 'notifications', label: 'Notifications', icon: Bell,              desc: 'Alerts & updates'           },
  { id: 'security',      label: 'Security',       icon: Shield,            desc: 'Password & sessions'        },
  { id: 'data',          label: 'Data & Privacy', icon: Database,          desc: 'Export & account deletion'  },
];

export function Settings() {
  const [active, setActive] = useState<Tab>('account');

  return (
    <main className="max-w-5xl mx-auto px-4 md:px-6 py-8 animate-in fade-in duration-300">
      {/* Page header */}
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Settings</h1>
        <p className="text-slate-500 text-sm mt-0.5">Manage your account, preferences, and privacy.</p>
      </div>

      <div className="flex gap-6 items-start">
        {/* ── Desktop sidebar ── */}
        <nav className="hidden md:flex flex-col gap-1 w-52 flex-shrink-0 sticky top-24">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isSel = active === item.id;
            return (
              <motion.button
                key={item.id}
                whileHover={{ x: isSel ? 0 : 3 }}
                onClick={() => setActive(item.id)}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-left transition-colors
                            ${isSel ? 'bg-purple-100 text-[#6900FD]' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors
                                  ${isSel ? 'bg-[#6900FD] text-white' : 'bg-slate-100 text-slate-500'}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-tight">{item.label}</p>
                  <p className={`text-[11px] truncate ${isSel ? 'text-[#6900FD]/70' : 'text-slate-400'}`}>{item.desc}</p>
                </div>
                {isSel && <motion.div layoutId="sidebar-pill" className="absolute right-2 w-1 h-6 rounded-full bg-[#6900FD]" />}
              </motion.button>
            );
          })}
        </nav>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* ── Mobile tab bar ── */}
          <div className="md:hidden flex gap-1 overflow-x-auto pb-1 mb-5 -mx-4 px-4">
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isSel = active === item.id;
              return (
                <button key={item.id} onClick={() => setActive(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-all
                              ${isSel ? 'bg-[#6900FD] text-white shadow-md shadow-purple-500/20' : 'bg-white text-slate-600 border border-slate-200 hover:border-purple-300'}`}>
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* ── Tab content ── */}
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            >
              {active === 'account'       && <AccountTab />}
              {active === 'preferences'   && <PreferencesTab />}
              {active === 'notifications' && <NotificationsTab />}
              {active === 'security'      && <SecurityTab />}
              {active === 'data'          && <DataPrivacyTab />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}
