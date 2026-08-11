import React, { createContext, useContext, useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { useAuth } from './AuthContext';
import { api } from '../utils/api';

/* ── Types ───────────────────────────────────────────────────────── */
export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type Transaction = {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  date: string;
  description: string;
  isRecurring?: boolean;
  recurringFrequency?: RecurringFrequency;
};

interface FinanceContextType {
  transactions:      Transaction[];
  /** true while auth is unresolved OR while fetching — prevents empty-state flicker */
  loading:           boolean;
  addTransaction:    (t: Omit<Transaction, 'id'>) => Promise<void>;
  editTransaction:   (id: string, updates: Omit<Transaction, 'id'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  restoreTransaction:(t: Transaction) => Promise<void>;
  totalBalance:  number;
  totalIncome:   number;
  totalExpenses: number;
}

/* ── Helpers ─────────────────────────────────────────────────────── */
function sortByDate(txs: Transaction[]) {
  return [...txs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

function genId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/* ── Context ─────────────────────────────────────────────────────── */
const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const [transactions, _setTransactions] = useState<Transaction[]>([]);
  const [fetching,     setFetching]      = useState(false);

  // Prevent double-fetch when Supabase fires INITIAL_SESSION + getSession for same user
  const prevUserId = useRef<string | null>(null);

  // loading = true while auth hasn't resolved yet OR while we're fetching from server.
  // This prevents a flash of the empty-state before the first fetch completes.
  const loading = authLoading || fetching;

  /* ── Fetch on user change ──────────────────────────────────────── */
  useEffect(() => {
    // Wait for Supabase auth to fully resolve before acting
    if (authLoading) return;

    // Guard: same userId fired again (e.g. INITIAL_SESSION double-fire) — skip
    if (userId === prevUserId.current) return;
    prevUserId.current = userId;

    // Clear previous user's data immediately
    _setTransactions([]);

    if (!userId) return; // logged out — nothing to fetch

    setFetching(true);
    api.get('/transactions')
      .then(data => _setTransactions(sortByDate(data.transactions ?? [])))
      .catch(err => console.error('FinanceContext: failed to fetch transactions:', err))
      .finally(() => setFetching(false));
  }, [userId, authLoading]);

  /* ── Mutations (optimistic) ──────────────────────────────────────
     Local state updates instantly; server syncs in background.
     On server failure the local change is rolled back.
  ─────────────────────────────────────────────────────────────────── */

  const addTransaction = useCallback(async (t: Omit<Transaction, 'id'>) => {
    const newTx: Transaction = { ...t, id: genId() };
    _setTransactions(prev => sortByDate([newTx, ...prev]));
    try {
      await api.post('/transactions', newTx);
    } catch (err) {
      console.error('FinanceContext: add failed, rolling back:', err);
      _setTransactions(prev => prev.filter(tx => tx.id !== newTx.id));
      toast.error('Could not save transaction', {
        description: 'Check your connection and try again.',
      });
    }
  }, []);

  const editTransaction = useCallback(async (id: string, updates: Omit<Transaction, 'id'>) => {
    _setTransactions(prev => sortByDate(prev.map(t => t.id === id ? { ...updates, id } : t)));
    try {
      await api.put(`/transactions/${id}`, { ...updates, id });
    } catch (err) {
      console.error('FinanceContext: edit failed, refetching:', err);
      toast.error('Could not update transaction', {
        description: 'Check your connection and try again.',
      });
      const data = await api.get('/transactions').catch(() => null);
      if (data) _setTransactions(sortByDate(data.transactions ?? []));
    }
  }, []);

  const deleteTransaction = useCallback(async (id: string) => {
    _setTransactions(prev => prev.filter(t => t.id !== id));
    try {
      await api.delete(`/transactions/${id}`);
    } catch (err) {
      console.error('FinanceContext: delete failed, refetching:', err);
      toast.error('Could not delete transaction', {
        description: 'Check your connection and try again.',
      });
      const data = await api.get('/transactions').catch(() => null);
      if (data) _setTransactions(sortByDate(data.transactions ?? []));
    }
  }, []);

  const restoreTransaction = useCallback(async (t: Transaction) => {
    _setTransactions(prev => sortByDate([...prev.filter(tx => tx.id !== t.id), t]));
    try {
      await api.post('/transactions/restore', t);
    } catch (err) {
      console.error('FinanceContext: restore failed, rolling back:', err);
      _setTransactions(prev => prev.filter(tx => tx.id !== t.id));
      toast.error('Could not restore transaction', {
        description: 'Check your connection and try again.',
      });
    }
  }, []);

  /* ── Derived totals ──────────────────────────────────────────────── */
  const totalIncome   = useMemo(() => transactions.filter(t => t.type === 'income').reduce((s, t)  => s + t.amount, 0), [transactions]);
  const totalExpenses = useMemo(() => transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0), [transactions]);
  const totalBalance  = totalIncome - totalExpenses;

  return (
    <FinanceContext.Provider value={{
      transactions, loading,
      addTransaction, editTransaction, deleteTransaction, restoreTransaction,
      totalBalance, totalIncome, totalExpenses,
    }}>
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used within FinanceProvider');
  return ctx;
};
