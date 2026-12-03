'use client';

import React, { useMemo } from 'react';
import { useFinance } from '@/context/FinanceContext';

export default function WeeklyHeatmap({ standalone = true }: { standalone?: boolean }) {
  const { state } = useFinance();

  const heatmapData = useMemo(() => {
    const now = new Date();
    const weeks: { label: string; days: { date: string; amount: number; count: number }[] }[] = [];

    // Last 8 weeks to keep layout compact and balanced
    for (let w = 7; w >= 0; w--) {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay() - w * 7);
      const days = [];
      for (let d = 0; d < 7; d++) {
        const day = new Date(weekStart);
        day.setDate(weekStart.getDate() + d);
        const dateStr = day.toISOString().split('T')[0];
        days.push({ date: dateStr, amount: 0, count: 0 });
      }
      weeks.push({
        label: weekStart.toLocaleDateString('id-ID', { month: 'short', day: 'numeric' }),
        days,
      });
    }

    state.transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const dateStr = t.date.split('T')[0];
        weeks.forEach((week) => {
          const day = week.days.find((d) => d.date === dateStr);
          if (day) {
            day.amount += t.amount;
            day.count += 1;
          }
        });
      });

    return weeks;
  }, [state.transactions]);

  const maxAmount = Math.max(...heatmapData.flatMap((w) => w.days.map((d) => d.amount)), 1);

  function getTileBg(amount: number): string {
    if (amount === 0) return 'var(--secondary)';
    const pct = amount / maxAmount;
    if (pct < 0.25) return 'rgba(29, 95, 191, 0.2)';
    if (pct < 0.5) return 'rgba(29, 95, 191, 0.45)';
    if (pct < 0.75) return 'rgba(29, 95, 191, 0.7)';
    return '#1d5fbf';
  }

  const dayLabels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  const content = (
    <div>
      {standalone && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm sm:text-base font-semibold text-foreground">
              Ritme Transaksi
            </h2>
            <span className="text-xs text-muted-foreground">Matriks 8 Minggu</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Intensitas dan pola pengeluaran harian
          </p>
        </div>
      )}

      {/* Days Header */}
      <div className="grid grid-cols-7 gap-1.5 mb-1.5 text-center text-[11px] text-muted-foreground font-medium">
        {dayLabels.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>

      {/* Grid */}
      <div className="space-y-1.5">
        {heatmapData.map((week) => (
          <div key={week.label} className="grid grid-cols-7 gap-1.5">
            {week.days.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: Rp ${day.amount.toLocaleString('id-ID')} (${day.count} transaksi)`}
                style={{ backgroundColor: getTileBg(day.amount) }}
                className="h-6 rounded-xs cursor-default transition-opacity hover:opacity-80"
              />
            ))}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between text-xs text-muted-foreground mt-4 pt-3 border-t border-border">
        <span>Tanpa belanja</span>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-xs bg-secondary" />
          <span className="w-3.5 h-3.5 rounded-xs bg-[#1d5fbf]/20" />
          <span className="w-3.5 h-3.5 rounded-xs bg-[#1d5fbf]/50" />
          <span className="w-3.5 h-3.5 rounded-xs bg-[#1d5fbf]" />
        </div>
        <span>Pengeluaran tertinggi</span>
      </div>
    </div>
  );

  if (!standalone) return content;

  return (
    <div className="card p-5 flex flex-col justify-between">
      {content}
    </div>
  );
}
