import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../utils/api';

/* ── Types ───────────────────────────────────────────────────────── */
export type GoalColor = 'purple' | 'emerald' | 'blue' | 'rose' | 'amber' | 'violet';

export interface Goal {
  id:           string;
  name:         string;
  emoji:        string;
  targetAmount: number;
  savedAmount:  number;
  color:        GoalColor;
  deadline?:    string;
  createdAt:    string;
}

interface GoalsContextType {
  goals:    Goal[];
  setGoals: (updater: Goal[] | ((prev: Goal[]) => Goal[])) => void;
  loading:  boolean;
}

const GoalsContext = createContext<GoalsContextType | undefined>(undefined);

export const GoalsProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const [goals,    _setGoals] = useState<Goal[]>([]);
  const [fetching, setFetching] = useState(false);
  const prevUserId = useRef<string | null>(null);

  /* changeId drives the save effect — same pattern as BudgetContext:
     0 = no user change yet (resets on every user switch / fetch).
    >0 = user mutated data → trigger debounced save. */
  const [changeId, setChangeId] = useState(0);

  // loading covers auth-resolving + active fetch
  const loading = authLoading || fetching;

  /* ── Fetch on user change ──────────────────────────────────────── */
  useEffect(() => {
    if (authLoading) return;
    if (userId === prevUserId.current) return;
    prevUserId.current = userId;

    // Reset: clear data and cancel any pending save
    setChangeId(0);
    _setGoals([]);

    if (!userId) return;

    setFetching(true);
    api.get('/goals')
      .then(data => _setGoals(data.goals ?? []))
      .catch(err => console.error('GoalsContext: failed to fetch goals:', err))
      .finally(() => setFetching(false));
  }, [userId, authLoading]);

  /* ── Debounced save — only fires on user-initiated changes ──────── */
  useEffect(() => {
    if (changeId === 0 || !userId) return;

    const t = setTimeout(async () => {
      try {
        await api.put('/goals', { goals });
      } catch (err) {
        console.error('GoalsContext: failed to save goals:', err);
      }
    }, 600);

    return () => clearTimeout(t);
  }, [changeId, goals, userId]);

  /* Public setter — increments changeId to signal user intent to save */
  const setGoals = useCallback((updater: Goal[] | ((prev: Goal[]) => Goal[])) => {
    _setGoals(prev => typeof updater === 'function' ? updater(prev) : updater);
    setChangeId(id => id + 1);
  }, []);

  return (
    <GoalsContext.Provider value={{ goals, setGoals, loading }}>
      {children}
    </GoalsContext.Provider>
  );
};

export const useGoals = () => {
  const ctx = useContext(GoalsContext);
  if (!ctx) throw new Error('useGoals must be used within GoalsProvider');
  return ctx;
};
