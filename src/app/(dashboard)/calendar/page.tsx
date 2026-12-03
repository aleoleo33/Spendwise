'use client';

import React, { useState, useMemo } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/constants';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Transaction } from '@/types';
import { DonutChart } from '@/components/charts/Chart';

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function formatCompact(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace('.0', '')}jt`;
  if (v >= 1_000) return `${Math.round(v / 1_000)}rb`;
  return `${v}`;
}

interface DueItem {
  id: string;
  name: string;
  amount: number;
  kind: 'tagihan' | 'langganan';
  autopay: boolean;
  category: string;
  payee: string;
}

export default function CalendarPage() {
  const { state } = useFinance();
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'bills' | 'subs'>('all');

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  /* ─── What is due on which day of the month ──────────────────────────────── */
  const dueByDate = useMemo(() => {
    const y = viewDate.getFullYear();
    const m = viewDate.getMonth();
    const map: Record<string, DueItem[]> = {};

    state.bills.forEach((b) => {
      const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(b.dueDay).padStart(2, '0')}`;
      if (!map[dateStr]) map[dateStr] = [];
      map[dateStr].push({
        id: b.id,
        name: b.name,
        amount: b.amount,
        kind: 'tagihan',
        autopay: b.autopay,
        category: b.category,
        payee: b.payee,
      });
    });

    state.subscriptions.forEach((s) => {
      const d = new Date(s.nextBillingDate);
      if (d.getFullYear() !== y || d.getMonth() !== m) return;
      const dateStr = d.toISOString().slice(0, 10);
      if (!map[dateStr]) map[dateStr] = [];
      map[dateStr].push({
        id: s.id,
        name: s.serviceName,
        amount: s.price,
        kind: 'langganan',
        autopay: false,
        category: s.category,
        payee: s.serviceName,
      });
    });

    return map;
  }, [state.bills, state.subscriptions, viewDate]);

  /* ─── Transactions on each day ───────────────────────────────────────────── */
  const txByDate = useMemo(() => {
    const y = viewDate.getFullYear();
    const m = viewDate.getMonth();
    const map: Record<string, Transaction[]> = {};
    state.transactions.forEach((t) => {
      const d = new Date(t.date);
      if (d.getMonth() === m && d.getFullYear() === y) {
        const key = t.date.slice(0, 10);
        if (!map[key]) map[key] = [];
        map[key].push(t);
      }
    });
    return map;
  }, [state.transactions, viewDate]);

  const selectedTxs = selectedDate ? txByDate[selectedDate] ?? [] : [];
  const selectedDue = selectedDate ? dueByDate[selectedDate] ?? [] : [];
  const selectedTotal = selectedTxs
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1));

  const monthTotal = state.bills.reduce((s, b) => s + b.amount, 0);
  const monthSubsTotal = state.subscriptions.reduce((s, x) => {
    if (x.billingCycle === 'Bulanan') return s + x.price;
    if (x.billingCycle === 'Triwulan') return s + x.price / 3;
    return s + x.price / 12;
  }, 0);
  const grandTotal = monthTotal + Math.round(monthSubsTotal);

  /* ─── Donut Slices representing the monthly commitments breakdown ─────────── */
  const commitmentSlices = useMemo(() => {
    const slices = [];
    if (monthTotal > 0) {
      slices.push({ label: 'Tagihan Rutin', value: monthTotal });
    }
    if (monthSubsTotal > 0) {
      slices.push({ label: 'Langganan Digital', value: Math.round(monthSubsTotal) });
    }

    // Monthly actual transactions in this period
    const currentMonthExpenses = state.transactions
      .filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === year && d.getMonth() === month && t.type === 'expense';
      })
      .reduce((s, t) => s + t.amount, 0);

    if (currentMonthExpenses > 0) {
      slices.push({ label: 'Mutasi Belanja', value: currentMonthExpenses });
    }

    return slices;
  }, [monthTotal, monthSubsTotal, state.transactions, year, month]);

  return (
    <div className="mx-auto max-w-[1360px] space-y-5">
      {/* ── Title row ──────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Kalender Keuangan</h1>
            <span className="rounded-md border border-border bg-secondary/80 px-2 py-0.5 text-xs font-medium text-muted-foreground">
              {viewDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Jadwal jatuh tempo tagihan rutin, perpanjangan langganan, dan arus mutasi harian
          </p>
        </div>
      </div>

      {/* ── Top Metric Cards with Donut-Matched Gradients ───────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-border rounded-lg border border-border overflow-hidden">
        {/* Metric 1: Total Komitmen (Sapphire to Sky Gradient matching Donut Arc 0) */}
        <div className="relative bg-card px-4 py-3.5 sm:px-5 min-w-0 overflow-hidden">
          <div
            className="absolute inset-x-0 top-0 h-[2.5px]"
            style={{ backgroundImage: 'linear-gradient(90deg, #1d5fbf, #38bdf8)' }} // taste-skill-ignore
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">Total komitmen bulan ini</p>
            <span className="rounded-full px-2 py-0.5 text-xs font-medium bg-secondary text-foreground">
              {state.bills.length + state.subscriptions.length} terjadwal
            </span>
          </div>
          <p className="num relative z-10 mt-1 text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight text-[#1d5fbf] dark:text-[#38bdf8] truncate tabular-nums">
            {formatCurrency(grandTotal)}
          </p>
          <p className="relative z-10 mt-1 text-xs text-muted-foreground truncate">
            Keluar terencana sepanjang {viewDate.toLocaleDateString('id-ID', { month: 'long' })}
          </p>
        </div>

        {/* Metric 2: Tagihan Pokok (Sky to Light Sky Gradient matching Donut Arc 1) */}
        <div className="relative bg-card px-4 py-3.5 sm:px-5 min-w-0 overflow-hidden">
          <div
            className="absolute inset-x-0 top-0 h-[2.5px]"
            style={{ backgroundImage: 'linear-gradient(90deg, #0284c7, #7dd3fc)' }} // taste-skill-ignore
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">Tagihan rutin & utilitas</p>
            <span className="rounded-full px-2 py-0.5 text-xs font-semibold bg-sky-500/10 text-sky-800 dark:text-sky-300">
              {state.bills.filter((b) => b.autopay).length} debit otomatis
            </span>
          </div>
          <p className="num relative z-10 mt-1 text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-foreground truncate tabular-nums">
            {formatCurrency(monthTotal)}
          </p>
          <p className="relative z-10 mt-1 text-xs text-muted-foreground truncate">
            {state.bills.length} tagihan pokok (sewa, listrik, air, asuransi)
          </p>
        </div>

        {/* Metric 3: Langganan Digital (Teal to Mint Gradient matching Donut Arc 2) */}
        <div className="relative bg-card px-4 py-3.5 sm:px-5 min-w-0 overflow-hidden">
          <div
            className="absolute inset-x-0 top-0 h-[2.5px]"
            style={{ backgroundImage: 'linear-gradient(90deg, #0f766e, #2dd4bf)' }} // taste-skill-ignore
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">Langganan digital (SaaS)</p>
            <span className="rounded-full px-2 py-0.5 text-xs font-semibold bg-teal-500/10 text-teal-800 dark:text-teal-300">
              {state.subscriptions.length} aktif
            </span>
          </div>
          <p className="num relative z-10 mt-1 text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-foreground truncate tabular-nums">
            {formatCurrency(Math.round(monthSubsTotal))}
          </p>
          <p className="relative z-10 mt-1 text-xs text-muted-foreground truncate">
            Netflix, Spotify, Figma, ChatGPT & domain
          </p>
        </div>
      </div>

      {/* ── Main Layout: Calendar Grid & Details Side Panel ────────────────── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_390px] items-stretch">
        {/* Calendar Matrix Card */}
        <section className="relative panel p-5 overflow-hidden flex flex-col justify-between">
          <div>
            {/* Top accent gradient matching Donut spectrum */}
            <div
              className="absolute inset-x-0 top-0 h-[2.5px]"
              style={{ backgroundImage: 'linear-gradient(90deg, #1d5fbf 0%, #0284c7 35%, #38bdf8 65%, #2dd4bf 100%)' }} // taste-skill-ignore
            />

            <header className="relative z-10 mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={prevMonth}
                  className="btn btn-secondary p-1.5"
                  aria-label="Bulan sebelumnya"
                >
                  <ChevronLeft size={16} strokeWidth={1.8} />
                </button>
                <h2 className="text-base font-semibold text-foreground">
                  {viewDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
                </h2>
                <button
                  onClick={nextMonth}
                  className="btn btn-secondary p-1.5"
                  aria-label="Bulan berikutnya"
                >
                  <ChevronRight size={16} strokeWidth={1.8} />
                </button>
              </div>

              <button
                onClick={() => {
                  setViewDate(new Date());
                  setSelectedDate(todayStr);
                }}
                className="btn btn-secondary text-xs"
              >
                Hari Ini
              </button>
            </header>

            {/* Days of Week Header */}
            <div className="relative z-10 mb-1.5 grid grid-cols-7 text-center text-xs font-medium text-muted-foreground">
              {DAY_LABELS.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Grid Cells */}
            <div className="relative z-10 grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[76px] sm:min-h-[88px] rounded-md bg-secondary/20" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const txs = txByDate[dateStr] ?? [];
                const dues = dueByDate[dateStr] ?? [];
                const bills = dues.filter((d) => d.kind === 'tagihan');
                const subs = dues.filter((d) => d.kind === 'langganan');
                const expenses = txs
                  .filter((t) => t.type === 'expense')
                  .reduce((s, t) => s + t.amount, 0);
                const isToday = dateStr === todayStr;
                const isSelected = dateStr === selectedDate;
                const hasDue = dues.length > 0;
                const hasBills = bills.length > 0;
                const hasSubs = subs.length > 0;
                const billTotal = bills.reduce((s, d) => s + d.amount, 0);
                const subTotal = subs.reduce((s, d) => s + d.amount, 0);

                return (
                  <button
                    key={day}
                    onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                    aria-pressed={isSelected}
                    aria-label={`${day} ${viewDate.toLocaleDateString('id-ID', { month: 'long' })}`}
                    style={
                      isSelected
                        ? {
                            backgroundImage: 'linear-gradient(135deg, #1d5fbf 0%, #0284c7 48%, #38bdf8 100%)', // taste-skill-ignore
                            boxShadow: '0 4px 18px -2px rgba(2, 132, 199, 0.45)', // taste-skill-ignore
                          }
                        : isToday
                        ? {
                            backgroundImage: 'linear-gradient(135deg, rgba(29, 95, 191, 0.08) 0%, rgba(56, 189, 248, 0.04) 100%)', // taste-skill-ignore
                          }
                        : undefined
                    }
                    className={`group relative flex min-h-[76px] sm:min-h-[88px] flex-col justify-between rounded-md p-1.5 sm:p-2 text-left transition-colors duration-150 overflow-hidden ${
                      isSelected
                        ? 'text-white border border-transparent shadow-[0_4px_16px_-2px_rgba(2,132,199,0.45)]'
                        : isToday
                        ? 'border-2 border-[#0284c7] dark:border-[#38bdf8] bg-card text-foreground hover:bg-secondary/40'
                        : hasBills
                        ? 'border border-amber-500/30 dark:border-amber-500/40 bg-amber-500/[0.04] dark:bg-amber-500/[0.08] text-foreground hover:bg-amber-500/[0.09]'
                        : hasSubs
                        ? 'border border-teal-500/30 dark:border-teal-500/40 bg-teal-500/[0.04] dark:bg-teal-500/[0.08] text-foreground hover:bg-teal-500/[0.09]'
                        : txs.length > 0
                        ? 'border border-border bg-card text-foreground hover:bg-secondary/50'
                        : 'border border-transparent text-muted-foreground hover:bg-secondary/40'
                    }`}
                  >
                    {/* Top line indicator for dues */}
                    {hasDue && !isSelected && (
                      <div
                        className="absolute inset-x-1 top-0 h-1 rounded-b"
                        style={{
                          backgroundImage:
                            hasBills && hasSubs
                              ? 'linear-gradient(90deg, #d97706 0%, #0284c7 50%, #2dd4bf 100%)' // taste-skill-ignore
                              : hasBills
                              ? 'linear-gradient(90deg, #d97706, #f59e0b)' // taste-skill-ignore
                              : 'linear-gradient(90deg, #0f766e, #2dd4bf)', // taste-skill-ignore
                        }}
                      />
                    )}

                    {/* Day Number and status badge */}
                    <div className="flex items-center justify-between w-full relative z-10">
                      <span
                        className={`num text-xs font-semibold ${
                          isSelected
                            ? 'text-white font-bold drop-shadow-xs'
                            : isToday
                            ? 'text-[#0284c7] dark:text-[#38bdf8] font-bold'
                            : 'text-foreground'
                        }`}
                      >
                        {day}
                      </span>

                      {/* Dual-ring halo marker */}
                      {isToday && !isSelected && (
                        <span
                          className="flex size-2.5 items-center justify-center rounded-full bg-[#0284c7]/20 dark:bg-[#38bdf8]/25 shrink-0"
                          title="Hari ini"
                        >
                          <span className="size-1 rounded-full bg-[#0284c7] dark:bg-[#38bdf8]" />
                        </span>
                      )}
                    </div>

                    {/* Bottom cell body: Structured micro-event pills */}
                    <div className="w-full relative z-10 mt-1">
                      {isSelected ? (
                        <div className="flex flex-col gap-0.5">
                          {hasBills && (
                            <div className="flex items-center justify-between gap-1 rounded bg-black/35 px-1 py-0.5 text-[11px] font-semibold text-white border-l-2 border-white/90">
                              <span className="truncate max-w-[55px] sm:max-w-none">{bills.length === 1 ? bills[0].name : `${bills.length} Tagihan`}</span>
                              <span className="tabular-nums shrink-0">{formatCompact(billTotal)}</span>
                            </div>
                          )}
                          {hasSubs && (
                            <div className="flex items-center justify-between gap-1 rounded bg-black/35 px-1 py-0.5 text-[11px] font-semibold text-white border-l-2 border-white/90">
                              <span className="truncate max-w-[55px] sm:max-w-none">{subs.length === 1 ? subs[0].name : `${subs.length} Subs`}</span>
                              <span className="tabular-nums shrink-0">{formatCompact(subTotal)}</span>
                            </div>
                          )}
                          {!hasDue && expenses > 0 && (
                            <div className="flex items-center justify-between text-[11px] text-white px-1 py-0.5 rounded bg-black/35 tabular-nums">
                              <span className="truncate">{txs.length} mutasi</span>
                              <span className="font-semibold">-{formatCompact(expenses)}</span>
                            </div>
                          )}
                        </div>
                      ) : hasDue ? (
                        <div className="flex flex-col gap-0.5">
                          {hasBills && (
                            <div className="flex items-center justify-between gap-1 rounded bg-amber-500/10 dark:bg-amber-500/20 px-1 py-0.5 border-l-2 border-[#d97706] text-[11px] font-semibold text-amber-800 dark:text-amber-300 leading-tight">
                              <span className="truncate max-w-[55px] sm:max-w-none">{bills.length === 1 ? bills[0].name : `${bills.length} Tagihan`}</span>
                              <span className="tabular-nums shrink-0">{formatCompact(billTotal)}</span>
                            </div>
                          )}
                          {hasSubs && (
                            <div className="flex items-center justify-between gap-1 rounded bg-teal-500/10 dark:bg-teal-500/20 px-1 py-0.5 border-l-2 border-[#0f766e] text-[11px] font-semibold text-teal-800 dark:text-teal-300 leading-tight">
                              <span className="truncate max-w-[55px] sm:max-w-none">{subs.length === 1 ? subs[0].name : `${subs.length} Subs`}</span>
                              <span className="tabular-nums shrink-0">{formatCompact(subTotal)}</span>
                            </div>
                          )}
                          {expenses > 0 && (
                            <div className="hidden sm:flex items-center justify-between text-[11px] text-muted-foreground px-0.5 tabular-nums">
                              <span>{txs.length} trx</span>
                              <span>-{formatCompact(expenses)}</span>
                            </div>
                          )}
                        </div>
                      ) : expenses > 0 ? (
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1 py-0.5 rounded bg-secondary/60 dark:bg-secondary/40 tabular-nums">
                          <span className="truncate">{txs.length} mutasi</span>
                          <span className="font-semibold text-foreground/80 dark:text-foreground/90">-{formatCompact(expenses)}</span>
                        </div>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Legend with Donut-Harmonized Swatches */}
          <div className="mt-5 pt-3.5 border-t border-border flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-xs shrink-0 shadow-xs"
                style={{ backgroundImage: 'linear-gradient(135deg, #1d5fbf, #38bdf8)' }} // taste-skill-ignore
              />
              <span>Tanggal dipilih</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="flex size-2.5 items-center justify-center rounded-xs border-2 border-[#0284c7] dark:border-[#38bdf8] bg-card shrink-0">
                <span className="size-1 rounded-full bg-[#0284c7] dark:bg-[#38bdf8]" />
              </span>
              <span>Hari ini</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-xs shrink-0"
                style={{ backgroundImage: 'linear-gradient(90deg, #0284c7, #7dd3fc)' }} // taste-skill-ignore
              />
              <span>Tagihan rutin</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-xs shrink-0"
                style={{ backgroundImage: 'linear-gradient(90deg, #0f766e, #2dd4bf)' }} // taste-skill-ignore
              />
              <span>Langganan digital</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-xs border border-border bg-card shrink-0" />
              <span>Mutasi transaksi</span>
            </span>
          </div>
        </section>

        {/* Right Detail Panel */}
        <section className="relative panel p-5 overflow-hidden flex flex-col justify-between">
          <div>
            {/* Top accent gradient */}
            <div
              className="absolute inset-x-0 top-0 h-[2.5px]"
              style={{ backgroundImage: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 50%, #2dd4bf 100%)' }} // taste-skill-ignore
            />

            {selectedDate ? (
              <div className="relative z-10">
                <header className="mb-4 flex items-start justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      {(() => {
                        const [y, m, d] = selectedDate.split('-').map(Number);
                        return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        });
                      })()}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {selectedDue.length} kewajiban jatuh tempo · {selectedTxs.length} mutasi tercatat
                      {selectedTotal > 0 && ` · ${formatCurrency(selectedTotal)} total pengeluaran`}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedDate(null)}
                    className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                    aria-label="Tutup detail tanggal"
                  >
                    <X size={16} strokeWidth={1.8} />
                  </button>
                </header>

                {/* Dues on Selected Date */}
                {selectedDue.length > 0 && (
                  <div className="mb-4 space-y-2">
                    <p className="text-xs font-semibold text-foreground">Kewajiban Jatuh Tempo</p>
                    <ul className="flex flex-col gap-2">
                      {selectedDue.map((d) => (
                        <li
                          key={`${d.kind}-${d.id}`}
                          className="relative flex items-center justify-between gap-3 rounded-md border border-border bg-secondary/30 p-2.5 pl-3.5"
                        >
                          {/* Vertical left gradient border strip */}
                          <div
                            className="absolute inset-y-1.5 left-1 w-1 rounded-full"
                            style={{
                              backgroundImage:
                                d.kind === 'tagihan'
                                  ? 'linear-gradient(180deg, #0284c7, #7dd3fc)' // taste-skill-ignore
                                  : 'linear-gradient(180deg, #0f766e, #2dd4bf)', // taste-skill-ignore
                            }}
                          />
                          <div className="min-w-0 flex-1 pl-1">
                            <p className="truncate text-xs font-semibold text-foreground">{d.name}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {d.kind === 'tagihan' ? d.payee : 'Langganan'}
                              {d.autopay ? ' · debit otomatis' : ''}
                            </p>
                          </div>
                          <span className="num shrink-0 text-xs font-bold tabular-nums text-foreground">
                            {formatCurrency(d.amount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Transactions on Selected Date */}
                <div>
                  <p className="text-xs font-semibold text-foreground mb-2">Mutasi Rekening</p>
                  {selectedTxs.length === 0 ? (
                    <p className="py-4 text-xs text-muted-foreground text-center rounded-md border border-dashed border-border">
                      Tidak ada mutasi transaksi pada tanggal ini.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-1.5">
                      {selectedTxs.map((tx) => (
                        <li
                          key={tx.id}
                          className="flex items-center justify-between gap-3 border-b border-rule py-2 last:border-0 hover:bg-secondary/20 transition-colors px-1"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-foreground">
                              {tx.description}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {tx.category} · {tx.account}
                            </p>
                          </div>
                          <span
                            className={`num shrink-0 text-xs font-semibold tabular-nums ${
                              tx.type === 'income' ? 'text-success' : 'text-foreground'
                            }`}
                          >
                            {tx.type === 'income' ? '+' : ''}
                            {formatCurrency(tx.amount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : (
              <div className="relative z-10">
                <header className="mb-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-foreground">Ringkasan Komitmen</h2>
                    <div className="flex items-center rounded-md border border-border bg-secondary/50 p-0.5 text-xs">
                      <button
                        onClick={() => setActiveTab('all')}
                        className={`rounded px-2 py-0.5 font-medium transition-colors ${
                          activeTab === 'all'
                            ? 'bg-card text-foreground font-semibold shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Semua
                      </button>
                      <button
                        onClick={() => setActiveTab('bills')}
                        className={`rounded px-2 py-0.5 font-medium transition-colors ${
                          activeTab === 'bills'
                            ? 'bg-card text-foreground font-semibold shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Tagihan
                      </button>
                      <button
                        onClick={() => setActiveTab('subs')}
                        className={`rounded px-2 py-0.5 font-medium transition-colors ${
                          activeTab === 'subs'
                            ? 'bg-card text-foreground font-semibold shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Langganan
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Distribusi pengeluaran terjadwal bulan {viewDate.toLocaleDateString('id-ID', { month: 'long' })}
                  </p>
                </header>

                {/* ── Visual Donut Chart identical to the user's uploaded dashboard style ── */}
                {commitmentSlices.length > 0 && (
                  <div className="my-3 flex flex-col items-center justify-center rounded-lg border border-border bg-secondary/20 py-3.5 px-2">
                    <DonutChart
                      slices={commitmentSlices}
                      size={195}
                      centerLabel="Total komitmen"
                      subLabel={`${state.bills.length + state.subscriptions.length} terjadwal`}
                      format={(v) => formatCurrency(v)}
                    />
                  </div>
                )}

                {/* Commitment List Items */}
                <ul className="flex flex-col gap-2 max-h-[280px] overflow-y-auto pr-0.5">
                  {activeTab !== 'subs' &&
                    state.bills.map((b) => (
                      <li
                        key={b.id}
                        className="relative flex items-center justify-between gap-3 rounded-md border border-border bg-card p-2.5 pl-3.5 hover:bg-secondary/20 transition-colors"
                      >
                        {/* Vertical left gradient strip - Sky from Donut Arc 1 */}
                        <div
                          className="absolute inset-y-1.5 left-1 w-1 rounded-full"
                          style={{ backgroundImage: 'linear-gradient(180deg, #0284c7, #7dd3fc)' }} // taste-skill-ignore
                        />
                        <div className="min-w-0 flex-1 pl-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-xs font-semibold text-foreground">{b.name}</p>
                            {b.autopay && (
                              <span className="rounded bg-sky-500/10 px-1 py-0.2 text-[11px] font-semibold text-sky-800 dark:text-sky-300">
                                Auto
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Tanggal {b.dueDay} · {b.payee}
                          </p>
                        </div>
                        <span className="num shrink-0 text-xs font-bold tabular-nums text-foreground">
                          {formatCurrency(b.amount)}
                        </span>
                      </li>
                    ))}

                  {activeTab !== 'bills' &&
                    state.subscriptions.map((s) => (
                      <li
                        key={s.id}
                        className="relative flex items-center justify-between gap-3 rounded-md border border-border bg-card p-2.5 pl-3.5 hover:bg-secondary/20 transition-colors"
                      >
                        {/* Vertical left gradient strip - Teal from Donut Arc 2 */}
                        <div
                          className="absolute inset-y-1.5 left-1 w-1 rounded-full"
                          style={{ backgroundImage: 'linear-gradient(180deg, #0f766e, #2dd4bf)' }} // taste-skill-ignore
                        />
                        <div className="min-w-0 flex-1 pl-1">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {s.serviceName}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {s.billingCycle} · {s.nextBillingDate}
                          </p>
                        </div>
                        <span className="num shrink-0 text-xs font-bold tabular-nums text-foreground">
                          {formatCurrency(s.price)}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>Total komitmen</span>
            <span className="num font-bold tabular-nums text-foreground">
              {formatCurrency(
                activeTab === 'bills'
                  ? monthTotal
                  : activeTab === 'subs'
                  ? Math.round(monthSubsTotal)
                  : grandTotal,
              )}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
