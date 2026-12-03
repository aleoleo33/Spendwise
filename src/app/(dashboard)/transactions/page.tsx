'use client';

import React, { useState } from 'react';
import TransactionTable from '@/components/transactions/TransactionTable';
import TransactionForm from '@/components/transactions/TransactionForm';
import type { Transaction } from '@/types';
import { Plus } from 'lucide-react';

export default function TransactionsPage() {
  const [showForm, setShowForm] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const openEdit = (tx: Transaction) => { setEditingTx(tx); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditingTx(null); };

  return (
    <div className="space-y-6 max-w-[1520px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">General Ledger</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Chronological record of transactions across all linked accounts</p>
        </div>
        <button
          onClick={() => { setEditingTx(null); setShowForm(true); }}
          className="btn btn-primary self-start sm:self-auto"
        >
          <Plus size={15} /> Add Transaction
        </button>
      </div>

      <div className="card p-5">
        <TransactionTable onEdit={openEdit} />
      </div>

      {showForm && <TransactionForm transaction={editingTx} onClose={closeForm} />}
    </div>
  );
}
