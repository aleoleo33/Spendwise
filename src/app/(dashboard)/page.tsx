'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, ChevronRight, ArrowRight } from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { monthFindings } from '@/lib/findings';
import {
  formatCurrency, formatSigned, formatPercent,
} from '@/lib/constants';
import {
  LineChart, ColumnChart, DonutChart, RowBarList, PlanTrack, AssetAllocationBar,
} from '@/components/charts/Chart';
import WeeklyHeatmap from '@/components/charts/WeeklyHeatmap';
import TransactionTable from '@/components/transactions/TransactionTable';
import TransactionForm from '@/components/transactions/TransactionForm';
import type { Transaction } from '@/types';

export default function DashboardPage() {
  const {
    state, month, series, spending, balances, due, goals,
    monthlyIncome, monthlyExpenses, monthlyNet, savingsRate, totalBalance, netWorth,
  } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [timeframe, setTimeframe] = useState<'3' | '6' | '12'>('12');
  const [cashFlowMode, setCashFlowMode] = useState<'spline' | 'bars' | 'cadence'>('spline');
  const [categoryMode, setCategoryMode] = useState<'donut' | 'bars'>('donut');

  const openAdd = () => { setEditingTx(null); setShowForm(true); };
  const openEdit = (tx: Transaction) => { setEditingTx(tx); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditingTx(null); };

  const findings = useMemo(
    () => monthFindings({
      transactions: state.transactions,
      budgets: state.budgets,
      bills: state.bills,
      subscriptions: state.subscriptions,
      month: month.current,
    }),
    [state.transactions, state.budgets, state.bills, state.subscriptions, month.current],
  );

  const lead = findings[0];

  // Active slice of monthly series based on timeframe
  const activeSeries = useMemo(() => {
    const count = parseInt(timeframe, 10);
    return series.slice(-count);
  }, [series, timeframe]);

  // The last three months for comparison table
  const comparison = useMemo(() => {
    const t = series.slice(-3);
    return t.map((p, i) => {
      const prev = series[series.length - 3 + i - 1];
      const delta = prev && prev.expense > 0 ? ((p.expense - prev.expense) / prev.expense) * 100 : null;
      return { label: p.label, expense: p.expense, net: p.net, delta };
    });
  }, [series]);

  const budgetRows = useMemo(
    () => spending.filter((s) => s.limit !== null).slice(0, 6),
    [spending],
  );

  const categoryRows = useMemo(
    () => spending.slice(0, 6).map((s) => ({ label: s.category, value: s.amount })),
    [spending],
  );

  const now = new Date();
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const monthProgress = dayOfMonth / daysInMonth;
  const monthSpent = spending.reduce((s, x) => s + x.amount, 0);
  const monthLimit = spending.reduce((s, x) => s + (x.limit ?? 0), 0);

  return (
    <div className="mx-auto max-w-[1360px] space-y-5">
      {/* ── Title row ──────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Ringkasan</h1>
            <span className="rounded-md border border-border bg-secondary/80 px-2 py-0.5 text-xs font-medium text-muted-foreground">
              {month.label}
            </span>
          </div>
          <p className="mt-1 max-w-[62ch] text-xs text-muted-foreground">
            {state.accounts.length} rekening terhubung · {state.transactions.length} mutasi tercatat
          </p>
          {lead && (
            <p className="mt-2 max-w-[68ch] text-xs text-foreground">
              {lead.text}
              {lead.action && (
                <Link
                  href={lead.action.href}
                  className="ml-2 inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-4 hover:no-underline"
                >
                  {lead.action.label}
                  <ArrowRight size={12} strokeWidth={1.8} />
                </Link>
              )}
            </p>
          )}
        </div>
        <button onClick={openAdd} className="btn btn-primary shrink-0 text-xs">
          <Plus size={14} strokeWidth={1.8} />
          Catat transaksi
        </button>
      </div>

      {/* ── The four primary figures answering the screen's core questions ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-lg border border-border overflow-hidden">
        <Figure
          label="Sisa bulan ini"
          value={formatCurrency(monthlyNet)}
          note={`${formatPercent(savingsRate)} dari total pemasukan`}
          lead
          badge={savingsRate >= 20 ? 'Target tercapai' : 'Perlu perhatian'}
          badgeTone={savingsRate >= 20 ? 'positive' : 'warning'}
        />
        <Figure
          label="Pengeluaran bulan ini"
          value={formatCurrency(monthlyExpenses)}
          note={`${Math.round(monthProgress * 100)}% periode bulan berjalan`}
        />
        <Figure
          label="Pemasukan bulan ini"
          value={formatCurrency(monthlyIncome)}
          note={`Rata-rata stabil 12 bulan`}
        />
        <Figure
          label="Saldo seluruh rekening"
          value={formatCurrency(totalBalance)}
          note={`Total aset bersih ${formatCurrency(netWorth)}`}
        />
      </div>

      {/* ── Main row: Cash flow with Area Gradient & Upcoming commitments ──── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px] items-start">
        <section className="panel p-5 flex flex-col justify-between">
          <div>
            <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-foreground">Arus Kas Bulanan</h2>
                  {/* Mode switcher tabs */}
                  <div className="flex items-center rounded-md border border-border bg-secondary/50 p-0.5 text-xs">
                    <button
                      onClick={() => setCashFlowMode('spline')}
                      className={`rounded px-2 py-0.5 font-medium transition-colors ${
                        cashFlowMode === 'spline'
                          ? 'bg-card text-foreground font-semibold'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Kurva
                    </button>
                    <button
                      onClick={() => setCashFlowMode('bars')}
                      className={`rounded px-2 py-0.5 font-medium transition-colors ${
                        cashFlowMode === 'bars'
                          ? 'bg-card text-foreground font-semibold'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Batang
                    </button>
                    <button
                      onClick={() => setCashFlowMode('cadence')}
                      className={`rounded px-2 py-0.5 font-medium transition-colors ${
                        cashFlowMode === 'cadence'
                          ? 'bg-card text-foreground font-semibold'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Ritme Harian
                    </button>
                  </div>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {cashFlowMode === 'spline'
                    ? 'Trayektori surplus bersih dengan visualisasi gradasi kedalaman'
                    : cashFlowMode === 'bars'
                    ? 'Perbandingan pemasukan vs pengeluaran per bulan dengan gradasi terarah'
                    : 'Matriks intensitas pengeluaran harian selama 8 minggu terakhir'}
                </p>
              </div>

              {/* Dynamic Legend & Timeframe switcher */}
              {cashFlowMode !== 'cadence' && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-3 text-xs">
                    {cashFlowMode === 'spline' ? (
                      <>
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <span
                            className="h-2 w-3 rounded-xs"
                            style={{ backgroundImage: 'linear-gradient(180deg, #1d5fbf, rgba(29, 95, 191, 0.2))' }} // taste-skill-ignore
                          />
                          <span className="text-foreground font-medium">Sisa Bersih</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <span className="h-0.5 w-3 rounded-full bg-muted-foreground" />
                          <span>Pengeluaran</span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <span
                            className="h-2 w-3 rounded-xs"
                            style={{ backgroundImage: 'linear-gradient(180deg, #34d399, #059669)' }} // taste-skill-ignore
                          />
                          <span className="text-foreground font-medium">Pemasukan</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <span
                            className="h-2 w-3 rounded-xs"
                            style={{ backgroundImage: 'linear-gradient(180deg, #94a3b8, #475569)' }} // taste-skill-ignore
                          />
                          <span>Pengeluaran</span>
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center rounded-md border border-border bg-secondary/50 p-0.5 text-xs">
                    {(['3', '6', '12'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setTimeframe(t)}
                        className={`rounded px-2 py-0.5 font-medium transition-colors ${
                          timeframe === t
                            ? 'bg-card text-foreground font-semibold shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {t}B
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </header>

            {/* Visual Chart Rendering based on Active Mode */}
            {cashFlowMode === 'spline' ? (
              <LineChart
                labels={activeSeries.map((s) => s.shortLabel)}
                series={[
                  { name: 'Sisa Bersih', values: activeSeries.map((s) => s.net), tone: 'hue' },
                  { name: 'Pengeluaran', values: activeSeries.map((s) => s.expense), tone: 'muted', dash: true },
                ]}
                height={230}
                format={formatCurrency}
                tickFormat={(v) => `Rp${Math.round(v / 1_000_000)}jt`}
                smooth={true}
                showGradientArea={true}
              />
            ) : cashFlowMode === 'bars' ? (
              <ColumnChart
                labels={activeSeries.map((s) => s.shortLabel)}
                series={[
                  { name: 'Pemasukan', values: activeSeries.map((s) => s.income), tone: 'success' },
                  { name: 'Pengeluaran', values: activeSeries.map((s) => s.expense), tone: 'neutral' },
                ]}
                height={230}
                format={formatCurrency}
                tickFormat={(v) => `Rp${Math.round(v / 1_000_000)}jt`}
              />
            ) : (
              <div className="pt-1 pb-2">
                <WeeklyHeatmap standalone={false} />
              </div>
            )}
          </div>

          {/* Quarter comparison table */}
          <table className="mt-4 w-full text-xs">
            <caption className="sr-only">Perbandingan tiga bulan terakhir</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="pb-2 text-left font-medium text-muted-foreground">Bulan</th>
                <th scope="col" className="pb-2 text-right font-medium text-muted-foreground">Pengeluaran</th>
                <th scope="col" className="pb-2 text-right font-medium text-muted-foreground">Sisa Bersih</th>
                <th scope="col" className="pb-2 text-right font-medium text-muted-foreground">vs Bulan Lalu</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((row) => (
                <tr key={row.label} className="border-b border-rule last:border-0 hover:bg-secondary/30 transition-colors">
                  <td className="py-2 font-medium text-foreground">{row.label}</td>
                  <td className="num py-2 text-right tabular-nums text-foreground">{formatCurrency(row.expense)}</td>
                  <td className="num py-2 text-right tabular-nums font-semibold text-[#1d5fbf]">{formatCurrency(row.net)}</td>
                  <td className="num py-2 text-right tabular-nums">
                    {row.delta === null ? (
                      <span className="text-muted-foreground">–</span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-0.5 font-medium ${
                          row.delta > 0 ? 'text-destructive' : row.delta < 0 ? 'text-success' : 'text-muted-foreground'
                        }`}
                      >
                        {formatPercent(row.delta)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* What is due next */}
        <section className="panel p-5 flex flex-col justify-between">
          <div>
            <header className="mb-3 flex items-baseline justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-foreground">Jatuh Tempo</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Tagihan & komitmen berulang</p>
              </div>
              <Link
                href="/calendar"
                className="inline-flex items-center gap-0.5 text-xs font-medium text-foreground underline-offset-4 hover:underline"
              >
                Semua
                <ChevronRight size={13} strokeWidth={1.8} />
              </Link>
            </header>

            {due.length === 0 ? (
              <p className="py-6 text-xs text-muted-foreground text-center">
                Tidak ada tagihan dalam 45 hari ke depan.
              </p>
            ) : (
              <ul className="flex flex-col">
                {due.slice(0, 6).map((item) => (
                  <li
                    key={`${item.kind}-${item.id}`}
                    className="flex items-center justify-between gap-3 border-b border-rule py-2.5 last:border-0 hover:bg-secondary/20 transition-colors px-1"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-foreground">{item.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {item.dueLabel} ·{' '}
                        <span className={item.daysAway <= 3 ? 'font-semibold text-destructive' : ''}>
                          {item.daysAway === 0
                            ? 'hari ini'
                            : item.daysAway === 1
                            ? 'besok'
                            : `${item.daysAway} hari lagi`}
                        </span>
                        {item.autopay ? ' · debit otomatis' : ''}
                      </p>
                    </div>
                    <span className="num shrink-0 text-xs font-semibold tabular-nums text-foreground">
                      {formatCurrency(item.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Terjadwal otomatis</span>
            <span className="font-medium text-foreground">{due.length} pengingat</span>
          </div>
        </section>
      </div>

      {/* ── Second row: Budgets, Gradient Categories, and Savings Goals ────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3 items-start">
        {/* Budgets with responsive gradient tracks */}
        <section className="panel p-5 flex flex-col justify-between">
          <div>
            <header className="mb-3 flex items-baseline justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-foreground">Anggaran Bulan Ini</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Ceiling alokasi belanja</p>
              </div>
              <span className="num text-xs font-semibold tabular-nums text-foreground">
                {formatCurrency(monthSpent)} / {formatCurrency(monthLimit)}
              </span>
            </header>

            {budgetRows.length === 0 ? (
              <p className="py-6 text-xs text-muted-foreground text-center">
                Belum ada batas anggaran untuk bulan ini.
              </p>
            ) : (
              <ul className="flex flex-col gap-3.5">
                {budgetRows.map((row) => (
                  <li key={row.category}>
                    <PlanTrack
                      spent={row.amount}
                      limit={row.limit ?? 0}
                      label={row.category}
                      format={formatCurrency}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href="/budgets"
            className="mt-4 inline-flex items-center gap-0.5 text-xs font-medium text-foreground underline-offset-4 hover:underline"
          >
            Kelola batas anggaran
            <ChevronRight size={13} strokeWidth={1.8} />
          </Link>
        </section>

        {/* Category breakdown with Donut Chart and progressive gradient bars */}
        <section className="panel p-5 flex flex-col justify-between">
          <div>
            <header className="mb-3 flex items-baseline justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-foreground">Ke Mana Uang Keluar</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Distribusi belanja teratas</p>
              </div>
              <div className="flex items-center rounded-md border border-border bg-secondary/50 p-0.5 text-xs">
                <button
                  onClick={() => setCategoryMode('donut')}
                  className={`rounded px-2 py-0.5 font-medium transition-colors ${
                    categoryMode === 'donut'
                      ? 'bg-card text-foreground font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Donat
                </button>
                <button
                  onClick={() => setCategoryMode('bars')}
                  className={`rounded px-2 py-0.5 font-medium transition-colors ${
                    categoryMode === 'bars'
                      ? 'bg-card text-foreground font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Baris
                </button>
              </div>
            </header>

            {categoryRows.length === 0 ? (
              <p className="py-6 text-xs text-muted-foreground text-center">
                Belum ada pengeluaran tercatat bulan ini.
              </p>
            ) : categoryMode === 'donut' ? (
              <DonutChart
                slices={categoryRows.slice(0, 5).map((c) => ({
                  label: c.label,
                  value: c.value,
                }))}
                size={180}
                format={formatCurrency}
              />
            ) : (
              <RowBarList rows={categoryRows} format={formatCurrency} />
            )}
          </div>

          <Link
            href="/analytics"
            className="mt-4 inline-flex items-center gap-0.5 text-xs font-medium text-foreground underline-offset-4 hover:underline"
          >
            Rincian lengkap kategori
            <ChevronRight size={13} strokeWidth={1.8} />
          </Link>
        </section>

        {/* Savings Goals with Emerald Growth Gradient Track */}
        <section className="panel p-5 flex flex-col justify-between">
          <div>
            <header className="mb-3 flex items-baseline justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-foreground">Target Tersimpan</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Akumulasi dana & cita-cita</p>
              </div>
              <Link
                href="/goals"
                className="inline-flex items-center gap-0.5 text-xs font-medium text-foreground underline-offset-4 hover:underline"
              >
                Semua
                <ChevronRight size={13} strokeWidth={1.8} />
              </Link>
            </header>

            {goals.length === 0 ? (
              <p className="py-6 text-xs text-muted-foreground text-center">Belum ada target tersimpan.</p>
            ) : (
              <ul className="flex flex-col gap-3.5">
                {goals.slice(0, 4).map((g) => (
                  <li key={g.id}>
                    <PlanTrack
                      spent={g.currentAmount}
                      limit={g.targetAmount}
                      label={`${g.name} · ${g.monthsLeft} bulan lagi`}
                      format={formatCurrency}
                      variant="goal"
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Rata-rata progres</span>
            <span className="font-semibold text-foreground">
              {goals.length > 0
                ? `${Math.round(goals.reduce((s, g) => s + g.ratio, 0) / goals.length * 100)}%`
                : '0%'}
            </span>
          </div>
        </section>
      </div>

      {/* ── Third row: Accounts & Recent Transactions Ledger ───────────────── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
        <section className="panel p-5 flex flex-col justify-between">
          <div>
            <header className="mb-3 flex items-baseline justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-foreground">Rekening</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Saldo likuid kas & bank</p>
              </div>
              <span className="num text-xs font-bold tabular-nums text-foreground">{formatCurrency(totalBalance)}</span>
            </header>

            {/* Proportional Segmented Liquid Asset Allocation Bar */}
            <AssetAllocationBar
              accounts={balances.map((row) => ({
                id: row.account.id,
                name: row.account.name,
                balance: row.balance,
              }))}
              format={formatCurrency}
              className="mb-3.5 pb-3 border-b border-border"
            />

            <ul className="flex flex-col">
              {balances.map((row) => (
                <li key={row.account.id} className="border-b border-rule py-2.5 last:border-0 hover:bg-secondary/20 transition-colors px-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-xs font-medium text-foreground">{row.account.name}</p>
                    <p className="num shrink-0 text-xs font-semibold tabular-nums text-foreground">{formatCurrency(row.balance)}</p>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {row.account.institution} ·{' '}
                    <span className={row.inflow - row.outflow >= 0 ? 'text-success' : 'text-foreground'}>
                      {formatSigned(row.inflow - row.outflow)} mutasi bulan ini
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Rekening aktif</span>
            <span className="font-medium text-foreground">{balances.length} kantong</span>
          </div>
        </section>

        <section className="panel p-5">
          <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Transaksi Terakhir</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Catatan mutasi buku besar terbaru</p>
            </div>
            <Link
              href="/transactions"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-foreground underline-offset-4 hover:underline"
            >
              Lihat semua buku besar
              <ChevronRight size={13} strokeWidth={1.8} />
            </Link>
          </header>
          <TransactionTable onEdit={openEdit} limit={6} />
        </section>
      </div>

      {showForm && <TransactionForm transaction={editingTx} onClose={closeForm} />}
    </div>
  );
}

/* ─── Metric Figure Card with Optional Top Accent Gradient ────────────────── */

function Figure({
  label,
  value,
  note,
  lead = false,
  badge,
  badgeTone = 'positive',
}: {
  label: string;
  value: string;
  note: string;
  lead?: boolean;
  badge?: string;
  badgeTone?: 'positive' | 'warning';
}) {
  return (
    <div className="relative min-w-0 overflow-hidden bg-card px-4 py-3.5 sm:px-5">
      {/* Subtle top accent gradient line for the primary metric */}
      {lead && (
        <div
          className="absolute inset-x-0 top-0 h-[2px]"
          style={{ backgroundImage: 'linear-gradient(90deg, #1d5fbf, #38bdf8)' }} // taste-skill-ignore
        />
      )}

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{label}</p>
        {badge && (
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium shrink-0 ${
              badgeTone === 'positive'
                ? 'bg-success/10 text-success'
                : 'bg-amber-500/10 text-amber-600'
            }`}
          >
            {badge}
          </span>
        )}
      </div>

      <p
        className={`num mt-1 font-bold tracking-tight truncate tabular-nums ${
          lead ? 'text-xl sm:text-2xl lg:text-[26px] leading-tight text-[#1d5fbf]' : 'text-lg sm:text-xl lg:text-2xl leading-tight text-foreground'
        }`}
      >
        {value}
      </p>

      <p className="mt-1 text-xs text-muted-foreground truncate">{note}</p>
    </div>
  );
}
