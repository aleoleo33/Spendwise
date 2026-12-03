'use client';

import React, { useMemo } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/constants';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts';

export default function AnalyticsPage() {
  const { state } = useFinance();

  const monthlyData = useMemo(() => {
    const now = new Date();
    const months: Record<string, { label: string; income: number; expenses: number; savings: number }> = {};
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      months[key] = { label: d.toLocaleString('en-US', { month: 'short' }), income: 0, expenses: 0, savings: 0 };
    }
    state.transactions.forEach((t) => {
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      if (months[key]) {
        if (t.type === 'income') months[key].income += t.amount;
        else months[key].expenses += t.amount;
      }
    });
    return Object.values(months).map((m) => ({
      ...m,
      income: Math.round(m.income / 1000),
      expenses: Math.round(m.expenses / 1000),
      savings: Math.round((m.income - m.expenses) / 1000),
      rawIncome: m.income,
      rawExpenses: m.expenses,
      rawSavings: m.income - m.expenses,
    }));
  }, [state.transactions]);

  const categoryData = useMemo(() => {
    const now = new Date();
    const cats: Record<string, number> = {};
    state.transactions.filter((t) => {
      const d = new Date(t.date);
      return t.type === 'expense' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).forEach((t) => { cats[t.category] = (cats[t.category] || 0) + t.amount; });
    return Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }));
  }, [state.transactions]);

  const totalExpense = categoryData.reduce((s, c) => s + c.value, 0);

  return (
    <div className="space-y-6 max-w-[1520px] mx-auto">
      <div className="pb-2 border-b border-border">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">Analytics</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Historical ledger trends and cross-category allocations</p>
      </div>

      {/* Cash Flow Line Chart */}
      <div className="card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-foreground">12-Month Performance Curve</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Monthly inflows, outlays and net savings (in thousands Rp)</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-[#1d5fbf]" />
              <span className="text-foreground font-medium">Net Savings</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-foreground" />
              <span className="text-muted-foreground">Inflows</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-muted-foreground" />
              <span className="text-muted-foreground">Outflows</span>
            </div>
          </div>
        </div>

        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 2" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}k`} />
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
              <Line type="monotone" dataKey="income" stroke="var(--foreground)" strokeWidth={1.5} dot={false} name="Inflows" />
              <Line type="monotone" dataKey="expenses" stroke="var(--muted-foreground)" strokeWidth={1.5} strokeDasharray="4 3" dot={false} name="Outflows" />
              <Line type="monotone" dataKey="savings" stroke="#1d5fbf" strokeWidth={2.5} dot={{ r: 3, fill: '#1d5fbf' }} name="Net Savings" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bar Chart — Flow Comparison */}
        <div className="card p-5">
          <h2 className="text-sm sm:text-base font-semibold text-foreground mb-1">Comparative Monthly Volume</h2>
          <p className="text-xs text-muted-foreground mb-4">Inflows vs Outflows volume</p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 2" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}k`} />
                <Tooltip
                  formatter={(v) => [`Rp ${(v as number).toLocaleString()}K`]}
                  contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '4px', fontSize: 11 }}
                />
                <Bar dataKey="income" fill="var(--foreground)" name="Inflows" radius={[2, 2, 0, 0]} />
                <Bar dataKey="expenses" fill="var(--muted-foreground)" name="Outflows" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown Table */}
        <div className="card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm sm:text-base font-semibold text-foreground">Current Month Allocation</h2>
              <span className="text-xs font-semibold text-foreground tabular-nums">{formatCurrency(totalExpense)}</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">Ranked expenditure by category</p>
            <div className="space-y-2.5">
              {categoryData.slice(0, 6).map((cat, idx) => {
                const pct = totalExpense > 0 ? Math.round((cat.value / totalExpense) * 100) : 0;
                return (
                  <div key={cat.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-foreground">{cat.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-muted-foreground tabular-nums">{pct}%</span>
                        <span className="font-semibold text-foreground tabular-nums">{formatCurrency(cat.value)}</span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${idx === 0 ? 'bg-[#1d5fbf]' : 'bg-foreground/70'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border flex justify-between text-xs text-muted-foreground">
            <span>Categories</span>
            <span className="font-medium text-foreground">{categoryData.length} records</span>
          </div>
        </div>
      </div>
    </div>
  );
}
