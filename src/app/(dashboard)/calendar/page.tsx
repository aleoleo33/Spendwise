'use client';

import React, { useState, useMemo } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency, CATEGORY_COLORS } from '@/lib/constants';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Transaction } from '@/types';

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY_LABELS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export default function CalendarPage() {
  const { state } = useFinance();
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Group transactions by date
  const txByDate = useMemo(() => {
    const map: Record<string, Transaction[]> = {};
    state.transactions.forEach((t) => {
      const d = new Date(t.date);
      if (d.getMonth() === month && d.getFullYear() === year) {
        const key = d.toISOString().split('T')[0];
        if (!map[key]) map[key] = [];
        map[key].push(t);
      }
    });
    return map;
  }, [state.transactions, month, year]);

  const selectedTxs = selectedDate ? txByDate[selectedDate] || [] : [];
  const selectedTotal = selectedTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const today = new Date().toISOString().split('T')[0];

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1));

  const getCellDate = (day: number) => {
    return new Date(year, month, day).toISOString().split('T')[0];
  };

  return (
    <div className="space-y-6 max-w-[1520px] mx-auto">
      <div className="pb-2 border-b border-border">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">Spending Calendar</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Chronological daily expenditures across calendar dates</p>
      </div>

      <div className="card p-5">
        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-5">
          <button onClick={prevMonth} className="btn btn-secondary p-1.5" aria-label="Previous month">
            <ChevronLeft size={16} />
          </button>
          <h2 className="text-sm font-semibold text-foreground">
            {MONTH_NAMES[month]} {year}
          </h2>
          <button onClick={nextMonth} className="btn btn-secondary p-1.5" aria-label="Next month">
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Day Headers */}
        <div className="grid grid-cols-7 mb-1 text-center text-xs font-medium text-muted-foreground">
          {DAY_LABELS.map((d) => (
            <div key={d} className="py-1.5">{d}</div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Empty prefix cells */}
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}

          {/* Days */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dateStr = getCellDate(day);
            const txs = txByDate[dateStr] || [];
            const expenses = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
            const isToday = dateStr === today;
            const isSelected = dateStr === selectedDate;

            return (
              <button
                key={day}
                onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                className={`relative aspect-square rounded border p-1 sm:p-2 flex flex-col items-center justify-between transition-colors text-xs ${
                  isSelected
                    ? 'border-foreground bg-foreground text-background'
                    : isToday
                    ? 'border-[#1d5fbf] bg-[#1d5fbf]/5 text-foreground font-semibold'
                    : txs.length > 0
                    ? 'border-border bg-card text-foreground hover:bg-secondary'
                    : 'border-transparent text-muted-foreground hover:bg-secondary/40'
                }`}
              >
                <span className="tabular-nums self-start font-medium">{day}</span>
                {expenses > 0 && (
                  <span
                    className={`text-[10px] sm:text-xs tabular-nums font-medium ${
                      isSelected ? 'text-background' : 'text-foreground'
                    }`}
                  >
                    {expenses >= 1000000
                      ? `${(expenses / 1000000).toFixed(1)}M`
                      : `${Math.round(expenses / 1000)}k`}
                  </span>
                )}
                {txs.length > 0 && !isSelected && (
                  <span className="w-1 h-1 rounded-full bg-[#1d5fbf]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Ledger Drawer */}
      {selectedDate && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-border">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </h3>
              {selectedTotal > 0 && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Day Total: <span className="font-semibold text-foreground tabular-nums">{formatCurrency(selectedTotal)}</span>
                </p>
              )}
            </div>
            <button
              onClick={() => setSelectedDate(null)}
              className="p-1 rounded hover:bg-secondary text-muted-foreground"
              aria-label="Close day detail"
            >
              <X size={16} />
            </button>
          </div>

          {selectedTxs.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">No postings on this calendar date.</p>
          ) : (
            <div className="divide-y divide-border">
              {selectedTxs.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full" style={{ background: CATEGORY_COLORS[tx.category] || '#6B7280' }} />
                    <div>
                      <p className="font-medium text-foreground">{tx.description}</p>
                      <p className="text-[11px] text-muted-foreground">{tx.category} · {tx.account} · {tx.paymentMethod}</p>
                    </div>
                  </div>
                  <span
                    className={`font-semibold tabular-nums ${
                      tx.type === 'income' ? 'text-success' : 'text-foreground'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
