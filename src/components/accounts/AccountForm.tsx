'use client';

import { useFinance } from '@/context/FinanceContext';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { banks, wallets } from './issuers';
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
  name: z.string().trim().min(1, 'Nama rekening wajib diisi'),
  type: z.enum(['Bank', 'E-Wallet', 'Tunai']),
  institution: z.string().trim().min(1, 'Penerbit wajib diisi'),
  lastFour: z.string().regex(/^(?:\d{4})?$/, 'Isi tepat 4 digit atau kosongkan.').optional(),
  initialBalance: z.preprocess((v) => Number(v), z.number().min(0)),
});
type FormData = z.infer<typeof schema>;

function generateId() { return Math.random().toString(36).substring(2, 11); }

export default function AccountForm({ account, onClose }: {
  account?: Account | null;
  onClose: (saved?: Account) => void;
}) {
  const { dispatch } = useFinance();
  const { register, control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    shouldUnregister: true,
    defaultValues: {
      name: account?.name ?? '',
      type: account?.type ?? 'Bank',
      institution: account?.institution ?? '',
      lastFour: account?.lastFour ?? '',
      initialBalance: account?.initialBalance ?? 0,
    },
  });
  const type = useWatch({ control, name: 'type' });

  const onSubmit = (data: FormData) => {
    const acc: Account = { id: account?.id ?? generateId(), ...data };
    dispatch({ type: account ? 'UPDATE_ACCOUNT' : 'ADD_ACCOUNT', payload: acc });
    onClose(acc);
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{account ? 'Ubah rekening' : 'Tambah rekening'}</DialogTitle>
          <DialogDescription>
            Desain kartu mengikuti jenis rekening dan penerbit yang kamu isi.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="acc-name">Nama singkat</Label>
            <Input id="acc-name" {...register('name')} placeholder="Tabungan utama" />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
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
              {errors.initialBalance && <p className="text-xs text-destructive">Saldo awal minimal Rp0.</p>}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="acc-institution">{type === 'Tunai' ? 'Tempat penyimpanan' : 'Penerbit'}</Label>
            <Input id="acc-institution" {...register('institution')} list="issuers"
              placeholder={type === 'Bank' ? 'BCA atau Bank Central Asia' : type === 'Tunai' ? 'Dompet' : 'GoPay'} />
            <datalist id="issuers">
              {(type === 'Bank' ? banks : type === 'E-Wallet' ? wallets : []).map(({ label }) => (
                <option key={label} value={label} />
              ))}
            </datalist>
            {errors.institution && <p className="text-xs text-destructive">{errors.institution.message}</p>}
          </div>

          {type === 'Bank' && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-last-four">4 digit terakhir nomor rekening (opsional)</Label>
              <Input id="acc-last-four" {...register('lastFour')} inputMode="numeric"
                autoComplete="off" maxLength={4} placeholder="1234" />
              {errors.lastFour && <p className="text-xs text-destructive">{errors.lastFour.message}</p>}
            </div>
          )}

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
