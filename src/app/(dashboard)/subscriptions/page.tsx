'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency, formatDate, BILLING_CYCLES } from '@/lib/constants';
import { Plus, Pencil, Trash2, X, RefreshCw, Film, Music, Tv, Bot, Cloud, Box } from 'lucide-react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Subscription } from '@/types';

function renderServiceIcon(serviceName: string) {
  const s = serviceName.toLowerCase();
  if (s.includes('netflix')) return <Film size={18} className="text-foreground" />;
  if (s.includes('spotify')) return <Music size={18} className="text-foreground" />;
  if (s.includes('youtube')) return <Tv size={18} className="text-foreground" />;
  if (s.includes('chatgpt') || s.includes('ai')) return <Bot size={18} className="text-foreground" />;
  if (s.includes('icloud') || s.includes('cloud')) return <Cloud size={18} className="text-foreground" />;
  return <Box size={18} className="text-foreground" />;
}

const schema = z.object({
  serviceName: z.string().min(1, 'Service name is required'),
  price: z.preprocess((v) => Number(v), z.number().positive()),
  billingCycle: z.enum(['Monthly', 'Quarterly', 'Yearly']),
  nextBillingDate: z.string().min(1, 'Date is required'),
  category: z.string().min(1),
});
type FormData = z.infer<typeof schema>;

function generateId() { return Math.random().toString(36).substring(2, 11); }

function SubForm({ sub, onClose }: { sub?: Subscription | null; onClose: () => void }) {
  const { dispatch } = useFinance();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      serviceName: sub?.serviceName ?? '',
      price: sub?.price ?? 0,
      billingCycle: sub?.billingCycle ?? 'Monthly',
      nextBillingDate: sub?.nextBillingDate?.split('T')[0] ?? '',
      category: sub?.category ?? 'Entertainment'
    },
  });

  const onSubmit = (data: FormData) => {
    const s: Subscription = { id: sub?.id ?? generateId(), ...data };
    dispatch({ type: sub ? 'UPDATE_SUBSCRIPTION' : 'ADD_SUBSCRIPTION', payload: s });
    onClose();
  };

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="modal p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-foreground">{sub ? 'Edit Subscription' : 'New Subscription'}</h2>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-secondary text-muted-foreground"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Service Name</label>
            <input {...register('serviceName')} className="input" placeholder="e.g. Netflix, Spotify, iCloud" />
            {errors.serviceName && <p className="text-xs text-destructive mt-1">Required</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Price (Rp)</label>
              <input {...register('price')} type="number" className="input tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Billing Cadence</label>
              <select {...register('billingCycle')} className="input bg-card">
                {BILLING_CYCLES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Next Renewal Date</label>
            <input {...register('nextBillingDate')} type="date" className="input" />
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Cost Center / Category</label>
            <select {...register('category')} className="input bg-card">
              {['Entertainment', 'Education', 'Bills', 'Productivity', 'Other'].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn btn-primary flex-1">{sub ? 'Save Changes' : 'Add Subscription'}</button>
          </div>
        </form>
      </div>
    </>
  );
}

export default function SubscriptionsPage() {
  const { state, dispatch } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);

  const totalMonthly = state.subscriptions.reduce((sum, s) => {
    if (s.billingCycle === 'Monthly') return sum + s.price;
    if (s.billingCycle === 'Quarterly') return sum + s.price / 3;
    if (s.billingCycle === 'Yearly') return sum + s.price / 12;
    return sum;
  }, 0);

  const handleDelete = (id: string) => {
    if (confirm('Delete this subscription entry?')) dispatch({ type: 'DELETE_SUBSCRIPTION', payload: id });
  };

  return (
    <div className="space-y-6 max-w-[1520px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">Subscriptions</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Active recurring services · <span className="text-foreground font-semibold tabular-nums">{formatCurrency(Math.round(totalMonthly))}/mo commitment</span>
          </p>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn btn-primary self-start sm:self-auto">
          <Plus size={15} /> Add Subscription
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {state.subscriptions.map((sub) => {
          const daysLeft = Math.ceil((new Date(sub.nextBillingDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          const monthlyEq = sub.billingCycle === 'Monthly' ? sub.price : sub.billingCycle === 'Quarterly' ? sub.price / 3 : sub.price / 12;

          return (
            <div key={sub.id} className="card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded bg-secondary flex items-center justify-center border border-border">
                      {renderServiceIcon(sub.serviceName)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{sub.serviceName}</p>
                      <p className="text-[11px] text-muted-foreground">{sub.category}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setEditing(sub); setShowForm(true); }}
                      className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground"
                      title="Edit"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(sub.id)}
                      className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-destructive"
                      title="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="my-3">
                  <p className="text-xl font-bold tracking-tight text-foreground tabular-nums">
                    {formatCurrency(sub.price)}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                    <RefreshCw size={12} />
                    <span>{sub.billingCycle}</span>
                    {sub.billingCycle !== 'Monthly' && (
                      <span className="tabular-nums">· ~{formatCurrency(Math.round(monthlyEq))}/mo equivalent</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Next Posting</span>
                <div className="text-right">
                  <span className={`font-medium tabular-nums ${daysLeft <= 7 ? 'text-destructive' : 'text-foreground'}`}>
                    {daysLeft > 0 ? `in ${daysLeft} days` : 'Due today'}
                  </span>
                  <p className="text-[11px] text-muted-foreground tabular-nums">{formatDate(sub.nextBillingDate)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {showForm && <SubForm sub={editing} onClose={() => setShowForm(false)} />}
    </div>
  );
}
