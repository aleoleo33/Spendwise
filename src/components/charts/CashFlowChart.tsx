'use client';

import React, { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer
} from 'recharts';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/constants';

export default function CashFlowChart() {
  const { state } = useFinance();

  const data = useMemo(() => {
    const months: Record<string, { income: number; expenses: number; savings: number; label: string }> = {};
    const now = new Date();

    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      months[key] = { income: 0, expenses: 0, savings: 0, label };
    }

    state.transactions.forEach((t) => {
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (months[key]) {
        if (t.type === 'income') months[key].income += t.amount;
        else months[key].expenses += t.amount;
      }
    });

    return Object.values(months).map((v) => ({
      month: v.label,
      income: Math.round(v.income / 1000),
      expenses: Math.round(v.expenses / 1000),
      netSavings: Math.round((v.income - v.expenses) / 1000),
      rawIncome: v.income,
      rawExpenses: v.expenses,
      rawSavings: v.income - v.expenses,
    }));
  }, [state.transactions]);

  return (
    <div className="card p-5 h-full flex flex-col justify-between">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-foreground">
              Cash Flow Trend
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              12-month trajectory: Net savings highlighted against revenue and outgoings (in thousands Rp)
            </p>
          </div>

          {/* Clean minimal legend */}
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-[#1d5fbf]" />
              <span className="text-foreground font-medium">Net Savings</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-foreground" />
              <span className="text-muted-foreground">Income</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-muted-foreground" />
              <span className="text-muted-foreground">Expenses</span>
            </div>
          </div>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 2" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}k`}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload;
                  return (
                    <div className="bg-card border border-border p-2.5 rounded text-xs space-y-1">
                      <p className="font-semibold text-foreground border-b border-border pb-1">{label}</p>
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Income:</span>
                        <span className="font-medium text-foreground tabular-nums">{formatCurrency(item.rawIncome)}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-muted-foreground">Expenses:</span>
                        <span className="font-medium text-foreground tabular-nums">{formatCurrency(item.rawExpenses)}</span>
                      </div>
                      <div className="flex justify-between gap-4 pt-1 border-t border-border/50">
                        <span className="text-[#1d5fbf] font-medium">Net:</span>
                        <span className="font-bold text-[#1d5fbf] tabular-nums">{formatCurrency(item.rawSavings)}</span>
                      </div>
                    </div>
                  );
                }}
              />
              {/* Income in ink */}
              <Line
                type="monotone"
                dataKey="income"
                stroke="var(--foreground)"
                strokeWidth={1.5}
                dot={false}
                name="Income"
              />
              {/* Expenses in muted neutral */}
              <Line
                type="monotone"
                dataKey="expenses"
                stroke="var(--muted-foreground)"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                dot={false}
                name="Expenses"
              />
              {/* Net Savings: the ONE chart hue #1d5fbf */}
              <Line
                type="monotone"
                dataKey="netSavings"
                stroke="#1d5fbf"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#1d5fbf' }}
                name="Net Savings"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
