'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency, formatSigned } from '@/lib/constants';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Account } from '@/types';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const schema = z.object({
  name: z.string().min(1, 'Nama rekening wajib diisi'),
  type: z.enum(['Bank', 'E-Wallet', 'Tunai']),
  institution: z.string().min(1, 'Penerbit wajib diisi'),
  initialBalance: z.preprocess((v) => Number(v), z.number().min(0)),
});
type FormData = z.infer<typeof schema>;

function generateId() { return Math.random().toString(36).substring(2, 11); }

function AccountForm({ account, onClose }: { account?: Account | null; onClose: () => void }) {
  const { dispatch } = useFinance();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      name: account?.name ?? '',
      type: account?.type ?? 'Bank',
      institution: account?.institution ?? '',
      initialBalance: account?.initialBalance ?? 0,
    },
  });

  const onSubmit = (data: FormData) => {
    const acc: Account = { id: account?.id ?? generateId(), ...data };
    dispatch({ type: account ? 'UPDATE_ACCOUNT' : 'ADD_ACCOUNT', payload: acc });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{account ? 'Ubah rekening' : 'Tambah rekening'}</DialogTitle>
          <DialogDescription>
            Saldo awal rekening, lalu transaksi akan dihitung dari sana.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="acc-name">Nama singkat</Label>
            <Input id="acc-name" {...register('name')} placeholder="BCA" />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="acc-institution">Penerbit</Label>
            <Input id="acc-institution" {...register('institution')} placeholder="Bank Central Asia" />
            {errors.institution && <p className="text-xs text-destructive">{errors.institution.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-type">Jenis</Label>
              <select id="acc-type" {...register('type')} className="input bg-card">
                {['Bank', 'E-Wallet', 'Tunai'].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-balance">Saldo awal (Rp)</Label>
              <Input id="acc-balance" {...register('initialBalance')} type="number" className="num" />
            </div>
          </div>

          <div className="flex gap-2.5 pt-1">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="flex-1">Batal</Button>
            </DialogClose>
            <Button type="submit" className="flex-1">
              {account ? 'Simpan perubahan' : 'Tambah rekening'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AccountsPage() {
  const { balances, totalBalance, dispatch } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);

  const handleDelete = (id: string) => {
    if (confirm('Hapus rekening ini?')) dispatch({ type: 'DELETE_ACCOUNT', payload: id });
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {balances.map((row) => {
          const acc = row.account;
          return (
            <div key={acc.id} className="panel p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{acc.name}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{acc.institution}</p>
                </div>
                <span className="flex shrink-0 gap-0.5">
                  <button
                    onClick={() => { setEditing(acc); setShowForm(true); }}
                    className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    aria-label={`Ubah ${acc.name}`}
                  >
                    <Pencil size={13} strokeWidth={1.6} />
                  </button>
                  <button
                    onClick={() => handleDelete(acc.id)}
                    className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                    aria-label={`Hapus ${acc.name}`}
                  >
                    <Trash2 size={13} strokeWidth={1.6} />
                  </button>
                </span>
              </div>

              <p className="num mt-3 text-xl font-semibold tracking-tight text-foreground">
                {formatCurrency(row.balance)}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {acc.type} · {formatSigned(row.inflow - row.outflow)} bersih
              </p>
            </div>
          );
        })}
      </div>

      {showForm && <AccountForm account={editing} onClose={() => setShowForm(false)} />}
    </div>
  );
}
