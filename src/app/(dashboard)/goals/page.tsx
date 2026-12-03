'use client';

import React, { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency, formatDate } from '@/lib/constants';
import { PlanTrack } from '@/components/charts/Chart';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { SavingsGoal } from '@/types';

const schema = z.object({
  name: z.string().min(1, 'Nama target wajib diisi'),
  targetAmount: z.preprocess((v) => Number(v), z.number().positive('Target harus lebih dari nol')),
  currentAmount: z.preprocess((v) => Number(v), z.number().min(0, 'Setoran tidak boleh negatif')),
  monthlyContribution: z.preprocess(
    (v) => Number(v),
    z.number().min(0, 'Setoran bulanan tidak boleh negatif'),
  ),
  deadline: z.string().min(1, 'Tanggal tenggat wajib diisi'),
});
type FormData = z.infer<typeof schema>;

function generateId() {
  return Math.random().toString(36).substring(2, 11);
}

function GoalForm({ goal, onClose }: { goal?: SavingsGoal | null; onClose: () => void }) {
  const { dispatch } = useFinance();
  const isEditing = !!goal;

  const {
    register, handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      name: goal?.name ?? '',
      targetAmount: goal?.targetAmount ?? 0,
      currentAmount: goal?.currentAmount ?? 0,
      monthlyContribution: goal?.monthlyContribution ?? 0,
      deadline: goal?.deadline ? goal.deadline.split('T')[0] : '',
    },
  });

  const onSubmit = (data: FormData) => {
    const g: SavingsGoal = {
      id: goal?.id ?? generateId(),
      name: data.name,
      targetAmount: data.targetAmount,
      currentAmount: data.currentAmount,
      monthlyContribution: data.monthlyContribution,
      deadline: new Date(data.deadline).toISOString(),
    };
    dispatch({ type: goal ? 'UPDATE_GOAL' : 'ADD_GOAL', payload: g });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Ubah target' : 'Tambah target'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Ubah nominal target, setoran bulanan, atau tenggatnya.'
              : 'Satu target tersimpan. Isi jumlahnya, setoran bulanan, dan tenggatnya.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="goal-name">Nama target</Label>
            <Input id="goal-name" {...register('name')} placeholder="Dana darurat" />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="goal-target">Target (Rp)</Label>
              <Input
                id="goal-target"
                {...register('targetAmount')}
                type="number"
                className="num"
                placeholder="60000000"
              />
              {errors.targetAmount && (
                <p className="text-xs text-destructive">{errors.targetAmount.message}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="goal-current">Tersimpan (Rp)</Label>
              <Input
                id="goal-current"
                {...register('currentAmount')}
                type="number"
                className="num"
                placeholder="0"
              />
              {errors.currentAmount && (
                <p className="text-xs text-destructive">{errors.currentAmount.message}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="goal-monthly">Setoran bulanan (Rp)</Label>
            <Input
              id="goal-monthly"
              {...register('monthlyContribution')}
              type="number"
              className="num"
              placeholder="2500000"
            />
            {errors.monthlyContribution && (
              <p className="text-xs text-destructive">{errors.monthlyContribution.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="goal-deadline">Tenggat</Label>
            <Input id="goal-deadline" {...register('deadline')} type="date" />
            {errors.deadline && <p className="text-xs text-destructive">{errors.deadline.message}</p>}
          </div>

          <div className="flex gap-2.5 pt-1">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="flex-1">Batal</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isEditing ? 'Simpan perubahan' : 'Tambah target'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function GoalsPage() {
  const { goals, dispatch } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);

  const openAdd = () => { setEditing(null); setShowForm(true); };
  const openEdit = (goal: SavingsGoal) => { setEditing(goal); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditing(null); };

  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Hapus target "${name}"?`)) dispatch({ type: 'DELETE_GOAL', payload: id });
  };

  return (
    <div className="mx-auto max-w-[1360px]">
      {/* ── Title row ──────────────────────────────────────────────────────── */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Target tersimpan</h1>
          <p className="mt-1 max-w-[62ch] text-sm text-muted-foreground">
            Total tersimpan{' '}
            <span className="num text-foreground">{formatCurrency(totalSaved)}</span> dari{' '}
            <span className="num text-foreground">{formatCurrency(totalTarget)}</span> · {goals.length} target
          </p>
        </div>
        <button onClick={openAdd} className="btn btn-primary shrink-0">
          <Plus size={15} strokeWidth={1.8} />
          Tambah target
        </button>
      </div>

      {/* ── One card per target ───────────────────────────────────────────── */}
      {goals.length === 0 ? (
        <section className="panel p-5">
          <h2 className="text-base font-semibold text-foreground">Belum ada target</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tambahkan target tersimpan pertama untuk melihat progresnya di sini.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {goals.map((g) => (
            <section key={g.id} className="panel p-5">
              <header className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-foreground">{g.name}</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Tenggat {formatDate(g.deadline)} · {g.monthsLeft} bulan lagi
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => openEdit(g)}
                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    title={`Ubah ${g.name}`}
                    aria-label={`Ubah ${g.name}`}
                  >
                    <Pencil size={14} strokeWidth={1.8} />
                  </button>
                  <button
                    onClick={() => handleDelete(g.id, g.name)}
                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                    title={`Hapus ${g.name}`}
                    aria-label={`Hapus ${g.name}`}
                  >
                    <Trash2 size={14} strokeWidth={1.8} />
                  </button>
                </div>
              </header>

              <p className="num text-[28px] font-semibold leading-tight tracking-tight text-foreground">
                {formatCurrency(g.currentAmount)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                dari target <span className="num text-foreground">{formatCurrency(g.targetAmount)}</span>
              </p>

              <div className="mt-4">
                <PlanTrack
                  spent={g.currentAmount}
                  limit={g.targetAmount}
                  format={formatCurrency}
                />
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-3">
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Sisa</dt>
                  <dd className="num mt-0.5 text-sm text-foreground">{formatCurrency(g.remaining)}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Setoran bulanan</dt>
                  <dd className="num mt-0.5 text-sm text-foreground">
                    {formatCurrency(g.monthlyContribution)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Perlu per bulan</dt>
                  <dd className="num mt-0.5 text-sm text-foreground">
                    {formatCurrency(g.monthlyNeeded)}
                  </dd>
                </div>
              </dl>

              <p className="mt-3 text-xs">
                <span className={g.onTrack ? 'text-muted-foreground' : 'text-destructive'}>
                  {g.onTrack ? 'Sesuai jalur' : 'Tertinggal dari jalur'}
                </span>
                <span className="text-muted-foreground">
                  {g.monthsLeft > 0
                    ? ' · butuh '
                    : ' · tenggat sudah tercapai atau lewat, sisa '}
                </span>
                {g.monthsLeft > 0 && (
                  <>
                    <span className="num text-foreground">{formatCurrency(g.monthlyNeeded)}</span>
                    <span className="text-muted-foreground"> per bulan menuju tenggat</span>
                  </>
                )}
                {g.monthsLeft <= 0 && (
                  <span className="num text-foreground">{formatCurrency(g.remaining)}</span>
                )}
              </p>
            </section>
          ))}
        </div>
      )}

      {showForm && <GoalForm goal={editing} onClose={closeForm} />}
    </div>
  );
}
