'use client';

import React, { useMemo } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency, formatPercent } from '@/lib/constants';
import { LineChart, RowBarList } from '@/components/charts/Chart';
import { monthKey } from '@/lib/ledger';

export default function AnalyticsPage() {
  const { state, series, month } = useFinance();

  /* ─── Category ranking across the whole ledger ───────────────────────────── */
  const categoryRows = useMemo(() => {
    const totals = new Map<string, number>();
    state.transactions.forEach((t) => {
      if (t.type !== 'expense') return;
      totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
    });
    return [...totals.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  }, [state.transactions]);

  const totalExpense = categoryRows.reduce((s, r) => s + r.value, 0);

  /* ─── This month against the twelve-month average ───────────────────────── */
  const averages = useMemo(() => {
    const months = series.length || 1;
    const avgExpense = series.reduce((s, p) => s + p.expense, 0) / months;
    const avgIncome = series.reduce((s, p) => s + p.income, 0) / months;
    const avgNet = series.reduce((s, p) => s + p.net, 0) / months;
    return { avgExpense, avgIncome, avgNet };
  }, [series]);

  const cur = series[series.length - 1];

  /* ─── Which day of the month the money goes out ──────────────────────────── */
  const dayPattern = useMemo(() => {
    const totals = new Map<number, number>();
    state.transactions.forEach((t) => {
      if (t.type !== 'expense') return;
      const day = Number(t.date.slice(8, 10));
      totals.set(day, (totals.get(day) ?? 0) + t.amount);
    });
    return [...totals.entries()].sort((a, b) => a[0] - b[0]);
  }, [state.transactions]);

  const peakDay = dayPattern.reduce((best, d) => (d[1] > best[1] ? d : best), [0, 0]);
  const peakTotal = dayPattern.reduce((s, d) => s + d[1], 0);

  const vsAverage = (value: number, avg: number) =>
    avg > 0 ? ((value - avg) / avg) * 100 : null;

  return (
    <div className="mx-auto max-w-[1360px]">
      <div className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Analitik</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {series.length} bulan terakhir · {state.transactions.length} transaksi dihitung
        </p>
      </div>

      {/* The main chart, full width */}
      <section className="panel mb-4 p-5">
        <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-foreground">Pemasukan, pengeluaran, dan sisa</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Tiga angka tiap bulan, dihitung dari baris yang sama
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <LegendSwatch colour="var(--chart-1)" label="Sisa" />
            <LegendSwatch colour="var(--chart-2)" label="Pengeluaran" />
            <LegendSwatch colour="var(--chart-3)" label="Pemasukan" />
          </div>
        </header>

        <LineChart
          labels={series.map((s) => s.shortLabel)}
          series={[
            { name: 'Sisa', values: series.map((s) => s.net), tone: 'hue' },
            { name: 'Pengeluaran', values: series.map((s) => s.expense), tone: 'muted' },
            { name: 'Pemasukan', values: series.map((s) => s.income), tone: 'ink' },
          ]}
          height={240}
          format={formatCurrency}
          tickFormat={(v) => `Rp${Math.round(v / 1_000_000)}jt`}
        />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Category ranking */}
        <section className="panel p-5">
          <header className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-foreground">Ke mana uang pergi</h2>
            <span className="num text-sm text-muted-foreground">{formatCurrency(totalExpense)}</span>
          </header>
          <p className="mb-3 text-sm text-muted-foreground">
            Seluruh pengeluaran yang tercatat, diurutkan dari yang terbesar
          </p>
          {categoryRows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Belum ada pengeluaran tercatat.</p>
          ) : (
            <RowBarList rows={categoryRows.slice(0, 8)} format={formatCurrency} tone="hue" />
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            {categoryRows.length} kategori · {state.transactions.filter((t) => t.type === 'expense').length} baris pengeluaran
          </p>
        </section>

        {/* The month against the average */}
        <section className="panel p-5">
          <header className="mb-3">
            <h2 className="text-base font-semibold text-foreground">
              {month.label} dibanding rata-rata 12 bulan
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Dibanding rata-rata {formatCurrency(Math.round(averages.avgExpense))} per bulan
            </p>
          </header>

          <table className="w-full text-sm">
            <caption className="sr-only">Perbandingan bulan ini dengan rata-rata dua belas bulan</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="pb-2 text-left font-normal text-muted-foreground">Ukuran</th>
                <th scope="col" className="pb-2 text-right font-normal text-muted-foreground">Bulan ini</th>
                <th scope="col" className="pb-2 text-right font-normal text-muted-foreground">Rata-rata</th>
                <th scope="col" className="pb-2 text-right font-normal text-muted-foreground">Selisih</th>
              </tr>
            </thead>
            <tbody>
              <CompareRow
                label="Pemasukan"
                value={cur?.income ?? 0}
                average={averages.avgIncome}
                format={formatCurrency}
                goodWhen="down"
              />
              <CompareRow
                label="Pengeluaran"
                value={cur?.expense ?? 0}
                average={averages.avgExpense}
                format={formatCurrency}
                goodWhen="up"
              />
              <CompareRow
                label="Sisa"
                value={cur?.net ?? 0}
                average={averages.avgNet}
                format={formatCurrency}
                goodWhen="up"
              />
            </tbody>
          </table>

          {peakDay[0] > 0 && (
            <p className="mt-4 border-t border-rule pt-3 text-sm text-muted-foreground">
              Hari paling banyak keluar adalah tanggal {peakDay[0]} setiap bulan, dengan total{' '}
              <span className="num text-foreground">{formatCurrency(peakDay[1])}</span> dari{' '}
              <span className="num">{formatCurrency(peakTotal)}</span> seluruh pengeluaran.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function CompareRow({
  label, value, average, format, goodWhen,
}: {
  label: string;
  value: number;
  average: number;
  format: (v: number) => string;
  goodWhen: 'up' | 'down';
}) {
  const delta = average > 0 ? ((value - average) / average) * 100 : null;
  const good = delta === null ? null : goodWhen === 'up' ? delta >= 0 : delta <= 0;

  return (
    <tr className="border-b border-rule last:border-0">
      <td className="py-2.5 text-foreground">{label}</td>
      <td className="num py-2.5 text-right text-foreground">{format(value)}</td>
      <td className="num py-2.5 text-right text-muted-foreground">{format(Math.round(average))}</td>
      <td className="num py-2.5 text-right">
        {delta === null ? (
          <span className="text-muted-foreground">–</span>
        ) : (
          <span className={good ? 'text-success' : 'text-destructive'}>
            {delta > 0 ? '+' : delta < 0 ? '−' : ''}{formatPercent(Math.abs(delta))}
          </span>
        )}
      </td>
    </tr>
  );
}

function LegendSwatch({ colour, label }: { colour: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <span className="h-0.5 w-3.5 rounded-full" style={{ background: colour }} />
      {label}
    </span>
  );
}
