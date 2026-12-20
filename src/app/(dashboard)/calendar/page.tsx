'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/constants';
import { ChevronLeft, ChevronRight, X, CalendarDays, ReceiptText, Repeat2, ArrowLeftRight } from 'lucide-react';
import type { Transaction } from '@/types';
import styles from './calendar.module.css';

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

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

  const details = useRef<HTMLElement>(null);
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
      const day = Math.min(b.dueDay, daysInMonth);
      const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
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
  }, [state.bills, state.subscriptions, viewDate, daysInMonth]);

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

  function moveMonth(offset: number) {
    setViewDate(new Date(year, month + offset, 1));
    setSelectedDate(null);
  }


  const monthTotal = state.bills.reduce((s, b) => s + b.amount, 0);
  const monthSubsTotal = state.subscriptions.reduce((s, x) => {
    if (x.billingCycle === 'Bulanan') return s + x.price;
    if (x.billingCycle === 'Triwulan') return s + x.price / 3;
    return s + x.price / 12;
  }, 0);
  const grandTotal = monthTotal + Math.round(monthSubsTotal);


  const monthName = viewDate.toLocaleDateString('id-ID', { month: 'long' });
  const agenda = Object.entries(dueByDate).sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([date, items]) => items.map(item => ({ ...item, date })));
  const visibleAgenda = agenda.filter(item => activeTab === 'all' ||
    item.kind === (activeTab === 'bills' ? 'tagihan' : 'langganan'));
  const monthSpending = Object.values(txByDate).flat().reduce((total, tx) =>
    total + (tx.type === 'expense' ? tx.amount : 0), 0);
  const selected = selectedDate ? new Date(selectedDate + 'T12:00:00') : null;

  function selectDay(date: string) {
    setSelectedDate(date);
    if (window.matchMedia('(max-width: 1279px)').matches) {
      details.current?.scrollIntoView({ block: 'start' });
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.title}>
        <h1>Kalender keuangan</h1>
        <p>Tagihan, langganan, dan transaksi harian.</p>
      </header>

      <div className={styles.layout}>
        <section aria-label="Kalender bulanan" className={styles.planner}>
          <header className={styles.cover}>
            <div className={styles.binding} aria-hidden="true"><i /><i /><i /></div>
            <h2 aria-live="polite">{monthName} <span>{year}</span></h2>
            <div className={styles.controls}>
              <button aria-label="Bulan sebelumnya" onClick={() => moveMonth(-1)}><ChevronLeft size={17} /></button>
              <button onClick={() => { setViewDate(new Date()); selectDay(todayStr); }}>Hari ini</button>
              <button aria-label="Bulan berikutnya" onClick={() => moveMonth(1)}><ChevronRight size={17} /></button>
            </div>
          </header>
          <div className={styles.week}>{DAY_LABELS.map(day => <span key={day}>{day}</span>)}</div>
          <div className={styles.grid}>
            {Array.from({ length: firstDay }, (_, i) => <div className={styles.blank} key={'before' + i} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const key = [year, String(month + 1).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
              const dues = dueByDate[key] ?? [];
              const txs = txByDate[key] ?? [];
              const labels = [
                ...dues.map(item => ({ kind: item.kind, text: item.name })),
                ...(txs.length ? [{ kind: 'mutasi', text: txs.length + ' mutasi' }] : []),
              ];
              return (
                <button key={day} className={styles.day} data-weekend={(i + firstDay) % 7 === 0 || (i + firstDay) % 7 === 6}
                  aria-current={key === todayStr ? 'date' : undefined} aria-pressed={selectedDate === key}
                  aria-label={[`${day} ${monthName} ${year}`, ...labels.map(label => label.text)].join(', ')}
                  onClick={() => selectedDate === key ? setSelectedDate(null) : selectDay(key)}>
                  <span className={styles.number}>{day}</span>
                  <span className={styles.markers} aria-hidden="true">
                    {labels[0] && <span className={styles.event} data-kind={labels[0].kind}>
                      <i className={styles.mark} data-kind={labels[0].kind} /><span>{labels[0].text}</span>
                    </span>}
                    {labels.length > 1 && <small>+{labels.length - 1}</small>}
                  </span>
                </button>
              );
            })}
            {Array.from({ length: (7 - (firstDay + daysInMonth) % 7) % 7 }, (_, i) => <div key={'after' + i} className={styles.blank} />)}
          </div>
          <footer className={styles.legend}>
            {['tagihan', 'langganan', 'mutasi'].map(kind => <span key={kind}><i className={styles.mark} data-kind={kind} />{kind}</span>)}
          </footer>
        </section>

        <aside ref={details} className={styles.aside}>
          <section className={styles.agenda} aria-label="Agenda keuangan">
            <header className={styles.agendaHead}>
              <div><CalendarDays size={19} /><h2>{selected ? selected.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Agenda bulan ini'}</h2></div>
              {selected && <button aria-label="Tutup detail tanggal" onClick={() => setSelectedDate(null)}><X size={18} /></button>}
            </header>
            {selected ? (
              <>
                {selectedDue.map(item => <div className={styles.row} key={item.kind + item.id}>
                  <i className={styles.mark} data-kind={item.kind} />
                  <div><strong>{item.name}</strong><small>{item.payee}{item.autopay && ' · Debit otomatis'}</small></div>
                  <b>{formatCurrency(item.amount)}</b>
                </div>)}
                {selectedTxs.map(tx => <div key={tx.id} className={styles.row}><ArrowLeftRight size={14} />
                  <div><strong>{tx.description}</strong><small>{tx.category} · {tx.account}</small></div>
                  <b>{tx.type === 'income' ? '+' : tx.type === 'expense' ? '−' : ''}{formatCurrency(tx.amount)}</b>
                </div>)}
                {!selectedDue.length && !selectedTxs.length && <p className={styles.empty}>Belum ada jadwal atau transaksi pada tanggal ini.</p>}
                {selectedTotal > 0 && <p className={styles.total}>Pengeluaran harian <b>{formatCurrency(selectedTotal)}</b></p>}
              </>
            ) : (
              <>
                <div className={styles.tabs}>
                  {(['all', 'bills', 'subs'] as const).map((tab, i) =>
                    <button key={tab} aria-pressed={activeTab === tab} onClick={() => setActiveTab(tab)}>{['Semua', 'Tagihan', 'Langganan'][i]}</button>)}
                </div>
                {visibleAgenda.length ? <div className={styles.list}>{visibleAgenda.map(item =>
                  <button className={styles.row} key={item.kind + item.id} onClick={() => selectDay(item.date)}>
                    <span className={styles.stamp} data-kind={item.kind}>{Number(item.date.slice(-2))}</span>
                    <div><strong>{item.name}</strong><small>{item.kind}{item.autopay && ' · Debit otomatis'}</small></div>
                    <b>{formatCurrency(item.amount)}</b>
                  </button>)}</div> : <p className={styles.empty}>Belum ada {activeTab === 'subs' ? 'langganan' : activeTab === 'bills' ? 'tagihan' : 'jatuh tempo'} di bulan {monthName}.</p>}
              </>
            )}
          </section>
          <section className={styles.summary}>
            <h2>Komitmen per bulan</h2>
            <p className={styles.figure}>{formatCurrency(grandTotal)}</p>
            {grandTotal > 0 && <div aria-hidden="true" className={styles.share}><i style={{width: `${monthTotal / grandTotal * 100}%`}} /></div>}
            <dl>
              <div><dt><ReceiptText size={15} /> Tagihan rutin</dt><dd>{formatCurrency(monthTotal)}</dd></div>
              <div><dt><Repeat2 size={15} /> Rata-rata langganan</dt><dd>{formatCurrency(Math.round(monthSubsTotal))}</dd></div>
            </dl>
          </section>
          <p className={styles.total}>Pengeluaran {monthName}<b>{formatCurrency(monthSpending)}</b></p>
        </aside>
      </div>
    </div>
  );
}
