'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/constants';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Account } from '@/types';
import { ACCOUNT_COLORS } from '@/lib/constants';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: z.enum(['Bank', 'E-Wallet', 'Cash']),
  initialBalance: z.preprocess((v) => Number(v), z.number().min(0)),
  color: z.string(),
});
type FormData = z.infer<typeof schema>;

function generateId() { return Math.random().toString(36).substring(2, 11); }

function AccountForm({ account, onClose }: { account?: Account | null; onClose: () => void }) {
  const { dispatch } = useFinance();
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      name: account?.name ?? '',
      type: account?.type ?? 'Bank',
      initialBalance: account?.initialBalance ?? 0,
      color: account?.color ?? ACCOUNT_COLORS[0],
    },
  });
  const selectedColor = watch('color');

  const onSubmit = (data: FormData) => {
    const acc: Account = { id: account?.id ?? generateId(), ...data };
    dispatch({ type: account ? 'UPDATE_ACCOUNT' : 'ADD_ACCOUNT', payload: acc });
    onClose();
  };

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="modal p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-foreground">{account ? 'Edit Account' : 'Add Account'}</h2>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-secondary text-muted-foreground"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Account Identifier</label>
            <input {...register('name')} className="input" placeholder="e.g. BCA, Jago, GoPay" />
            {errors.name && <p className="text-xs text-destructive mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Account Type</label>
            <select {...register('type')} className="input bg-card">
              {['Bank', 'E-Wallet', 'Cash'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Opening Balance (Rp)</label>
            <input {...register('initialBalance')} type="number" className="input tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Indicator Swatch</label>
            <div className="flex gap-2 flex-wrap">
              {ACCOUNT_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setValue('color', c)}
                  style={{ background: c }}
                  className={`w-7 h-7 rounded-full transition-transform ${selectedColor === c ? 'ring-2 ring-offset-2 ring-foreground scale-110' : ''}`}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn btn-primary flex-1">{account ? 'Save Changes' : 'Create Account'}</button>
          </div>
        </form>
      </div>
    </>
  );
}

export default function AccountsPage() {
  const { state, dispatch, getAccountBalance } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);

  const handleDelete = (id: string) => {
    if (confirm('Delete this account record?')) dispatch({ type: 'DELETE_ACCOUNT', payload: id });
  };

  const totalBalance = state.accounts.reduce((sum, acc) => sum + getAccountBalance(acc.name), 0);

  return (
    <div className="space-y-6 max-w-[1520px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">Accounts</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Total Liquid Balance: <span className="font-semibold text-foreground tabular-nums">{formatCurrency(totalBalance)}</span> across {state.accounts.length} accounts
          </p>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn btn-primary self-start sm:self-auto">
          <Plus size={15} /> Add Account
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {state.accounts.map(acc => {
          const balance = getAccountBalance(acc.name);
          const txCount = state.transactions.filter(t => t.account === acc.name).length;
          return (
            <div key={acc.id} className="card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-8 h-8 rounded flex items-center justify-center text-white font-bold text-xs" style={{ background: acc.color }}>
                    {acc.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setEditing(acc); setShowForm(true); }}
                      className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground"
                      title="Edit"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(acc.id)}
                      className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-destructive"
                      title="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <p className="text-sm font-semibold text-foreground">{acc.name}</p>
                <p className="text-[11px] text-muted-foreground mb-3">{acc.type}</p>
                <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">{formatCurrency(balance)}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                <span>Postings</span>
                <span className="font-medium text-foreground tabular-nums">{txCount} transactions</span>
              </div>
            </div>
          );
        })}
      </div>

      {showForm && <AccountForm account={editing} onClose={() => setShowForm(false)} />}
    </div>
  );
}
