import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../utils/api';

/* ── Currency definitions ────────────────────────────────────────── */
export interface Currency {
  code:          string;
  symbol:        string;
  name:          string;
  flag:          string;
  locale:        string;
  budgetOptions: number[];
}

export const CURRENCIES: Currency[] = [
  { code: 'INR', symbol: '₹',  name: 'Indian Rupee',      flag: '🇮🇳', locale: 'en-IN', budgetOptions: [10000, 20000, 50000, 100000] },
  { code: 'USD', symbol: '$',  name: 'US Dollar',          flag: '🇺🇸', locale: 'en-US', budgetOptions: [1000, 2000, 5000, 10000]     },
  { code: 'EUR', symbol: '€',  name: 'Euro',               flag: '🇪🇺', locale: 'de-DE', budgetOptions: [1000, 2000, 5000, 10000]     },
  { code: 'GBP', symbol: '£',  name: 'British Pound',      flag: '🇬🇧', locale: 'en-GB', budgetOptions: [1000, 2000, 5000, 10000]     },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar',    flag: '🇨🇦', locale: 'en-CA', budgetOptions: [1000, 2000, 5000, 10000]     },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar',  flag: '🇦🇺', locale: 'en-AU', budgetOptions: [1000, 2000, 5000, 10000]     },
  { code: 'JPY', symbol: '¥',  name: 'Japanese Yen',       flag: '🇯🇵', locale: 'ja-JP', budgetOptions: [50000, 100000, 200000, 500000] },
];

export const EXTENDED_CURRENCIES: Currency[] = [
  { code: 'SGD', symbol: 'S$',  name: 'Singapore Dollar',     flag: '🇸🇬', locale: 'en-SG', budgetOptions: [1000, 2000, 5000, 10000]    },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar',     flag: '🇭🇰', locale: 'zh-HK', budgetOptions: [5000, 10000, 20000, 50000]   },
  { code: 'CHF', symbol: 'Fr.', name: 'Swiss Franc',          flag: '🇨🇭', locale: 'de-CH', budgetOptions: [1000, 2000, 5000, 10000]    },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar',   flag: '🇳🇿', locale: 'en-NZ', budgetOptions: [1000, 2000, 5000, 10000]    },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham',           flag: '🇦🇪', locale: 'ar-AE', budgetOptions: [2000, 5000, 10000, 20000]   },
  { code: 'SAR', symbol: '﷼',  name: 'Saudi Riyal',          flag: '🇸🇦', locale: 'ar-SA', budgetOptions: [2000, 5000, 10000, 20000]   },
  { code: 'SEK', symbol: 'kr',  name: 'Swedish Krona',        flag: '🇸🇪', locale: 'sv-SE', budgetOptions: [5000, 10000, 20000, 50000]  },
  { code: 'NOK', symbol: 'kr',  name: 'Norwegian Krone',      flag: '🇳🇴', locale: 'nb-NO', budgetOptions: [5000, 10000, 20000, 50000]  },
  { code: 'DKK', symbol: 'kr.', name: 'Danish Krone',         flag: '🇩🇰', locale: 'da-DK', budgetOptions: [5000, 10000, 20000, 50000]  },
  { code: 'ZAR', symbol: 'R',   name: 'South African Rand',   flag: '🇿🇦', locale: 'en-ZA', budgetOptions: [5000, 10000, 20000, 50000]  },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso',         flag: '🇲🇽', locale: 'es-MX', budgetOptions: [5000, 10000, 20000, 50000]  },
  { code: 'BRL', symbol: 'R$',  name: 'Brazilian Real',       flag: '🇧🇷', locale: 'pt-BR', budgetOptions: [2000, 5000, 10000, 20000]   },
  { code: 'CNY', symbol: '¥',   name: 'Chinese Yuan',         flag: '🇨🇳', locale: 'zh-CN', budgetOptions: [2000, 5000, 10000, 20000]   },
  { code: 'KRW', symbol: '₩',   name: 'South Korean Won',     flag: '🇰🇷', locale: 'ko-KR', budgetOptions: [500000, 1000000, 2000000, 5000000] },
  { code: 'IDR', symbol: 'Rp',  name: 'Indonesian Rupiah',    flag: '🇮🇩', locale: 'id-ID', budgetOptions: [1000000, 2000000, 5000000, 10000000] },
  { code: 'MYR', symbol: 'RM',  name: 'Malaysian Ringgit',    flag: '🇲🇾', locale: 'ms-MY', budgetOptions: [2000, 5000, 10000, 20000]   },
  { code: 'THB', symbol: '฿',   name: 'Thai Baht',            flag: '🇹🇭', locale: 'th-TH', budgetOptions: [10000, 20000, 50000, 100000] },
  { code: 'PHP', symbol: '₱',   name: 'Philippine Peso',      flag: '🇵🇭', locale: 'en-PH', budgetOptions: [10000, 20000, 50000, 100000] },
  { code: 'PKR', symbol: '₨',   name: 'Pakistani Rupee',      flag: '🇵🇰', locale: 'ur-PK', budgetOptions: [50000, 100000, 200000, 500000] },
  { code: 'BDT', symbol: '৳',   name: 'Bangladeshi Taka',     flag: '🇧🇩', locale: 'bn-BD', budgetOptions: [20000, 50000, 100000, 200000] },
  { code: 'PLN', symbol: 'zł',  name: 'Polish Złoty',         flag: '🇵🇱', locale: 'pl-PL', budgetOptions: [2000, 5000, 10000, 20000]   },
  { code: 'CZK', symbol: 'Kč',  name: 'Czech Koruna',         flag: '🇨🇿', locale: 'cs-CZ', budgetOptions: [10000, 20000, 50000, 100000] },
  { code: 'HUF', symbol: 'Ft',  name: 'Hungarian Forint',     flag: '🇭🇺', locale: 'hu-HU', budgetOptions: [100000, 200000, 500000, 1000000] },
  { code: 'TRY', symbol: '₺',   name: 'Turkish Lira',         flag: '🇹🇷', locale: 'tr-TR', budgetOptions: [5000, 10000, 20000, 50000]  },
  { code: 'EGP', symbol: 'E£',  name: 'Egyptian Pound',       flag: '🇪🇬', locale: 'ar-EG', budgetOptions: [5000, 10000, 20000, 50000]  },
  { code: 'NGN', symbol: '₦',   name: 'Nigerian Naira',       flag: '🇳🇬', locale: 'en-NG', budgetOptions: [50000, 100000, 200000, 500000] },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling',      flag: '🇰🇪', locale: 'sw-KE', budgetOptions: [20000, 50000, 100000, 200000] },
  { code: 'GHS', symbol: 'GH₵', name: 'Ghanaian Cedi',        flag: '🇬🇭', locale: 'en-GH', budgetOptions: [2000, 5000, 10000, 20000]   },
];

