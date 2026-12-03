'use client';

import React, { useMemo } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/constants';
import { CheckCircle2, AlertCircle, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface Insight {
  id: string;
  type: 'positive' | 'negative' | 'neutral';
  title: string;
  description: string;
}

export default function InsightCards() {
  const { state, savingsRate } = useFinance();

  const insights: Insight[] = useMemo(() => {
    const list: Insight[] = [];
    const now = new Date();
    const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const curTxs = state.transactions.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && t.type === 'expense';
    });

    const prevTxs = state.transactions.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() === prevMonth.getMonth() && d.getFullYear() === prevMonth.getFullYear() && t.type === 'expense';
    });

    // Savings rate observation
    if (savingsRate >= 20) {
      list.push({
        id: 'savings',
        type: 'positive',
        title: 'Healthy Savings Rate',
        description: `Current savings allocation is ${savingsRate}%, outperforming the standard 20% target.`,
      });
    } else {
      list.push({
        id: 'savings-low',
        type: 'negative',
        title: 'Savings Pace Warning',
        description: `Savings rate is currently at ${savingsRate}%. Target minimum allocation is 20%.`,
      });
    }

    // Top Category
    const curCats: Record<string, number> = {};
    const prevCats: Record<string, number> = {};
    curTxs.forEach((t) => (curCats[t.category] = (curCats[t.category] || 0) + t.amount));
    prevTxs.forEach((t) => (prevCats[t.category] = (prevCats[t.category] || 0) + t.amount));

    const sortedCats = Object.entries(curCats).sort((a, b) => b[1] - a[1]);
    if (sortedCats[0]) {
      list.push({
        id: 'top-cat',
        type: 'neutral',
        title: `Primary Outgoing: ${sortedCats[0][0]}`,
        description: `Represents ${formatCurrency(sortedCats[0][1])} of total monthly spend across ${curTxs.length} items.`,
      });
    }

    // Budget check
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const budgetAlerts = state.budgets
      .filter((b) => b.month === currentMonthKey)
      .map((b) => {
        const spent = curCats[b.category] || 0;
        return { category: b.category, spent, limit: b.monthlyLimit };
      })
      .filter((b) => b.spent >= b.limit * 0.85);

    if (budgetAlerts.length > 0) {
      const alert = budgetAlerts[0];
      const isOver = alert.spent > alert.limit;
      list.push({
        id: 'budget-alert',
        type: isOver ? 'negative' : 'neutral',
        title: isOver ? `${alert.category} Budget Exceeded` : `${alert.category} at 85%+ Capacity`,
        description: `${formatCurrency(alert.spent)} expended against ${formatCurrency(alert.limit)} monthly limit.`,
      });
    }

    // Month-over-month food check
    if (curCats['Food & Drinks'] && prevCats['Food & Drinks']) {
      const delta = ((curCats['Food & Drinks'] - prevCats['Food & Drinks']) / prevCats['Food & Drinks']) * 100;
      const rounded = Math.round(Math.abs(delta));
      if (rounded > 4) {
        list.push({
          id: 'food-trend',
          type: delta > 0 ? 'negative' : 'positive',
          title: `Dining Spend ${delta > 0 ? 'Shift Upward' : 'Optimized'}`,
          description: `Food & Drinks outgoings shifted ${delta > 0 ? '+' : '-'}${rounded}% compared to last calendar month.`,
        });
      }
    }

    return list.slice(0, 4);
  }, [state, savingsRate]);

  return (
    <div className="card p-5">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm sm:text-base font-semibold text-foreground">
            Ledger Findings
          </h2>
          <span className="text-xs text-muted-foreground">{insights.length} signals</span>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground mb-3">
          Synthesized patterns from accounts and monthly records
        </p>

        <div className="space-y-2.5">
          {insights.map((item) => (
            <div
              key={item.id}
              className="p-3 rounded border border-border bg-background flex items-start gap-3"
            >
              <div className="mt-0.5 shrink-0">
                {item.type === 'positive' && (
                  <CheckCircle2 size={16} className="text-success" />
                )}
                {item.type === 'negative' && (
                  <AlertCircle size={16} className="text-destructive" />
                )}
                {item.type === 'neutral' && (
                  <ArrowUpRight size={16} className="text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-foreground">{item.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-border flex items-center justify-between text-xs sm:text-sm text-muted-foreground">
        <span>Evaluated from 4 linked accounts</span>
        <span className="font-medium text-foreground">Real-time</span>
      </div>
    </div>
  );
}
