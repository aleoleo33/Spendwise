'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  UploadCloud,
  Trash2,
  Paperclip,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES, PAYMENT_METHODS } from '@/lib/constants';
import { getSupabaseBrowserClient } from '@/lib/supabase-client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Transaction } from '@/types';

const schema = z
  .object({
    type: z.enum(['expense', 'income', 'transfer']),
    amount: z.preprocess((v) => Number(v), z.number().positive('Jumlah harus lebih dari nol')),
    category: z.string().optional(),
    description: z.string().min(1, 'Keterangan wajib diisi'),
    account: z.string().min(1, 'Rekening sumber wajib dipilih'),
    destinationAccount: z.string().optional(),
    paymentMethod: z.string().min(1, 'Metode wajib dipilih'),
    date: z.string().min(1, 'Tanggal wajib diisi'),
    notes: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type !== 'transfer') {
      if (!data.category || data.category.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Kategori wajib dipilih',
          path: ['category'],
        });
      }
    } else {
      if (!data.destinationAccount || data.destinationAccount.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Rekening tujuan wajib dipilih untuk transfer',
          path: ['destinationAccount'],
        });
      } else if (data.destinationAccount === data.account) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Rekening tujuan tidak boleh sama dengan rekening sumber',
          path: ['destinationAccount'],
        });
      }
    }
  });

type FormData = z.infer<typeof schema>;

interface Props {
  transaction?: Transaction | null;
  onClose: () => void;
}

