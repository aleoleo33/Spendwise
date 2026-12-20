'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency, EXPENSE_CATEGORIES } from '@/lib/constants';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Budget } from '@/types';

const schema = z.object({
  category: z.string().min(1, 'Category is required'),
  monthlyLimit: z.preprocess((v) => Number(v), z.number().positive()),
  month: z.string().min(1, 'Month is required'),
});
type FormData = z.infer<typeof schema>;

function generateId() { return Math.random().toString(36).substring(2, 11); }

function BudgetForm({ budget, onClose }: { budget?: Budget | null; onClose: () => void }) {
  const { dispatch } = useFinance();
  const currentMonth = new Date().toISOString().slice(0, 7);
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      category: budget?.category ?? '',
      monthlyLimit: budget?.monthlyLimit ?? 0,
      month: budget?.month ?? currentMonth
    },
  });

  const onSubmit = (data: FormData) => {
    const b: Budget = { id: budget?.id ?? generateId(), ...data, category: data.category as Budget['category'] };
    dispatch({ type: budget ? 'UPDATE_BUDGET' : 'ADD_BUDGET', payload: b });
    onClose();
  };

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="modal p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-foreground">{budget ? 'Edit Budget' : 'New Monthly Budget'}</h2>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-secondary text-muted-foreground"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Expense Category</label>
            <select {...register('category')} className="input bg-card">
              <option value="">Select category</option>
              {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            {errors.category && <p className="text-xs text-destructive mt-1">Required</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Monthly Ceiling (Rp)</label>
            <input {...register('monthlyLimit')} type="number" className="input tabular-nums" />
            {errors.monthlyLimit && <p className="text-xs text-destructive mt-1">Must be positive</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Target Month</label>
            <input {...register('month')} type="month" className="input" />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn btn-primary flex-1">{budget ? 'Save Changes' : 'Establish Budget'}</button>
          </div>
        </form>
      </div>
    </>
  );
}

export default function BudgetsPage() {
  const { state, dispatch, getBudgetSpent } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);

  const handleDelete = (id: string) => {
    if (confirm('Delete this budget limit?')) dispatch({ type: 'DELETE_BUDGET', payload: id });
  };

  return (
    <div className="space-y-6 max-w-[1520px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">Budgets</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Category ceilings and expenditure monitoring</p>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn btn-primary self-start sm:self-auto">
          <Plus size={15} /> Add Budget
        </button>
      </div>

      {state.budgets.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          Belum ada anggaran. Tambahkan batas pengeluaran pertama untuk mulai memantau.
        </p>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {state.budgets.map((budget) => {
          const spent = getBudgetSpent(budget.category, budget.month);
          const pct = Math.min(100, Math.round((spent / budget.monthlyLimit) * 100));
          const remaining = budget.monthlyLimit - spent;
          const isOver = spent > budget.monthlyLimit;

          return (
            <div key={budget.id} className="card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">{budget.category}</h2>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{budget.month}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setEditing(budget); setShowForm(true); }}
                      className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground"
                      title="Edit"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(budget.id)}
                      className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-destructive"
                      title="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 mb-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Expended</span>
                    <span className={`font-semibold tabular-nums ${isOver ? 'text-destructive' : 'text-foreground'}`}>
                      {formatCurrency(spent)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Authorized Limit</span>
                    <span className="font-medium text-foreground tabular-nums">
                      {formatCurrency(budget.monthlyLimit)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Remaining Margin</span>
                    <span className={`font-medium tabular-nums ${remaining < 0 ? 'text-destructive' : 'text-foreground'}`}>
                      {remaining < 0 ? '-' : ''}{formatCurrency(Math.abs(remaining))}{remaining < 0 ? ' (Deficit)' : ''}
                    </span>
                  </div>
                </div>

                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isOver ? 'bg-destructive' : 'bg-[#1d5fbf]'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Utilization</span>
                <span className={`font-semibold tabular-nums ${isOver ? 'text-destructive' : 'text-foreground'}`}>
                  {pct}% of ceiling
                </span>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {showForm && <BudgetForm budget={editing} onClose={() => setShowForm(false)} />}
    </div>
  );
}
