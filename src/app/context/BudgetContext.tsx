import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../utils/api';

/* ── Types ───────────────────────────────────────────────────────── */
export interface Budget {
  id:       string;
  category: string;
  limit:    number;
  period:   'monthly' | 'weekly';
}

const DEFAULT_BUDGETS: Budget[] = [
  { id: '1', category: 'Food',          limit: 300, period: 'monthly' },
  { id: '2', category: 'Transport',     limit: 50,  period: 'monthly' },
  { id: '3', category: 'Entertainment', limit: 50,  period: 'monthly' },
  { id: '4', category: 'Shopping',      limit: 200, period: 'monthly' },
];

interface BudgetContextType {
  budgets:    Budget[];
  setBudgets: (updater: Budget[] | ((prev: Budget[]) => Budget[])) => void;
  loading:    boolean;
}

const BudgetContext = createContext<BudgetContextType | undefined>(undefined);

export const BudgetProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const [budgets,   _setBudgets] = useState<Budget[]>(DEFAULT_BUDGETS);
  const [fetching,  setFetching] = useState(false);
  const prevUserId = useRef<string | null>(null);

  /* changeId drives the save effect.
     - Starts at 0, resets to 0 on every user change.
     - Internal loads (_setBudgets) do NOT increment it.
     - Public setBudgets DOES increment it.
     - Save effect only fires when changeId > 0  →  no spurious saves after fetch. */
  const [changeId, setChangeId] = useState(0);

  // loading covers both auth-resolving and active fetch
  const loading = authLoading || fetching;

  /* ── Fetch on user change ──────────────────────────────────────── */
  useEffect(() => {
    if (authLoading) return;
    if (userId === prevUserId.current) return;
    prevUserId.current = userId;

    // Reset change counter so save effect won't fire after the incoming load
    setChangeId(0);
    _setBudgets(DEFAULT_BUDGETS);

    if (!userId) return;

    setFetching(true);
    api.get('/budgets')
      .then(data => {
        // null → new user, seed with defaults (will be saved on first user edit)
        _setBudgets(data.budgets !== null ? data.budgets : DEFAULT_BUDGETS);
      })
      .catch(err => console.error('BudgetContext: failed to fetch budgets:', err))
      .finally(() => setFetching(false));
  }, [userId, authLoading]);

  /* ── Debounced save — only when user mutates data ────────────────
     changeId === 0  →  data just loaded from server, skip.
     changeId  > 0  →  user made a change, save it.
  ─────────────────────────────────────────────────────────────────── */
  useEffect(() => {
    if (changeId === 0 || !userId) return;

    const t = setTimeout(async () => {
      try {
        await api.put('/budgets', { budgets });
      } catch (err) {
        console.error('BudgetContext: failed to save budgets:', err);
      }
    }, 600);

    return () => clearTimeout(t);
  }, [changeId, budgets, userId]);

  /* Public setter — increments changeId to signal a user-driven change */
  const setBudgets = useCallback((updater: Budget[] | ((prev: Budget[]) => Budget[])) => {
    _setBudgets(prev => typeof updater === 'function' ? updater(prev) : updater);
    setChangeId(id => id + 1);
  }, []);

  return (
    <BudgetContext.Provider value={{ budgets, setBudgets, loading }}>
      {children}
    </BudgetContext.Provider>
  );
};

export const useBudget = () => {
  const ctx = useContext(BudgetContext);
  if (!ctx) throw new Error('useBudget must be used within BudgetProvider');
  return ctx;
};
