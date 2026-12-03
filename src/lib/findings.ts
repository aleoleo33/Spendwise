import type { Transaction, Budget, RecurringBill, Subscription, ExpenseCategory } from '@/types';
import { monthKey } from '@/lib/ledger';

export type Severity = 'negative' | 'warning' | 'positive' | 'neutral';

export interface Finding {
  id: string;
  severity: Severity;
  /** The sentence shown under the title. */
  text: string;
  /** The action this finding drives, if it drives one. */
  action?: { label: string; href: string };
}

/**
 * The screen's one finding: the fact in this month's data that most needs
 * attention. Every number in these sentences is computed from the rows.
 */
export function monthFindings({
  transactions, budgets, bills, subscriptions, month,
}: {
  transactions: Transaction[];
  budgets: Budget[];
  bills: RecurringBill[];
  subscriptions: Subscription[];
  month: string;
}): Finding[] {
  const out: Finding[] = [];

  const spendByCat = new Map<string, number>();
  let expense = 0;
  let income = 0;
  transactions.forEach((t) => {
    if (monthKey(t.date) !== month) return;
    if (t.type === 'expense') {
      expense += t.amount;
      spendByCat.set(t.category, (spendByCat.get(t.category) ?? 0) + t.amount);
    } else {
      income += t.amount;
    }
  });

  // A budget that has been passed, or is about to be.
  const breaches = budgets
    .filter((b) => b.month === month)
    .map((b) => ({ category: b.category, spent: spendByCat.get(b.category) ?? 0, limit: b.monthlyLimit }))
    .filter((b) => b.limit > 0 && b.spent > b.limit * 0.85)
    .sort((a, b) => b.spent / b.limit - a.spent / a.limit);

  if (breaches.length > 0) {
    const b = breaches[0];
    const over = b.spent > b.limit;
    const diff = Math.abs(b.spent - b.limit);
    out.push({
      id: 'budget',
      severity: over ? 'negative' : 'warning',
      text: over
        ? `${b.category} melewati batas anggaran bulan ini, ${fmtRp(diff)} di atas ${fmtRp(b.limit)}.`
        : `${b.category} sudah memakai ${Math.round((b.spent / b.limit) * 100)}% dari batas ${fmtRp(b.limit)}, sisa ${fmtRp(b.limit - b.spent)}.`,
      action: { label: 'Buka anggaran', href: '/budgets' },
    });
  }

  // A big bill landing soon.
  const now = new Date();
  const soon = bills
    .map((b) => {
      const due = new Date(now.getFullYear(), now.getMonth(), b.dueDay);
      const days = Math.round(
        (new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime() -
          new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86_400_000,
      );
      return { ...b, days };
    })
    .filter((b) => b.days >= 0 && b.days <= 10)
    .sort((a, b) => a.days - b.days);

  if (soon.length > 0) {
    const b = soon[0];
    out.push({
      id: 'bill',
      severity: b.days <= 2 ? 'warning' : 'neutral',
      text: `${b.name} jatuh tempo ${b.days === 0 ? 'hari ini' : `dalam ${b.days} hari`}, ${fmtRp(b.amount)} ke ${b.payee}.`,
      action: { label: 'Lihat tagihan', href: '/calendar' },
    });
  }

  // The month's own arithmetic.
  if (income > 0) {
    const net = income - expense;
    const rate = (net / income) * 100;
    out.push({
      id: 'net',
      severity: rate < 10 ? 'negative' : rate >= 25 ? 'positive' : 'neutral',
      text:
        `Sisa bulan ini ${fmtRp(net)} dari pemasukan ${fmtRp(income)}, ` +
        `sisa ${rate.toFixed(1).replace('.', ',')}% dari pemasukan bulan ini.`,
    });
  }

  // Subscriptions quietly taking a slice of the month.
  const subMonthly = subscriptions.reduce((s, x) => {
    if (x.billingCycle === 'Bulanan') return s + x.price;
    if (x.billingCycle === 'Triwulan') return s + x.price / 3;
    return s + x.price / 12;
  }, 0);
  if (income > 0 && subMonthly / income > 0.03) {
    out.push({
      id: 'subs',
      severity: 'neutral',
      text: `Langganan aktif ${fmtRp(Math.round(subMonthly))} per bulan, ${((subMonthly / income) * 100).toFixed(1).replace('.', ',')}% dari pemasukan.`,
      action: { label: 'Buka langganan', href: '/subscriptions' },
    });
  }

  const order: Record<Severity, number> = { negative: 0, warning: 1, positive: 2, neutral: 3 };
  return out.sort((a, b) => order[a.severity] - order[b.severity]);
}

function fmtRp(n: number): string {
  return `Rp${Math.round(n).toLocaleString('id-ID')}`;
}
