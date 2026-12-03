'use client';

import React, { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency, formatDate, BILLING_CYCLES, EXPENSE_CATEGORIES } from '@/lib/constants';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Subscription } from '@/types';

const schema = z.object({
  serviceName: z.string().min(1, 'Nama layanan wajib diisi'),
  price: z.preprocess((v) => Number(v), z.number().positive('Harga harus lebih dari nol')),
  billingCycle: z.enum(['Bulanan', 'Triwulan', 'Tahunan']),
  nextBillingDate: z.string().min(1, 'Tanggal tagihan wajib diisi'),
  category: z.string().min(1, 'Kategori wajib dipilih'),
});
type FormData = z.infer<typeof schema>;

function generateId() {
  return Math.random().toString(36).substring(2, 11);
}

/** What one cycle costs when spread over a month. */
function monthlyEquivalent(sub: Subscription): number {
  if (sub.billingCycle === 'Triwulan') return sub.price / 3;
  if (sub.billingCycle === 'Tahunan') return sub.price / 12;
  return sub.price;
}

/** Whole days from today to the billing date. */
function daysUntil(dateStr: string): number {
  const target = new Date(dateStr);
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const to = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  return Math.round((to - from) / 86_400_000);
}

function relativeDue(days: number): string {
  if (days === 0) return 'hari ini';
  if (days === 1) return 'besok';
  if (days > 1) return `dalam ${days} hari`;
  return `${Math.abs(days)} hari lalu`;
}

