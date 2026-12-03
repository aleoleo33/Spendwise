'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency, formatShortDate } from '@/lib/constants';
import { Pencil, Trash2, ChevronLeft, ChevronRight, Paperclip, Receipt } from 'lucide-react';
import ReceiptPreviewDialog from '@/components/transactions/ReceiptPreviewDialog';
import type { Transaction } from '@/types';

interface Props {
  onEdit: (tx: Transaction) => void;
  limit?: number;
}

const PAGE_SIZE = 10;

export default function TransactionTable({ onEdit, limit }: Props) {
  const { state, dispatch } = useFinance();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense' | 'transfer'>('all');
  const [selectedReceiptTx, setSelectedReceiptTx] = useState<Transaction | null>(null);

  const filtered = state.transactions.filter((t) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      t.description.toLowerCase().includes(q) ||
      (typeof t.category === 'string' && t.category.toLowerCase().includes(q)) ||
      t.account.toLowerCase().includes(q) ||
      (t.destinationAccount && t.destinationAccount.toLowerCase().includes(q));
    const matchType = filterType === 'all' || t.type === filterType;
    return matchSearch && matchType;
  });

  const paged = limit
    ? filtered.slice(0, limit)
    : filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const handleDelete = (id: string) => {
    if (confirm('Hapus transaksi ini?')) dispatch({ type: 'DELETE_TRANSACTION', payload: id });
  };

  return (
    <div className="flex flex-col gap-3">
      {!limit && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className="input flex-1 text-sm"
            placeholder="Cari keterangan, kategori, atau rekening..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          />
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'income', 'expense', 'transfer'] as const).map((type) => (
              <button
                key={type}
                onClick={() => { setFilterType(type); setPage(0); }}
                aria-pressed={filterType === type}
                className={`btn px-3 ${filterType === type ? 'btn-primary' : 'btn-secondary'}`}
              >
                {type === 'all'
                  ? 'Semua'
                  : type === 'income'
                  ? 'Masuk'
                  : type === 'expense'
                  ? 'Keluar'
                  : 'Transfer'}
              </button>
            ))}
          </div>
        </div>
      )}

      {paged.length === 0 ? (
        <p className="rounded-md border border-dashed border-border px-3 py-8 text-center text-sm text-muted-foreground">
          Tidak ada transaksi yang cocok.
        </p>
      ) : (
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Transaksi terbaru</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="px-5 py-2 text-left font-normal text-muted-foreground">Tanggal</th>
                <th scope="col" className="px-3 py-2 text-left font-normal text-muted-foreground">Keterangan</th>
                <th scope="col" className="px-3 py-2 text-left font-normal text-muted-foreground">Kategori</th>
                <th scope="col" className="hidden px-3 py-2 text-left font-normal text-muted-foreground md:table-cell">Rekening</th>
                <th scope="col" className="px-3 py-2 text-right font-normal text-muted-foreground">Jumlah</th>
                <th scope="col" className="px-5 py-2 text-right font-normal text-muted-foreground">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {paged.map((tx) => (
                <tr key={tx.id} className="border-b border-rule transition-colors last:border-0 hover:bg-muted/50">
                  <td className="num whitespace-nowrap px-5 py-2.5 text-muted-foreground">
                    {formatShortDate(tx.date)}
                  </td>
                  <td className="max-w-[240px] px-3 py-2.5 text-foreground">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate">{tx.description}</span>
                      {tx.receiptUrl && (
                        <button
                          type="button"
                          onClick={() => setSelectedReceiptTx(tx)}
                          className="inline-flex shrink-0 items-center gap-1 rounded bg-secondary/80 hover:bg-secondary border border-border/80 px-1.5 py-0.5 text-[11px] font-medium text-foreground transition-colors cursor-pointer"
                          title="Lihat struk belanja"
                          aria-label={`Lihat struk belanja untuk ${tx.description}`}
                        >
                          <Paperclip size={11} strokeWidth={2} className="text-primary" />
                          <span className="hidden sm:inline">Struk</span>
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <span className="badge">
                      {tx.type === 'transfer' ? 'Transfer' : tx.category || '–'}
                    </span>
                  </td>
                  <td className="hidden whitespace-nowrap px-3 py-2.5 text-muted-foreground md:table-cell">
                    {tx.type === 'transfer' && tx.destinationAccount ? (
                      <span className="inline-flex items-center gap-1">
                        <span>{tx.account}</span>
                        <span className="text-muted-foreground/60">→</span>
                        <span>{tx.destinationAccount}</span>
                      </span>
                    ) : (
                      tx.account
                    )}
                  </td>
                  <td
                    className={`num whitespace-nowrap px-3 py-2.5 text-right font-medium ${
                      tx.type === 'income'
                        ? 'text-success'
                        : tx.type === 'transfer'
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-foreground'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄ ' : ''}
                    {formatCurrency(tx.amount)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-2.5 text-right">
                    <span className="inline-flex items-center gap-0.5">
                      {tx.receiptUrl && (
                        <button
                          type="button"
                          onClick={() => setSelectedReceiptTx(tx)}
                          className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                          aria-label={`Lihat struk ${tx.description}`}
                          title="Lihat lampiran struk"
                        >
                          <Receipt size={13} strokeWidth={1.6} />
                        </button>
                      )}
                      <button
                        onClick={() => onEdit(tx)}
                        className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                        aria-label={`Ubah ${tx.description}`}
                      >
                        <Pencil size={13} strokeWidth={1.6} />
                      </button>
                      <button
                        onClick={() => handleDelete(tx.id)}
                        className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive cursor-pointer"
                        aria-label={`Hapus ${tx.description}`}
                      >
                        <Trash2 size={13} strokeWidth={1.6} />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!limit && totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span className="num">
            Menampilkan {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} dari {filtered.length} transaksi
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="btn btn-secondary p-1.5 disabled:opacity-40"
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="num px-1 font-medium text-foreground">
              {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="btn btn-secondary p-1.5 disabled:opacity-40"
              aria-label="Halaman berikutnya"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Receipt Modal Preview */}
      <ReceiptPreviewDialog
        transaction={selectedReceiptTx}
        open={!!selectedReceiptTx}
        onClose={() => setSelectedReceiptTx(null)}
        onOpenChange={(open) => {
          if (!open) setSelectedReceiptTx(null);
        }}
      />
    </div>
  );
}
