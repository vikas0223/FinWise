import type { Transaction } from '../context/FinanceContext';
import type { Budget } from '../context/BudgetContext';

/* ── Monthly spend by category ───────────────────────────────────── */

/**
 * Returns spending totals per category for the CURRENT calendar month only.
 * This is the single source of truth for budget progress across the app.
 * Using a monthly window means budgets automatically "reset" on the 1st of each month.
 */
export function getMonthlySpendByCategory(
  transactions: Transaction[],
): Record<string, number> {
  const now = new Date();
  const month = now.getMonth();
  const year  = now.getFullYear();

  return transactions.reduce((acc, t) => {
    if (t.type !== 'expense') return acc;
    const d = new Date(t.date);
    if (d.getMonth() !== month || d.getFullYear() !== year) return acc;
    acc[t.category] = (acc[t.category] ?? 0) + t.amount;
    return acc;
  }, {} as Record<string, number>);
}

/* ── Auto-allocation ─────────────────────────────────────────────── */

export interface AllocRule {
  category: string;
  pct:      number;  // 0-1 fraction
}

/**
 * Recommended percentage split for a monthly budget.
 * Totals exactly 1.0.
 */
export const AUTO_ALLOC_RULES: AllocRule[] = [
  { category: 'Food',          pct: 0.30 },
  { category: 'Bills',         pct: 0.25 },
  { category: 'Shopping',      pct: 0.20 },
  { category: 'Entertainment', pct: 0.10 },
  { category: 'Healthcare',    pct: 0.10 },
  { category: 'Other',         pct: 0.05 },
];

/**
 * Generates a Budget[] from a total monthly budget amount using AUTO_ALLOC_RULES.
 * Rounds each limit to the nearest integer.
 */
export function autoAllocate(totalBudget: number): Budget[] {
  return AUTO_ALLOC_RULES.map((rule, i) => ({
    id:       `auto-${i}-${Date.now()}`,
    category: rule.category,
    limit:    Math.round(totalBudget * rule.pct),
    period:   'monthly' as const,
  }));
}

/** Budget-alert key that encodes the current month, so alerts reset each month. */
export function budgetAlertKey(category: string): string {
  const now = new Date();
  return `${category}-${now.getFullYear()}-${now.getMonth()}`;
}
