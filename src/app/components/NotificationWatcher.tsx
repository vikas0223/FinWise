import { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFinance, Transaction } from '../context/FinanceContext';
import { useBudget } from '../context/BudgetContext';
import { useGoals, Goal } from '../context/GoalsContext';
import { useNotifications } from '../context/NotificationsContext';
import { useCurrency } from '../context/CurrencyContext';
import { getMonthlySpendByCategory, budgetAlertKey } from '../utils/budgetUtils';

/*
  Strategy for "just added" detection:
  - On first successful load (loading → false with data), capture the baseline. Don't notify.
  - On each subsequent change, diff against the previous snapshot.
  - Use refs so comparisons never trigger re-renders.
*/
export function NotificationWatcher() {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const { formatCurrency: fmt, notifSettings } = useCurrency();
  const { transactions, loading: txLoading }   = useFinance();
  const { budgets }                          = useBudget();
  const { goals, loading: goalsLoading }     = useGoals();
  const { addNotification }                  = useNotifications();

  /* ── Transaction tracking ────────────────────────────────────── */
  const prevTxs       = useRef<Transaction[]>([]);
  const txInitialized = useRef(false);

  /* budget alert tier per category: 0 | 70 | 90 */
  const budgetAlerted = useRef<Map<string, number>>(new Map());

  /* ── Goal tracking ───────────────────────────────────────────── */
  const prevGoals       = useRef<Goal[]>([]);
  const goalsInitialized = useRef(false);
  const goalAlerted     = useRef<Set<string>>(new Set());

  /* Reset per-user state when the user changes */
  useEffect(() => {
    prevTxs.current        = [];
    txInitialized.current  = false;
    prevGoals.current      = [];
    goalsInitialized.current = false;
    budgetAlerted.current  = new Map();
    goalAlerted.current    = new Set();
  }, [userId]);

  /* ── Watch transactions ──────────────────────────────────────── */
  useEffect(() => {
    if (txLoading) return;

    /* First load: capture baseline without notifying */
    if (!txInitialized.current) {
      prevTxs.current       = transactions;
      txInitialized.current = true;
      return;
    }

    const prevIds    = new Set(prevTxs.current.map(t => t.id));
    const addedTxs   = transactions.filter(t => !prevIds.has(t.id));

    addedTxs.forEach(tx => {
      /* ── Income notification ── */
      if (tx.type === 'income') {
        addNotification({
          type:    'income_added',
          title:   'Income added',
          message: `${fmt(tx.amount)} received${tx.description ? ` — ${tx.description}` : ` (${tx.category})`}`,
        });
      }

      /* ── Expense notification ── */
      if (tx.type === 'expense') {
        addNotification({
          type:    'expense_added',
          title:   'Expense recorded',
          message: `${fmt(tx.amount)} spent on ${tx.category}${tx.description ? ` — ${tx.description}` : ''}`,
        });

        /* Recurring transaction reminder */
        if (notifSettings.recurringReminders && tx.isRecurring) {
          addNotification({
            type:    'expense_added',
            title:   `Recurring ${tx.category} recorded`,
            message: `${fmt(tx.amount)} logged as a recurring ${tx.recurringFrequency ?? 'transaction'}.`,
          });
        }

        /* ── Budget threshold check (current month only) ── */
        const budget = budgets.find(b => b.category === tx.category);
        if (notifSettings.budgetAlerts && budget && budget.limit > 0) {
          // Use monthly spending so alert state resets on the 1st of each month
          const monthlySpend = getMonthlySpendByCategory(transactions);
          const totalSpent   = monthlySpend[tx.category] ?? 0;
          const pct          = (totalSpent / budget.limit) * 100;

          // Key includes YYYY-MM so the map entry misses each new month → re-fires
          const alertKey  = budgetAlertKey(tx.category);
          const prevTier  = budgetAlerted.current.get(alertKey) ?? 0;

          if (pct >= 90 && prevTier < 90) {
            budgetAlerted.current.set(alertKey, 90);
            addNotification({
              type:    'budget_critical',
              title:   `${tx.category} budget critical`,
              message: `You've used ${pct.toFixed(0)}% of your ${tx.category} budget this month — ${fmt(totalSpent)} of ${fmt(budget.limit)}.`,
            });
          } else if (pct >= 70 && prevTier < 70) {
            budgetAlerted.current.set(alertKey, 70);
            addNotification({
              type:    'budget_warning',
              title:   `${tx.category} budget at ${pct.toFixed(0)}%`,
              message: `Only ${fmt(budget.limit - totalSpent)} left in your ${tx.category} budget this month.`,
            });
          }
        }
      }
    });

    prevTxs.current = transactions;
  }, [transactions, txLoading, budgets, addNotification]);

  /* ── Watch goal progress (savedAmount milestones) ────────────── */
  useEffect(() => {
    if (goalsLoading) return;

    if (!goalsInitialized.current) {
      prevGoals.current        = goals;
      goalsInitialized.current = true;
      /* Seed alerted set from current goal states so we don't spam on first load */
      goals.forEach(g => {
        if (!g.targetAmount) return;
        const progress = (g.savedAmount / g.targetAmount) * 100;
        [25, 50, 75, 100].forEach(m => {
          if (progress >= m) goalAlerted.current.add(`${g.id}-${m}`);
        });
      });
      return;
    }

    goals.forEach(goal => {
      if (!goal.targetAmount) return;
      const prev = prevGoals.current.find(g => g.id === goal.id);
      if (!prev) return;
      if (goal.savedAmount === prev.savedAmount) return;

      const progress     = (goal.savedAmount / goal.targetAmount) * 100;
      const prevProgress = (prev.savedAmount  / prev.targetAmount) * 100;

      [25, 50, 75, 100].forEach(milestone => {
        if (progress >= milestone && prevProgress < milestone) {
          const key = `${goal.id}-${milestone}`;
          if (!goalAlerted.current.has(key)) {
            goalAlerted.current.add(key);
            if (!notifSettings.goalProgress) return;
            addNotification({
              type:    'goal_progress',
              title:   `${goal.emoji ?? '🎯'} ${goal.name} — ${milestone}% reached!`,
              message: `You're ${milestone}% of the way to your ${fmt(goal.targetAmount)} goal. Keep going!`,
            });
          }
        }
      });
    });

    prevGoals.current = goals;
  }, [goals, goalsLoading, addNotification]);

  return null;
}