function SubForm({ sub, onClose }: { sub?: Subscription | null; onClose: () => void }) {
  const { dispatch } = useFinance();
  const isEditing = !!sub;

  const {
    register, handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      serviceName: sub?.serviceName ?? '',
      price: sub?.price ?? 0,
      billingCycle: sub?.billingCycle ?? 'Bulanan',
      nextBillingDate: sub?.nextBillingDate ? sub.nextBillingDate.split('T')[0] : '',
      category: sub?.category ?? 'Hiburan',
    },
  });

  const onSubmit = (data: FormData) => {
    const s: Subscription = {
      id: sub?.id ?? generateId(),
      serviceName: data.serviceName,
      price: data.price,
      billingCycle: data.billingCycle,
      nextBillingDate: new Date(data.nextBillingDate).toISOString(),
      category: data.category,
    };
    dispatch({ type: sub ? 'UPDATE_SUBSCRIPTION' : 'ADD_SUBSCRIPTION', payload: s });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Ubah langganan' : 'Tambah langganan'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Ubah harga, siklus tagihan, atau tanggal tagih berikutnya.'
              : 'Satu langganan aktif. Isi layanan, harga, dan siklus tagihannya.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sub-name">Nama layanan</Label>
            <Input id="sub-name" {...register('serviceName')} placeholder="Netflix" />
            {errors.serviceName && (
              <p className="text-xs text-destructive">{errors.serviceName.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sub-price">Harga (Rp)</Label>
              <Input
                id="sub-price"
                {...register('price')}
                type="number"
                className="num"
                placeholder="186000"
              />
              {errors.price && <p className="text-xs text-destructive">{errors.price.message}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sub-cycle">Siklus tagihan</Label>
              <select id="sub-cycle" {...register('billingCycle')} className="input bg-card">
                {BILLING_CYCLES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.billingCycle && (
                <p className="text-xs text-destructive">{errors.billingCycle.message}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sub-date">Tagihan berikutnya</Label>
            <Input id="sub-date" {...register('nextBillingDate')} type="date" />
            {errors.nextBillingDate && (
              <p className="text-xs text-destructive">{errors.nextBillingDate.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sub-category">Kategori</Label>
            <select id="sub-category" {...register('category')} className="input bg-card">
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
          </div>

          <div className="flex gap-2.5 pt-1">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="flex-1">Batal</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isEditing ? 'Simpan perubahan' : 'Tambah langganan'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function SubscriptionsPage() {
  const { state, dispatch } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);

  const openAdd = () => { setEditing(null); setShowForm(true); };
  const openEdit = (sub: Subscription) => { setEditing(sub); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditing(null); };

  // The same rows the table prints, so the header total and the rows agree.
  const rows = [...state.subscriptions].sort(
    (a, b) => new Date(a.nextBillingDate).getTime() - new Date(b.nextBillingDate).getTime(),
  );
  const totalMonthly = rows.reduce((s, sub) => s + monthlyEquivalent(sub), 0);

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Hapus langganan "${name}"?`)) dispatch({ type: 'DELETE_SUBSCRIPTION', payload: id });
  };

  return (
    <div className="mx-auto max-w-[1360px]">
      {/* ── Title row ──────────────────────────────────────────────────────── */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Langganan</h1>
          <p className="mt-1 max-w-[62ch] text-sm text-muted-foreground">
            Total komitmen bulanan{' '}
            <span className="num text-foreground">{formatCurrency(Math.round(totalMonthly))}</span>{' '}
            dari {rows.length} langganan aktif
          </p>
        </div>
        <button onClick={openAdd} className="btn btn-primary shrink-0">
          <Plus size={15} strokeWidth={1.8} />
          Tambah langganan
        </button>
      </div>

      {/* ── The list ───────────────────────────────────────────────────────── */}
      <section className="panel p-5">
        <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">Langganan aktif</h2>
          <span className="num text-sm text-muted-foreground">
            {formatCurrency(Math.round(totalMonthly))} per bulan
          </span>
        </header>

        {rows.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            Belum ada langganan tercatat. Tambahkan yang pertama untuk melihat komitmen bulanannya.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Daftar langganan dengan harga, siklus, dan tanggal tagihan berikutnya</caption>
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className="pb-2 text-left font-normal text-muted-foreground">Layanan</th>
                  <th scope="col" className="pb-2 text-left font-normal text-muted-foreground">Siklus</th>
                  <th scope="col" className="pb-2 text-right font-normal text-muted-foreground">Harga</th>
                  <th scope="col" className="pb-2 text-right font-normal text-muted-foreground">Setara bulanan</th>
                  <th scope="col" className="pb-2 text-left font-normal text-muted-foreground">Tagihan berikutnya</th>
                  <th scope="col" className="pb-2 text-right font-normal text-muted-foreground">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((sub) => {
                  const days = daysUntil(sub.nextBillingDate);
                  return (
                    <tr key={sub.id} className="border-b border-rule last:border-0">
                      <td className="py-3 pr-4 align-baseline">
                        <p className="font-medium text-foreground">{sub.serviceName}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{sub.category}</p>
                      </td>
                      <td className="py-3 pr-4 align-baseline">
                        <span className="badge">{sub.billingCycle}</span>
                      </td>
                      <td className="num py-3 pr-4 text-right align-baseline text-foreground">
                        {formatCurrency(sub.price)}
                      </td>
                      <td className="num py-3 pr-4 text-right align-baseline text-foreground">
                        {formatCurrency(Math.round(monthlyEquivalent(sub)))}
                      </td>
                      <td className="py-3 pr-4 align-baseline">
                        <p className="num text-foreground">{formatDate(sub.nextBillingDate)}</p>
                        <p className={`mt-0.5 text-xs ${days < 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                          {relativeDue(days)}
                        </p>
                      </td>
                      <td className="py-3 align-baseline">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => openEdit(sub)}
                            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            title={`Ubah ${sub.serviceName}`}
                            aria-label={`Ubah ${sub.serviceName}`}
                          >
                            <Pencil size={14} strokeWidth={1.8} />
                          </button>
                          <button
                            onClick={() => handleDelete(sub.id, sub.serviceName)}
                            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                            title={`Hapus ${sub.serviceName}`}
                            aria-label={`Hapus ${sub.serviceName}`}
                          >
                            <Trash2 size={14} strokeWidth={1.8} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showForm && <SubForm sub={editing} onClose={closeForm} />}
    </div>
  );
}
