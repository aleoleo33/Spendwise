'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency, formatSigned } from '@/lib/constants';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import type { Account } from '@/types';
import AccountForm from '@/components/accounts/AccountForm';
import AccountCard from '@/components/accounts/AccountCard';

export default function AccountsPage() {
  const { balances, totalBalance, dispatch } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);

  const handleDelete = (account: Account) => {
    if (confirm(`Hapus rekening "${account.name}"?`)) dispatch({ type: 'DELETE_ACCOUNT', payload: account.id });
  };

  return (
    <div className="mx-auto max-w-[1360px]">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Rekening</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Saldo likuid {formatCurrency(totalBalance)} di {balances.length} rekening
          </p>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn btn-primary">
          <Plus size={15} strokeWidth={1.8} />
          Tambah rekening
        </button>
      </div>

      {balances.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          Belum ada rekening. Tambahkan rekening pertama untuk mulai mencatat saldo.
        </p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-4">
          {balances.map((row) => {
            const acc = row.account;
            return (
              <div key={acc.id} className="min-w-0 rounded-[20px] border bg-card p-2.5">
                <AccountCard row={row} />
                <div className="flex items-center justify-between gap-2 px-1.5 pt-2.5 pb-1">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground" title={acc.institution}>{acc.institution}</p>
                    <p className="num mt-0.5 text-xs text-muted-foreground">
                      {acc.type} · {formatSigned(row.inflow - row.outflow)} bersih
                    </p>
                  </div>
                  <span className="flex shrink-0 gap-0.5">
                    <button
                      onClick={() => { setEditing(acc); setShowForm(true); }}
                      className="grid size-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      aria-label={`Ubah ${acc.name}`}
                    >
                      <Pencil size={16} strokeWidth={1.6} />
                    </button>
                    <button
                      onClick={() => handleDelete(acc)}
                      className="grid size-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                      aria-label={`Hapus ${acc.name}`}
                    >
                      <Trash2 size={16} strokeWidth={1.6} />
                    </button>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && <AccountForm account={editing} onClose={() => setShowForm(false)} />}
    </div>
  );
}