function generateId() {
  return Math.random().toString(36).substring(2, 11);
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TransactionForm({ transaction, onClose }: Props) {
  const { state, dispatch } = useFinance();
  const isEditing = !!transaction;

  // Receipt upload & preview states
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [existingReceiptUrl, setExistingReceiptUrl] = useState<string | null>(
    transaction?.receiptUrl || null
  );
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const defaultAccount = state.accounts[0]?.name || 'BCA Utama';
  const defaultDestAccount = state.accounts[1]?.name || state.accounts[0]?.name || '';

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      type: transaction?.type ?? 'expense',
      amount: transaction?.amount ?? undefined,
      category: transaction?.category ?? '',
      description: transaction?.description ?? '',
      account: transaction?.account ?? defaultAccount,
      destinationAccount: transaction?.destinationAccount ?? defaultDestAccount,
      paymentMethod: transaction?.paymentMethod ?? (transaction?.type === 'transfer' ? 'Transfer Bank' : 'QRIS'),
      date: transaction?.date?.split('T')[0] ?? new Date().toISOString().split('T')[0],
      notes: transaction?.notes ?? '',
    },
  });

  const txType = watch('type');
  const sourceAccount = watch('account');
  const categories = txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  // Reset category when switching type unless editing initial load
  useEffect(() => {
    if (!isEditing) {
      if (txType === 'transfer') {
        setValue('category', '');
        setValue('paymentMethod', 'Transfer Bank');
      } else {
        setValue('paymentMethod', 'QRIS');
      }
    }
  }, [txType, setValue, isEditing]);

  // Clean up object URL on unmount
  useEffect(() => {
    return () => {
      if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    };
  }, [receiptPreview]);

  const handleFileSelect = (file: File | null) => {
    setFileError(null);
    if (!file) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setFileError('Format berkas tidak didukung. Harap unggah PNG, JPG, JPEG, atau WEBP.');
      return;
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      setFileError('Ukuran berkas melebihi batas maksimum 10MB.');
      return;
    }

    if (receiptPreview) {
      URL.revokeObjectURL(receiptPreview);
    }

    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
  };

  const handleRemoveNewFile = () => {
    if (receiptPreview) {
      URL.revokeObjectURL(receiptPreview);
    }
    setReceiptFile(null);
    setReceiptPreview(null);
    setFileError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveExistingReceipt = () => {
    setExistingReceiptUrl(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const onSubmit = async (data: FormData) => {
    try {
      setIsUploading(true);
      setSubmitFeedback(null);
      let finalReceiptUrl: string | null = existingReceiptUrl;

      // 1. Upload receipt if new file selected
      if (receiptFile) {
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: receiptFile.name,
            contentType: receiptFile.type,
            size: receiptFile.size,
          }),
        });

        const uploadJson = await uploadRes.json();
        if (!uploadRes.ok || !uploadJson.success) {
          throw new Error(
            uploadJson.error?.message || uploadJson.message || 'Gagal mengunggah berkas struk'
          );
        }

        const { path, token, url } = uploadJson.data;
        const { error: storageError } = await getSupabaseBrowserClient()
          .storage.from('receipts')
          .uploadToSignedUrl(path, token, receiptFile, { contentType: receiptFile.type });

        if (storageError) {
          throw new Error(`Gagal mengunggah berkas struk: ${storageError.message}`);
        }

        finalReceiptUrl = url;
      }

      // 2. Resolve accounts
      const matchedSource = state.accounts.find(
        (a) => a.name.toLowerCase() === data.account.toLowerCase() || a.id === data.account
      );
      const matchedDest =
        data.type === 'transfer' && data.destinationAccount
          ? state.accounts.find(
              (a) =>
                a.name.toLowerCase() === data.destinationAccount!.toLowerCase() ||
                a.id === data.destinationAccount
            )
          : null;

      // Build date string preserving today or input date
      let isoDate: string;
      if (data.date) {
        const parts = data.date.split('-');
        const now = new Date();
        const d = new Date(
          Number(parts[0]),
          Number(parts[1]) - 1,
          Number(parts[2]),
          now.getHours(),
          now.getMinutes(),
          now.getSeconds()
        );
        isoDate = d.toISOString();
      } else {
        isoDate = new Date().toISOString();
      }

      // 3. Post to backend API /api/transactions
      interface ServerTxData {
        id: string;
        type: 'income' | 'expense' | 'transfer';
        amount: number;
        description: string;
        paymentMethod: string;
        date: string;
        notes?: string;
        receiptUrl?: string | null;
        status?: 'settled' | 'pending';
        account?: { id: string; name: string };
        destinationAccount?: { id: string; name: string } | null;
        category?: { id: string; name: string } | null;
      }
      let serverTx: ServerTxData | null = null;
      try {
        const txPayload = {
          accountId: matchedSource?.id || data.account,
          destinationAccountId:
            data.type === 'transfer' ? (matchedDest?.id || data.destinationAccount || null) : null,
          categoryId: data.type === 'transfer' ? null : (data.category || null),
          type: data.type,
          amount: data.amount,
          description: data.description,
          paymentMethod: data.paymentMethod,
          date: isoDate,
          notes: data.notes || '',
          receiptUrl: finalReceiptUrl,
        };

        const res = await fetch('/api/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(txPayload),
        });

        if (res.ok) {
          const resJson = await res.json();
          if (resJson.success && resJson.data) {
            serverTx = resJson.data as ServerTxData;
          }
        }
      } catch (apiErr) {
        console.warn('API sync notice:', apiErr);
      }

      // 4. Construct Transaction object for reactive state dispatch
      const tx: Transaction = {
        id: serverTx?.id || transaction?.id || generateId(),
        type: data.type,
        amount: data.amount,
        category:
          data.type === 'transfer'
            ? 'Transfer'
            : serverTx?.category?.name || data.category || 'Lainnya',
        description: data.description,
        account: serverTx?.account?.name || matchedSource?.name || data.account,
        accountId: serverTx?.account?.id || matchedSource?.id,
        destinationAccount:
          data.type === 'transfer'
            ? serverTx?.destinationAccount?.name || matchedDest?.name || data.destinationAccount || null
            : null,
        destinationAccountId:
          data.type === 'transfer' ? (serverTx?.destinationAccount?.id || matchedDest?.id || null) : null,
        paymentMethod: data.paymentMethod as Transaction['paymentMethod'],
        date: serverTx?.date || isoDate,
        notes: data.notes ?? '',
        status: 'settled',
        receiptUrl: finalReceiptUrl,
      };

      // 5. Dispatch to context (updates both state.transactions & state.accounts atomically)
      if (isEditing) {
        dispatch({ type: 'UPDATE_TRANSACTION', payload: tx });
      } else {
        dispatch({ type: 'ADD_TRANSACTION', payload: tx });
      }

      onClose();
    } catch (err: unknown) {
      setSubmitFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan transaksi.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-[95vw] sm:max-w-[500px] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Ubah transaksi' : 'Catat transaksi'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Ubah nominal, kategori, rekening, atau lampiran struk transaksi ini.'
              : 'Satu baris di buku besar. Isi nominal, rekening, kategori, dan lampirkan struk belanja.'}
          </DialogDescription>
        </DialogHeader>

        {submitFeedback && (
          <div
            className={`flex items-center gap-2 rounded-md p-2.5 text-xs ${
              submitFeedback.type === 'error'
                ? 'bg-destructive/10 text-destructive border border-destructive/20'
                : 'bg-success/10 text-success border border-success/20'
            }`}
          >
            <AlertCircle size={14} className="shrink-0" />
            <span>{submitFeedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          {/* Transaction Type / Arah Selector */}
          <div className="flex flex-col gap-1.5">
            <Label>Arah & Jenis Transaksi</Label>
            <div className="grid grid-cols-3 gap-2">
              {(['expense', 'income', 'transfer'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setValue('type', t)}
                  aria-pressed={txType === t}
                  className={`btn text-xs font-medium py-2 ${
                    txType === t ? 'btn-primary' : 'btn-secondary'
                  }`}
                >
                  {t === 'expense' ? 'Keluar' : t === 'income' ? 'Masuk' : 'Transfer'}
                </button>
              ))}
            </div>
          </div>

          {/* Amount / Nominal */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tx-amount">Jumlah (Rp)</Label>
            <Input
              id="tx-amount"
              {...register('amount')}
              type="number"
              className="num font-semibold"
              placeholder="150000"
            />
            {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
          </div>

          {/* Category (Hidden for transfer) */}
          {txType !== 'transfer' && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tx-category">Kategori</Label>
              <select id="tx-category" {...register('category')} className="input bg-card">
                <option value="">Pilih kategori</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="text-xs text-destructive">{errors.category.message}</p>
              )}
            </div>
          )}

          {/* Description / Keterangan */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tx-description">Keterangan</Label>
            <Input
              id="tx-description"
              {...register('description')}
              placeholder={
                txType === 'transfer'
                  ? 'Transfer antar-rekening'
                  : txType === 'income'
                  ? 'Gaji bulanan / Freelance'
                  : 'Warung Tegal Bu Sri / Supermarket'
              }
            />
            {errors.description && (
              <p className="text-xs text-destructive">{errors.description.message}</p>
            )}
          </div>

          {/* Accounts selector (Source & Destination if Transfer) */}
          {txType === 'transfer' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tx-source-account">Rekening Sumber</Label>
                <select id="tx-source-account" {...register('account')} className="input bg-card">
                  {state.accounts.map((a) => (
                    <option key={a.id} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
                {errors.account && (
                  <p className="text-xs text-destructive">{errors.account.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tx-dest-account">Rekening Tujuan</Label>
                <select id="tx-dest-account" {...register('destinationAccount')} className="input bg-card">
                  <option value="">Pilih rekening tujuan</option>
                  {state.accounts.map((a) => (
                    <option key={a.id} value={a.name} disabled={a.name === sourceAccount}>
                      {a.name} {a.name === sourceAccount ? '(Sumber)' : ''}
                    </option>
                  ))}
                </select>
                {errors.destinationAccount && (
                  <p className="text-xs text-destructive">{errors.destinationAccount.message}</p>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tx-account">Rekening</Label>
                <select id="tx-account" {...register('account')} className="input bg-card">
                  {state.accounts.map((a) => (
                    <option key={a.id} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
                {errors.account && (
                  <p className="text-xs text-destructive">{errors.account.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tx-method">Metode</Label>
                <select id="tx-method" {...register('paymentMethod')} className="input bg-card">
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Date & Payment Method (if transfer) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tx-date">Tanggal</Label>
              <Input id="tx-date" {...register('date')} type="date" />
              {errors.date && <p className="text-xs text-destructive">{errors.date.message}</p>}
            </div>

            {txType === 'transfer' ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tx-method-transfer">Metode</Label>
                <select id="tx-method-transfer" {...register('paymentMethod')} className="input bg-card">
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>

          {/* Receipt Attachment UI */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label className="inline-flex items-center gap-1.5">
                <Paperclip size={13} className="text-primary" />
                <span>Lampiran Struk Belanja</span>
              </Label>
              <span className="text-[11px] text-muted-foreground">Opsional · Maks. 5MB</span>
            </div>

            {/* Hidden native input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileSelect(e.target.files[0]);
                }
              }}
            />

            {/* If a new file has been chosen */}
            {receiptPreview && receiptFile ? (
              <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/30 p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={receiptPreview}
                  alt="Pratinjau struk"
                  className="h-13 w-13 rounded-md object-cover border border-border shrink-0 bg-background"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">{receiptFile.name}</p>
                  <p className="text-[11px] text-muted-foreground">{formatFileSize(receiptFile.size)}</p>
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 size={12} /> Berkas terpilih
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveNewFile}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors shrink-0"
                  aria-label="Hapus berkas"
                  title="Hapus berkas struk"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ) : existingReceiptUrl ? (
              /* If editing transaction with existing receiptUrl */
              <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/30 p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={existingReceiptUrl}
                  alt="Struk tersimpan"
                  className="h-13 w-13 rounded-md object-cover border border-border shrink-0 bg-background"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">Struk Tersimpan</p>
                  <p className="text-[11px] text-muted-foreground">Berkas struk aktif</p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-0.5 text-[11px] text-primary underline underline-offset-2 hover:no-underline font-medium"
                  >
                    Ganti berkas
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveExistingReceipt}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors shrink-0"
                  aria-label="Hapus struk tersimpan"
                  title="Hapus struk"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ) : (
              /* Dropzone */
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed p-3.5 text-center transition-colors ${
                  isDragging
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-muted-foreground/40 hover:bg-secondary/40'
                }`}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-muted-foreground group-hover:text-foreground">
                  <UploadCloud size={16} />
                </div>
                <p className="mt-1.5 text-xs font-medium text-foreground">
                  Unggah Struk Belanja
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Seret & lepas berkas ke sini, atau klik untuk memilih
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground/75">
                  PNG, JPG, JPEG, atau WebP (maks. 5MB)
                </p>
              </div>
            )}

            {fileError && <p className="text-xs text-destructive mt-0.5">{fileError}</p>}
          </div>

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tx-notes">Catatan Tambahan</Label>
            <textarea
              id="tx-notes"
              {...register('notes')}
              className="input resize-none text-xs"
              rows={2}
              placeholder="Catatan belanja atau nomor referensi (opsional)"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2.5 pt-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="flex-1" disabled={isSubmitting || isUploading}>
                Batal
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="flex-1 inline-flex items-center justify-center gap-1.5"
            >
              {(isSubmitting || isUploading) && <Loader2 size={14} className="animate-spin" />}
              <span>
                {isUploading
                  ? 'Mengunggah struk...'
                  : isSubmitting
                  ? 'Menyimpan...'
                  : isEditing
                  ? 'Simpan perubahan'
                  : 'Catat transaksi'}
              </span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
