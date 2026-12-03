'use client';

import React, { useMemo } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/constants';

export default function SpendingDonutChart() {
  const { state } = useFinance();

  const data = useMemo(() => {
    const now = new Date();
    const catTotals: Record<string, number> = {};

    state.transactions
      .filter((t) => {
        const d = new Date(t.date);
        return (
          t.type === 'expense' &&
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      })
      .forEach((t) => {
        catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
      });

    return Object.entries(catTotals)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, value }));
  }, [state.transactions]);

  const total = data.reduce((s, d) => s + d.value, 0);

  // Top 5 categories + other
  const topCategories = data.slice(0, 5);

  return (
    <div className="card p-5">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm sm:text-base font-semibold text-foreground">
            Monthly Outgoings
          </h2>
          <span className="text-sm font-semibold text-foreground tabular-nums">
            {formatCurrency(total)}
          </span>
        </div>
        <p className="text-xs text-muted-foreground mb-4">
          Spending distributed across active categories
        </p>

        {/* Sorted Bar List with Tabular Figures */}
        <div className="space-y-3">
          {topCategories.map((cat, idx) => {
            const share = total > 0 ? Math.round((cat.value / total) * 100) : 0;
            const barBg = idx === 0 ? 'bg-[#1d5fbf]' : 'bg-foreground/75';

            return (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-medium text-foreground">{cat.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground tabular-nums text-xs">{share}%</span>
                    <span className="font-semibold text-foreground tabular-nums">{formatCurrency(cat.value)}</span>
                  </div>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${barBg}`}
                    style={{ width: `${share}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-border flex items-center justify-between text-xs sm:text-sm text-muted-foreground">
        <span>Active Categories</span>
        <span className="font-medium text-foreground">{data.length} tracked</span>
      </div>
    </div>
  );
}
