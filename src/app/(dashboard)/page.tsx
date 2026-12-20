'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus, ChevronRight, ArrowRight, ArrowLeftRight, TrendingUp, ArrowUpRight,
  Wallet, Utensils, Sparkles,
} from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { monthFindings } from '@/lib/findings';
import { formatCurrency, formatSigned, formatPercent } from '@/lib/constants';
import { LineChart, DonutChart, PlanTrack } from '@/components/charts/Chart';
import TransactionTable from '@/components/transactions/TransactionTable';
import TransactionForm from '@/components/transactions/TransactionForm';
import AccountCarousel from '@/components/accounts/AccountCarousel';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useSession } from '@/lib/auth-client';
import type { Transaction } from '@/types';
import greeting from './greeting.module.css';

export default function DashboardPage() {
  const {
    state, month, series, spending, balances, due, goals,
    monthlyIncome, monthlyExpenses, monthlyNet, savingsRate, totalBalance,
  } = useFinance();
  const { data: session } = useSession();
  const firstName = session?.user.name?.split(' ')[0] || 'kamu';
  const [showForm, setShowForm] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [timeframe, setTimeframe] = useState<'3' | '6' | '12'>('12');

  const openAdd = () => { setEditingTx(null); setShowForm(true); };
  const openEdit = (tx: Transaction) => { setEditingTx(tx); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditingTx(null); };

  const currentMonth = month.current;
  const findings = useMemo(
    () => monthFindings({
      transactions: state.transactions,
      budgets: state.budgets,
      bills: state.bills,
      subscriptions: state.subscriptions,
      month: currentMonth,
    }),
    [state.transactions, state.budgets, state.bills, state.subscriptions, currentMonth],
  );
  const lead = findings[0];

  const activeSeries = useMemo(() => {
    const count = parseInt(timeframe, 10);
    return series.slice(-count);
  }, [series, timeframe]);

  const budgetRows = useMemo(
    () => spending.filter((s) => s.limit !== null).slice(0, 4),
    [spending],
  );

  const categoryRows = useMemo(
    () => spending.slice(0, 5).map((s) => ({ label: s.category, value: s.amount })),
    [spending],
  );

  const now = new Date();
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const monthProgress = dayOfMonth / daysInMonth;
  const monthSpent = spending.reduce((s, x) => s + x.amount, 0);
  const monthLimit = spending.reduce((s, x) => s + (x.limit ?? 0), 0);

  return (
    <div className="mx-auto max-w-[1400px] space-y-4">
      {/* ── Greeting ─────────────────────────────────────────────────────── */}
      <section aria-labelledby="dashboard-greeting" className={`${greeting.banner} flex min-h-52 flex-col justify-center gap-5 p-5 sm:px-8 sm:py-7`}>
        <div aria-hidden="true" className={greeting.art}>
          <div className={greeting.sheet} />
          <div className={greeting.receipt}><strong>SpendWise</strong></div>
          <div className={greeting.coin}>Rp</div>
        </div>
        <div className="min-w-0 max-w-xl pr-[72px] min-[601px]:mr-[230px] min-[601px]:pr-0">
          <p className="text-xs font-medium text-[#77412b]">
            {now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h1 id="dashboard-greeting" className="mt-2 text-3xl leading-tight font-bold tracking-tight [overflow-wrap:anywhere] sm:text-4xl">
            Halo, {firstName}
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-[#693920]">
            {lead ? lead.text : `${state.accounts.length} rekening tercatat di SpendWise.`}
            {lead?.action && (
              <Link
                href={lead.action.href}
                className="ml-1.5 inline-flex items-center gap-1 font-semibold underline underline-offset-4"
              >
                {lead.action.label}
                <ArrowRight size={13} strokeWidth={2} />
              </Link>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={openAdd} className="h-10 rounded-xl bg-[#572717] px-4 text-white hover:bg-[#733719]">
            <Plus size={14} strokeWidth={2} />
            Catat transaksi
          </Button>
          <Button asChild variant="ghost" className="h-10 rounded-xl px-3 text-[#572717] hover:bg-[#ffd1a8] hover:text-[#442012]">
            <Link href="/accounts">
              <ArrowLeftRight size={14} strokeWidth={1.8} />
              Rekening
            </Link>
          </Button>
        </div>
      </section>

      {/* ── Bento: balance, the one warm figure, and the two monthly totals ── */}
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-3">
        <Card className="col-span-2 gap-0 p-5 sm:col-span-1">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm text-muted-foreground">Saldo seluruh rekening</p>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-foreground">
              <Wallet size={17} strokeWidth={1.7} />
            </span>
          </div>
          <p className="num mt-1 truncate text-3xl font-semibold tracking-tight text-foreground">
            {formatCurrency(totalBalance)}
          </p>
          <Badge
            variant="secondary"
            className="mt-3 h-auto gap-1 bg-[var(--pill-positive-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--pill-positive-ink)]"
          >
            <TrendingUp size={12} strokeWidth={2} />
            {formatPercent(savingsRate)} dari pemasukan tersimpan
          </Badge>
        </Card>

        <Card className="col-span-2 justify-center gap-0 p-5 sm:col-span-1 sm:col-start-2 sm:row-span-2 sm:row-start-1 xl:col-start-3">
          <AccountCarousel balances={balances} />
        </Card>

        <Card className="card-accent col-span-2 gap-0 p-5 text-white ring-0 sm:col-span-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium text-white/85">Pengeluaran bulan ini</p>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/20 text-white">
              <Utensils size={15} strokeWidth={1.8} />
            </span>
          </div>
          <div className="mt-2">
            <p className="num truncate text-3xl font-semibold tracking-tight text-white">
              {formatCurrency(monthlyExpenses)}
            </p>
            <p className="mt-1.5 text-xs text-white/80">
              {Math.round(monthProgress * 100)}% periode berjalan
              {monthLimit > 0 ? ` · batas ${formatCurrency(monthLimit)}` : ''}
            </p>
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
            <div
              className="h-full rounded-full bg-white transition-[width] duration-500"
              style={{ width: `${Math.min(100, Math.max(2, monthLimit > 0 ? (monthSpent / monthLimit) * 100 : 0))}%` }}
            />
          </div>
        </Card>

        <Card className="gap-0 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm text-muted-foreground">Pemasukan</p>
            <span className="hidden size-9 shrink-0 place-items-center rounded-full bg-secondary text-foreground sm:grid">
              <Sparkles size={15} strokeWidth={1.7} />
            </span>
          </div>
          <div className="mt-2">
            <p className="num truncate text-lg font-semibold tracking-tight text-foreground sm:text-2xl">
              {formatCurrency(monthlyIncome)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Bulan berjalan</p>
          </div>
        </Card>

        <Card className="gap-0 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm text-muted-foreground">Sisa bulan ini</p>
            <span className="hidden size-9 shrink-0 place-items-center rounded-full bg-secondary text-foreground sm:grid">
              <ArrowUpRight size={15} strokeWidth={1.8} />
            </span>
          </div>
          <div className="mt-2">
            <p className="num truncate text-lg font-semibold tracking-tight text-[var(--accent-hue)] sm:text-2xl">
              {formatCurrency(monthlyNet)}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Badge
                variant="secondary"
                className={`h-auto px-2 py-0.5 text-[11px] font-semibold ${
                  savingsRate >= 20
                    ? 'bg-[var(--pill-positive-bg)] text-[var(--pill-positive-ink)]'
                    : 'bg-[var(--pill-warning-bg)] text-[var(--pill-warning-ink)]'
                }`}
              >
                {savingsRate >= 20 ? 'Target tercapai' : 'Perlu perhatian'}
              </Badge>
              <span className="text-xs text-muted-foreground">{formatPercent(savingsRate)} rasio tabungan</span>
            </div>
          </div>
        </Card>
      </div>

      {/* ── Chart + what is due ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 items-stretch">
        <Card className="gap-0 p-5 lg:col-span-8">
          <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">Arus Kas Bulanan</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Sisa bersih dan pengeluaran dari bulan ke bulan
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-3 text-xs sm:flex">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="h-2 w-3 rounded-full bg-[var(--accent-hue)]" />
                  <span className="font-medium text-foreground">Sisa Bersih</span>
                </span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="h-0.5 w-3 rounded-full bg-muted-foreground" />
                  <span>Pengeluaran</span>
                </span>
              </div>
              <div className="flex items-center rounded-full border border-border bg-secondary p-0.5 text-xs">
                {(['3', '6', '12'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTimeframe(t)}
                    className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                      timeframe === t
                        ? 'bg-card text-foreground font-semibold shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {t}B
                  </button>
                ))}
              </div>
            </div>
          </header>

          <LineChart
            labels={activeSeries.map((s) => s.shortLabel)}
            series={[
              { name: 'Sisa Bersih', values: activeSeries.map((s) => s.net), tone: 'hue' },
              { name: 'Pengeluaran', values: activeSeries.map((s) => s.expense), tone: 'muted', dash: true },
            ]}
            height={248}
            format={formatCurrency}
            tickFormat={(v) => `Rp${Math.round(v / 1_000_000)}jt`}
            smooth={true}
            showGradientArea={true}
          />
        </Card>

        <Card className="gap-0 p-5 lg:col-span-4">
          <header className="mb-3 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Jatuh Tempo</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Tagihan & komitmen berulang</p>
            </div>
            <Link
              href="/calendar"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Semua
              <ChevronRight size={13} strokeWidth={1.8} />
            </Link>
          </header>

          {due.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Tidak ada tagihan dalam 45 hari ke depan.
            </p>
          ) : (
            <ul className="flex flex-col">
              {due.slice(0, 5).map((item) => (
                <li
                  key={`${item.kind}-${item.id}`}
                  className="flex items-center justify-between gap-3 border-b border-rule py-2.5 last:border-0"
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

          <div className="mt-3 flex flex-1 items-end justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
            <span>Terjadwal otomatis</span>
            <span className="font-semibold text-foreground">{due.length} pengingat</span>
          </div>
        </Card>
      </div>

      {/* ── Budgets, categories, goals ───────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3 items-stretch">
        <Card className="gap-0 p-5">
          <header className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Anggaran Bulan Ini</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Ceiling alokasi belanja</p>
            </div>
            <span className="num text-xs font-semibold tabular-nums text-foreground">
              {formatCurrency(monthSpent)} / {formatCurrency(monthLimit)}
            </span>
          </header>

          {budgetRows.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Belum ada batas anggaran untuk bulan ini.
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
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

          <Link
            href="/budgets"
            className="mt-4 inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Kelola batas anggaran
            <ChevronRight size={13} strokeWidth={1.8} />
          </Link>
        </Card>

        <Card className="gap-0 p-5">
          <header className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Ke Mana Uang Keluar</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Distribusi belanja teratas</p>
            </div>
          </header>

          {categoryRows.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Belum ada pengeluaran tercatat bulan ini.
            </p>
          ) : (
            <DonutChart slices={categoryRows} size={184} format={formatCurrency} />
          )}

          <Link
            href="/analytics"
            className="mt-4 inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Rincian lengkap kategori
            <ChevronRight size={13} strokeWidth={1.8} />
          </Link>
        </Card>

        <Card className="gap-0 p-5">
          <header className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Target Tersimpan</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Akumulasi dana & cita-cita</p>
            </div>
            <Link
              href="/goals"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Semua
              <ChevronRight size={13} strokeWidth={1.8} />
            </Link>
          </header>

          {goals.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">Belum ada target tersimpan.</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {goals.slice(0, 3).map((g) => (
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

          <div className="mt-4 flex flex-1 items-end justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
            <span>Rata-rata progres</span>
            <span className="font-semibold text-foreground">
              {goals.length > 0
                ? `${Math.round(goals.reduce((s, g) => s + g.ratio, 0) / goals.length * 100)}%`
                : '0%'}
            </span>
          </div>
        </Card>
      </div>

      {/* ── Accounts + recent ledger ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 items-stretch">
        <Card className="gap-0 p-5 lg:col-span-4">
          <header className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Rekening</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Saldo likuid kas & bank</p>
            </div>
            <span className="num text-xs font-bold tabular-nums text-foreground">
              {formatCurrency(totalBalance)}
            </span>
          </header>

          {balances.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Belum ada rekening terhubung.
            </p>
          ) : (
          <ul className="flex flex-col">
            {balances.map((row) => (
              <li
                key={row.account.id}
                className="flex items-center gap-3 border-b border-rule py-3 last:border-0"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-[11px] font-bold text-foreground">
                  {row.account.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-foreground">{row.account.name}</p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {row.account.institution} ·{' '}
                    <span className={row.inflow - row.outflow >= 0 ? 'text-success' : 'text-foreground'}>
                      {formatSigned(row.inflow - row.outflow)}
                    </span>
                  </p>
                </div>
                <p className="num shrink-0 text-xs font-semibold tabular-nums text-foreground">
                  {formatCurrency(row.balance)}
                </p>
              </li>
            ))}
          </ul>
          )}

          <div className="mt-3 flex flex-1 items-end justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
            <span>Rekening aktif</span>
            <span className="font-medium text-foreground">{balances.length} kantong</span>
          </div>
        </Card>

        <Card className="gap-0 p-5 lg:col-span-8">
          <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Transaksi Terakhir</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Catatan mutasi buku besar terbaru</p>
            </div>
            <Link
              href="/transactions"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Lihat semua
              <ChevronRight size={13} strokeWidth={1.8} />
            </Link>
          </header>
          <TransactionTable onEdit={openEdit} limit={6} />
        </Card>
      </div>

      {showForm && <TransactionForm transaction={editingTx} onClose={closeForm} />}
    </div>
  );
}