export const ALL_CURRENCIES: Currency[] = [...CURRENCIES, ...EXTENDED_CURRENCIES];

const DEFAULT_CURRENCY = CURRENCIES[0];

/* ── Notification settings ───────────────────────────────────────── */
export interface NotifSettings {
  budgetAlerts:       boolean;
  goalProgress:       boolean;
  recurringReminders: boolean;
  monthlySummary:     boolean;
  productUpdates:     boolean;
}

export const DEFAULT_NOTIF_SETTINGS: NotifSettings = {
  budgetAlerts:       true,
  goalProgress:       true,
  recurringReminders: true,
  monthlySummary:     true,
  productUpdates:     false,
};

/* ── Local-storage helpers ───────────────────────────────────────── */
function lsKey(userId: string) { return `finwise_prefs_${userId}`; }

function readLocal(userId: string) {
  try {
    const raw = localStorage.getItem(lsKey(userId));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch { return null; }
}

function writeLocal(userId: string, patch: Record<string, unknown>) {
  try {
    const existing = readLocal(userId) ?? {};
    localStorage.setItem(lsKey(userId), JSON.stringify({ ...existing, ...patch }));
  } catch {}
}

/* ── Context type ────────────────────────────────────────────────── */
interface CurrencyContextType {
  currency:             Currency;
  setCurrency:          (c: Currency) => Promise<void>;
  formatCurrency:       (n: number) => string;
  monthlyBudget:        number;
  setMonthlyBudget:     (amount: number) => Promise<void>;
  monthlySavingsGoal:   number;
  setMonthlySavingsGoal:(amount: number) => Promise<void>;
  notifSettings:        NotifSettings;
  setNotifSettings:     (s: NotifSettings) => Promise<void>;
  avatarUrl:            string | null;
  setAvatarUrl:         (url: string | null) => Promise<void>;
  onboardingCompleted:  boolean;
  completeOnboarding:   () => Promise<void>;
  prefsLoading:         boolean;
  setupDone:            boolean;
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency:             DEFAULT_CURRENCY,
  setCurrency:          async () => {},
  formatCurrency:       (n) => `₹${Math.round(n).toLocaleString('en-IN')}`,
  monthlyBudget:        0,
  setMonthlyBudget:     async () => {},
  monthlySavingsGoal:   0,
  setMonthlySavingsGoal:async () => {},
  notifSettings:        DEFAULT_NOTIF_SETTINGS,
  setNotifSettings:     async () => {},
  avatarUrl:            null,
  setAvatarUrl:         async () => {},
  onboardingCompleted:  false,
  completeOnboarding:   async () => {},
  prefsLoading:         true,
  setupDone:            false,
});

