# Plan: Monthly Budget Setup System

## Context

FinWise already has a `BudgetContext` with category budgets, a `Budget.tsx` page, and a two-step `CurrencySetup.tsx` onboarding. However, three problems exist:

1. **Onboarding gap**: Step 2 of onboarding sets a global `monthlyBudget` number (stored in `CurrencyContext`/preferences) but never creates actual category budgets in `BudgetContext`. Users land in the dashboard with the hardcoded defaults (Food $300, Transport $50, etc.) regardless of what they entered.
2. **No auto-allocation**: The Budget page has no way to distribute a total budget across categories automatically.
3. **Cumulative spending bug**: `Dashboard.tsx` and `Budget.tsx` calculate "spent" from all-time transactions, not the current month. The `period` field on `Budget` exists but is never enforced. This means budget progress never resets and alerts (70%/90% in `NotificationWatcher`) can't re-fire each month.

This plan fixes all three issues and adds the "Monthly Reset" behavior as an emergent property of monthly windowing (no explicit reset step needed — the current month's transactions are always the window).

---

## Implementation Plan

### 1. Shared Utility: `src/app/utils/budgetUtils.ts` *(new file)*

Create a single source of truth for "this month's spending by category":

```ts
export function getMonthlySpendByCategory(transactions: Transaction[]): Record<string, number>
```

Filters `type === 'expense'`, current calendar month+year only. Returns `{ Food: 3000, Shopping: 1200, ... }`. All other files import this instead of rolling their own filter.

Also export the **auto-allocation config**:

```ts
export const AUTO_ALLOC_RULES: { category: string; pct: number }[] = [
  { category: 'Food',          pct: 0.30 },
  { category: 'Bills',         pct: 0.25 },
  { category: 'Shopping',      pct: 0.20 },
  { category: 'Entertainment', pct: 0.10 },
  { category: 'Healthcare',    pct: 0.10 },
  { category: 'Other',         pct: 0.05 },
];

export function autoAllocate(totalBudget: number): Budget[]
// Returns Budget[] with id generated, period: 'monthly'
```

---

### 2. CurrencySetup.tsx — Extend Step 2 *(modify)*

**File:** `src/app/pages/CurrencySetup.tsx`

The existing Step 2 asks "What's your monthly spending goal?" and has quick-pick + custom input. After the user chooses the total amount, reveal a **Step 2b allocation panel** (same page, scrolls into view) before the "Enter Dashboard" CTA.

The allocation panel shows:
- **"Auto Allocate" button**: Calls `autoAllocate(total)` and populates all rows
- **6 category rows** (Food, Bills, Shopping, Entertainment, Healthcare, Other): each has an amount input and a subtle progress bar showing its share of the total
- **Total tracker**: `{allocated} / {total}` shown at the bottom; turns green when fully allocated, amber if over
- **"Skip category setup"** link that proceeds without creating budgets

On "Enter Dashboard":
1. If categories were configured, call `setBudgets(allocatedBudgets)` from `useBudget()`
2. Call `setMonthlyBudget(total)` from `useCurrency()` (already exists)
3. Navigate to `/`

**BudgetContext import** needs to be added to `CurrencySetup.tsx`.

---

### 3. Budget.tsx — Monthly Windowing + Auto Allocate *(modify)*

**File:** `src/app/pages/Budget.tsx`

**Change 1 — fix spending calculation:**
```ts
// BEFORE (all-time):
const spentByCategory = transactions.reduce((acc, tx) => { ... }, {});

// AFTER (current month only):
import { getMonthlySpendByCategory } from '../utils/budgetUtils';
const spentByCategory = useMemo(
  () => getMonthlySpendByCategory(transactions),
  [transactions]
);
```

**Change 2 — add Auto Allocate button** to the page header (next to "+ Add Budget"). Only enabled when `monthlyBudget > 0` (from `useCurrency()`). Clicking replaces all budgets with `autoAllocate(monthlyBudget)` after a confirmation.

---

### 4. Dashboard.tsx — Monthly Windowing *(modify)*

**File:** `src/app/pages/Dashboard.tsx`

Replace the inline `categoryBudgets` spending calculation with `getMonthlySpendByCategory`:

```ts
// BEFORE (lines ~237-246):
const spent = transactions.filter(t => t.type === 'expense' && t.category === budget.category)
  .reduce((acc, t) => acc + t.amount, 0);

// AFTER:
const monthlySpend = useMemo(() => getMonthlySpendByCategory(transactions), [transactions]);
// Then: const spent = monthlySpend[budget.category] ?? 0;
```

---

### 5. NotificationWatcher.tsx — Monthly Reset of Alert State *(modify)*

**File:** `src/app/components/NotificationWatcher.tsx`

The `budgetAlerted` ref is a `Map<string, number>` (category → tier 0/70/90). Currently it never resets, so alerts can't re-fire next month.

**Fix**: Key alerts by `${category}-${YYYY-MM}` so the map entry naturally expires each month:

```ts
const alertKey = (category: string) =>
  `${category}-${new Date().getFullYear()}-${new Date().getMonth()}`;
```

Use `alertKey(category)` instead of `category` as the map key. No other logic changes needed — the map will just miss on any new month and allow the 70%/90% cascade to fire again.

Also update the spending calculation here to use `getMonthlySpendByCategory` (passed via the transactions array already available in scope).

---

### 6. SmartInsights.tsx — Verify + Enhance *(minor modify)*

**File:** `src/app/components/SmartInsights.tsx`

SmartInsights already correctly filters to `thisMonthTxs` for its `categorySpend` calculation — no windowing fix needed here.

**Minor additions**: Add two new insight variants for the user's requested examples:
- "You have {symbol}X left for {Category}." (when remaining > 0)
- "You're on track to stay within budget this month." (when total monthly spend < 80% of sum of all budget limits)

These live in the existing `generateInsights()` function and use the already-available `budgets` + `categorySpend` logic.

---

## Data Flow Summary

```
Onboarding (CurrencySetup Step 2)
  ├── User sets total monthlyBudget
  ├── Auto Allocate → autoAllocate(total) → Budget[]
  └── setBudgets(budgets) → BudgetContext → server PUT /budgets

Runtime (any expense added)
  ├── FinanceContext.transactions updates
  ├── getMonthlySpendByCategory(transactions) recomputes everywhere
  ├── Budget.tsx: shows current month spent vs. limit
  ├── Dashboard.tsx: budget cards update
  ├── NotificationWatcher.tsx: checks 70%/90% thresholds (monthly key)
  └── SmartInsights.tsx: regenerates insights
```

---

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/app/utils/budgetUtils.ts` | **New**: `getMonthlySpendByCategory()`, `AUTO_ALLOC_RULES`, `autoAllocate()` |
| `src/app/pages/CurrencySetup.tsx` | Extend Step 2 with category allocation panel + Auto Allocate |
| `src/app/pages/Budget.tsx` | Monthly windowing + Auto Allocate button |
| `src/app/pages/Dashboard.tsx` | Monthly windowing for budget cards |
| `src/app/components/NotificationWatcher.tsx` | Month-keyed alert state |
| `src/app/components/SmartInsights.tsx` | Two new insight messages |

**No server changes needed** — the existing `/budgets` PUT endpoint already handles full budget array replacement.

---

## Verification

1. **Onboarding flow**: Sign in as a new user → `/currency-setup` → set currency → set monthly budget → click Auto Allocate → verify 6 category rows populate with correct amounts → Enter Dashboard → navigate to `/budget` → verify budget cards show the allocated amounts.
2. **Manual allocation**: Same flow but edit individual category amounts; verify total tracker updates; verify "Enter Dashboard" only enables when valid.
3. **Monthly windowing**: Add an expense in the current month → verify Budget.tsx and Dashboard cards show correct "spent this month". Change system date (or create test transaction with a prior month date) → verify it does NOT count toward current month budgets.
4. **Auto Allocate on Budget page**: Go to `/budget` with a `monthlyBudget` set → click Auto Allocate → confirm dialog → verify budgets are replaced.
5. **Notification reset**: Reach 70% threshold in month A → notification fires. Next month (month B) → reach 70% again → notification fires again (not suppressed).
6. **Insights**: With budget categories set and some spending, open Dashboard smart insights panel → verify "You have X left for Shopping" and "on track" messages appear.
