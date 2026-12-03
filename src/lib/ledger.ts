import type {
  Transaction, Account, Budget, SavingsGoal, Subscription, RecurringBill, ExpenseCategory,
} from '@/types';

export const monthKey = (date: string): string => date.slice(0, 7);

export const startOfMonth = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), 1);

export const addMonths = (d: Date, n: number): Date =>
  new Date(d.getFullYear(), d.getMonth() + n, 1);

/** The month label used on every axis and caption: Nov 2026. */
export const monthLabel = (d: Date): string =>
  d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });

export interface MonthlyPoint {
  key: string;
  label: string;
  shortLabel: string;
  income: number;
  expense: number;
  net: number;
}

export interface CategorySpend {
  category: ExpenseCategory;
  amount: number;
  share: number; // 0..1 of the month's expense
  limit: number | null;
  used: number | null; // 0..1 of the limit
}

export interface UpcomingItem {
  id: string;
  name: string;
  amount: number;
  dueLabel: string;
  daysAway: number;
  kind: 'tagihan' | 'langganan';
  autopay: boolean;
  category: string;
}

export interface AccountBalance {
  account: Account;
  inflow: number;
  outflow: number;
  balance: number;
  share: number;
}

const startOfDay = (d: Date): number => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/* ─── The monthly series behind the main chart ────────────────────────────────
   Twelve months, oldest first, every figure summed from the rows.
   ──────────────────────────────────────────────────────────────────────────── */
export function monthlySeries(transactions: Transaction[], months = 12): MonthlyPoint[] {
  const now = new Date();
  const buckets: MonthlyPoint[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = addMonths(startOfMonth(now), -i);
    const key = monthKey(d.toISOString());
    buckets.push({
      key,
      label: monthLabel(d),
      shortLabel: d.toLocaleDateString('id-ID', { month: 'short' }),
      income: 0,
      expense: 0,
      net: 0,
    });
  }

  const index = new Map(buckets.map((b, i) => [b.key, i]));
  transactions.forEach((t) => {
    const i = index.get(monthKey(t.date));
    if (i === undefined) return;
    if (t.type === 'income') buckets[i].income += t.amount;
    else buckets[i].expense += t.amount;
  });

  buckets.forEach((b) => { b.net = b.income - b.expense; });
  return buckets;
}

/* ─── Spending by category for one month, with the budget beside it ────────── */
export function categorySpend(
  transactions: Transaction[],
  budgets: Budget[],
  month: string,
): CategorySpend[] {
  const totals = new Map<string, number>();
  transactions.forEach((t) => {
    if (t.type !== 'expense' || monthKey(t.date) !== month) return;
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
  });

  const limits = new Map<string, number>(
    budgets.filter((b) => b.month === month).map((b) => [b.category, b.monthlyLimit]),
  );

  const grand = [...totals.values()].reduce((s, v) => s + v, 0);

  return [...totals.entries()]
    .map(([category, amount]) => {
      const limit = limits.get(category) ?? null;
      return {
        category: category as ExpenseCategory,
        amount,
        share: grand > 0 ? amount / grand : 0,
        limit,
        used: limit ? amount / limit : null,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

/* ─── Account balances: opening balance plus the rows that touch each ─────── */
export function accountBalances(
  accounts: Account[],
  transactions: Transaction[],
): AccountBalance[] {
  const rows = accounts.map((a) => ({
    account: a,
    inflow: 0,
    outflow: 0,
    balance: a.initialBalance,
    share: 0,
  }));
  const index = new Map(rows.map((r) => [r.account.name, r]));

  transactions.forEach((t) => {
    const r = index.get(t.account);
    if (!r) return;
    if (t.type === 'income') { r.inflow += t.amount; r.balance += t.amount; }
    else { r.outflow += t.amount; r.balance -= t.amount; }
  });

  const total = rows.reduce((s, r) => s + r.balance, 0);
  rows.forEach((r) => { r.share = total > 0 ? r.balance / total : 0; });
  return rows.sort((a, b) => b.balance - a.balance);
}

/* ─── What is due next: bills and subscriptions in the coming 45 days ─────── */
export function upcoming(
  bills: RecurringBill[],
  subscriptions: Subscription[],
  today = new Date(),
): UpcomingItem[] {
  const now = startOfDay(today);
  const out: UpcomingItem[] = [];

  bills.forEach((b) => {
    const due = new Date(today.getFullYear(), today.getMonth(), b.dueDay);
    const days = Math.round((startOfDay(due) - now) / 86_400_000);
    if (days < 0 || days > 45) return;
    out.push({
      id: b.id,
      name: b.name,
      amount: b.amount,
      dueLabel: `${b.dueDay} ${due.toLocaleDateString('id-ID', { month: 'short' })}`,
      daysAway: days,
      kind: 'tagihan',
      autopay: b.autopay,
      category: b.category,
    });
  });

  subscriptions.forEach((s) => {
    const due = new Date(s.nextBillingDate);
    const days = Math.round((startOfDay(due) - now) / 86_400_000);
    if (days < 0 || days > 45) return;
    out.push({
      id: s.id,
      name: s.serviceName,
      amount: s.price,
      dueLabel: due.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
      daysAway: days,
      kind: 'langganan',
      autopay: false,
      category: s.category,
    });
  });

  return out.sort((a, b) => a.daysAway - b.daysAway);
}

/* ─── Savings goals, with the pace each one needs from here ───────────────── */
export interface GoalProgress extends SavingsGoal {
  ratio: number;
  remaining: number;
  monthsLeft: number;
  monthlyNeeded: number;
  onTrack: boolean;
}

export function goalProgress(goals: SavingsGoal[], today = new Date()): GoalProgress[] {
  return goals.map((g) => {
    const ratio = g.targetAmount > 0 ? g.currentAmount / g.targetAmount : 0;
    const remaining = Math.max(0, g.targetAmount - g.currentAmount);
    const deadline = new Date(g.deadline);
    const monthsLeft = Math.max(
      0,
      (deadline.getFullYear() - today.getFullYear()) * 12 + (deadline.getMonth() - today.getMonth()),
    );
    const monthlyNeeded = monthsLeft > 0 ? Math.ceil(remaining / monthsLeft) : remaining;
    return {
      ...g,
      ratio,
      remaining,
      monthsLeft,
      monthlyNeeded,
      onTrack: g.monthlyContribution >= monthlyNeeded,
    };
  }).sort((a, b) => b.ratio - a.ratio);
}

/* ─── The month on the screen, and the month before it ─────────────────────── */
export function monthWindow(today = new Date()): { current: string; previous: string; label: string } {
  const cur = startOfMonth(today);
  const prev = addMonths(cur, -1);
  return {
    current: monthKey(cur.toISOString()),
    previous: monthKey(prev.toISOString()),
    label: monthLabel(cur),
  };
}

/** Spend per day of the current month, for the day-of-month strip. */
export function dailySpend(transactions: Transaction[], month: string): number[] {
  const days = new Date(
    Number(month.slice(0, 4)),
    Number(month.slice(5, 7)),
    0,
  ).getDate();
  const out = new Array(days).fill(0);
  transactions.forEach((t) => {
    if (t.type !== 'expense' || monthKey(t.date) !== month) return;
    const d = Number(t.date.slice(8, 10)) - 1;
    if (d >= 0 && d < out.length) out[d] += t.amount;
  });
  return out;
}