/* ── Provider ────────────────────────────────────────────────────── */
export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const [currency,              setCurrencyState]             = useState<Currency>(DEFAULT_CURRENCY);
  const [monthlyBudget,         setMonthlyBudgetState]         = useState(0);
  const [monthlySavingsGoal,    setMonthlySavingsGoalState]    = useState(0);
  const [notifSettings,         setNotifSettingsState]         = useState<NotifSettings>(DEFAULT_NOTIF_SETTINGS);
  const [avatarUrl,             setAvatarUrlState]             = useState<string | null>(null);
  const [onboardingCompleted,   setOnboardingCompletedState]   = useState(false);
  const [setupDone,             setSetupDone]                  = useState(false);
  const [prefsLoading,          setPrefsLoading]               = useState(true);

  useEffect(() => {
    if (authLoading) return;

    if (!userId) {
      setPrefsLoading(false);
      setSetupDone(false);
      setOnboardingCompletedState(false);
      setCurrencyState(DEFAULT_CURRENCY);
      setMonthlyBudgetState(0);
      setMonthlySavingsGoalState(0);
      setNotifSettingsState(DEFAULT_NOTIF_SETTINGS);
      setAvatarUrlState(null);
      return;
    }

    /* 1. Fast path — localStorage */
    const local = readLocal(userId);
    if (local?.currencyCode) {
      const found = ALL_CURRENCIES.find(c => c.code === local.currencyCode);
      if (found) { setCurrencyState(found); setSetupDone(true); }
      setPrefsLoading(false);
    }
    if (local?.monthlyBudget)       setMonthlyBudgetState(local.monthlyBudget);
    if (local?.monthlySavingsGoal)  setMonthlySavingsGoalState(local.monthlySavingsGoal);
    if (local?.notifSettings)       setNotifSettingsState({ ...DEFAULT_NOTIF_SETTINGS, ...local.notifSettings });
    if (local?.avatarUrl)           setAvatarUrlState(local.avatarUrl);
    if (local?.onboardingCompleted) setOnboardingCompletedState(true);

    /* 2. Sync from server */
    api.get('/preferences')
      .then((data: any) => {
        if (data?.currency?.code) {
          const found = ALL_CURRENCIES.find(c => c.code === data.currency.code);
          if (found) { setCurrencyState(found); setSetupDone(true); writeLocal(userId, { currencyCode: found.code }); }
        }
        if (data?.monthlyBudget)       setMonthlyBudgetState(data.monthlyBudget);
        if (data?.monthlySavingsGoal)  setMonthlySavingsGoalState(data.monthlySavingsGoal);
        if (data?.notifSettings)       setNotifSettingsState({ ...DEFAULT_NOTIF_SETTINGS, ...data.notifSettings });
        if (data?.avatarUrl !== undefined) setAvatarUrlState(data.avatarUrl);
        if (data?.onboardingCompleted) setOnboardingCompletedState(true);
      })
      .catch(() => {})
      .finally(() => setPrefsLoading(false));
  }, [userId, authLoading]);

  const setCurrency = useCallback(async (c: Currency) => {
    setCurrencyState(c); setSetupDone(true);
    if (userId) {
      writeLocal(userId, { currencyCode: c.code });
      await api.put('/preferences', { currency: { code: c.code, symbol: c.symbol, name: c.name } }).catch(console.error);
    }
  }, [userId]);

  const setMonthlyBudget = useCallback(async (amount: number) => {
    setMonthlyBudgetState(amount);
    if (userId) {
      writeLocal(userId, { monthlyBudget: amount });
      await api.put('/preferences', { monthlyBudget: amount }).catch(console.error);
    }
  }, [userId]);

  const setMonthlySavingsGoal = useCallback(async (amount: number) => {
    setMonthlySavingsGoalState(amount);
    if (userId) {
      writeLocal(userId, { monthlySavingsGoal: amount });
      await api.put('/preferences', { monthlySavingsGoal: amount }).catch(console.error);
    }
  }, [userId]);

  const setNotifSettings = useCallback(async (s: NotifSettings) => {
    setNotifSettingsState(s);
    if (userId) {
      writeLocal(userId, { notifSettings: s });
      await api.put('/preferences', { notifSettings: s }).catch(console.error);
    }
  }, [userId]);

  const setAvatarUrl = useCallback(async (url: string | null) => {
    setAvatarUrlState(url);
    if (userId) {
      writeLocal(userId, { avatarUrl: url });
      await api.put('/preferences', { avatarUrl: url }).catch(console.error);
    }
  }, [userId]);

  const completeOnboarding = useCallback(async () => {
    setOnboardingCompletedState(true);
    if (userId) {
      writeLocal(userId, { onboardingCompleted: true });
      await api.put('/preferences', { onboardingCompleted: true }).catch(console.error);
    }
  }, [userId]);

  const formatCurrency = useCallback((n: number): string => {
    const abs  = Math.abs(Math.round(n));
    const sign = n < 0 ? '-' : '';
    return `${sign}${currency.symbol}${abs.toLocaleString(currency.locale)}`;
  }, [currency]);

  return (
    <CurrencyContext.Provider value={{
      currency, setCurrency, formatCurrency,
      monthlyBudget, setMonthlyBudget,
      monthlySavingsGoal, setMonthlySavingsGoal,
      notifSettings, setNotifSettings,
      avatarUrl, setAvatarUrl,
      onboardingCompleted, completeOnboarding,
      prefsLoading, setupDone,
    }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() { return useContext(CurrencyContext); }
