'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency, formatDate } from '@/lib/constants';
import { Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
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
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');

  const filtered = state.transactions.filter((t) => {
    const matchSearch =
      !search ||
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase()) ||
      t.account.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'all' || t.type === filterType;
    return matchSearch && matchType;
  });

  const paged = limit ? filtered.slice(0, limit) : filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const handleDelete = (id: string) => {
    if (confirm('Delete this transaction record?')) {
      dispatch({ type: 'DELETE_TRANSACTION', payload: id });
    }
  };

  return (
    <div className="space-y-3">
      {!limit && (
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            className="input flex-1 text-xs"
            placeholder="Filter by payee, category, or account..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          />
          <div className="flex gap-1.5">
            {(['all', 'income', 'expense'] as const).map((type) => (
              <button
                key={type}
                onClick={() => { setFilterType(type); setPage(0); }}
                className={`btn px-3 py-1.5 capitalize text-xs ${
                  filterType === type ? 'btn-primary' : 'btn-secondary'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded border border-border">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-secondary/50 text-muted-foreground">
              <th className="text-left px-3.5 py-2.5 font-medium">Date</th>
              <th className="text-left px-3.5 py-2.5 font-medium">Description</th>
              <th className="text-left px-3.5 py-2.5 font-medium">Category</th>
              <th className="text-left px-3.5 py-2.5 font-medium hidden md:table-cell">Account</th>
              <th className="text-left px-3.5 py-2.5 font-medium hidden lg:table-cell">Method</th>
              <th className="text-right px-3.5 py-2.5 font-medium">Amount</th>
              <th className="text-right px-3.5 py-2.5 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-10 text-muted-foreground">
                  No records match the filter criteria.
                </td>
              </tr>
            ) : (
              paged.map((tx) => (
                <tr key={tx.id} className="hover:bg-muted/40 transition-colors">
                  <td className="px-3.5 py-2.5 text-muted-foreground whitespace-nowrap tabular-nums">
                    {formatDate(tx.date)}
                  </td>
                  <td className="px-3.5 py-2.5 font-medium text-foreground max-w-[200px] truncate">
                    {tx.description}
                  </td>
                  <td className="px-3.5 py-2.5 whitespace-nowrap">
                    <span className="badge">
                      {tx.category}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-muted-foreground hidden md:table-cell whitespace-nowrap">
                    {tx.account}
                  </td>
                  <td className="px-3.5 py-2.5 text-muted-foreground hidden lg:table-cell whitespace-nowrap">
                    {tx.paymentMethod}
                  </td>
                  {/* Quiet polarity: income green with +, ordinary expenses in ink */}
                  <td
                    className={`px-3.5 py-2.5 text-right font-medium tabular-nums whitespace-nowrap ${
                      tx.type === 'income' ? 'text-success' : 'text-foreground'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : ''}{formatCurrency(tx.amount)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => onEdit(tx)}
                        className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground"
                        title="Edit record"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(tx.id)}
                        className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-destructive"
                        title="Delete record"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!limit && totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
          <span className="tabular-nums">
            Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length} entries
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="btn btn-secondary p-1.5 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="tabular-nums px-2 font-medium text-foreground">
              {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="btn btn-secondary p-1.5 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
