'use client';

import React from 'react';
import { ExternalLink, Receipt, Calendar, CreditCard, ArrowRight } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatShortDate } from '@/lib/constants';
import type { Transaction } from '@/types';

interface ReceiptPreviewDialogProps {
  transaction: Transaction | null;
  open?: boolean;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
}

export default function ReceiptPreviewDialog({
  transaction,
  open,
  isOpen,
  onOpenChange,
  onClose,
}: ReceiptPreviewDialogProps) {
  const isDialogOpen = (open ?? isOpen ?? false) && !!transaction && !!transaction.receiptUrl;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      if (onClose) onClose();
      if (onOpenChange) onOpenChange(false);
    } else {
      if (onOpenChange) onOpenChange(true);
    }
  };

  if (!transaction || !transaction.receiptUrl) {
    return null;
  }

  const isIncome = transaction.type === 'income';
  const isTransfer = transaction.type === 'transfer';

  return (
    <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-2xl md:max-w-3xl overflow-hidden p-0 gap-0">
        <DialogHeader className="p-4 sm:p-5 border-b border-border bg-card">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Receipt size={16} strokeWidth={1.8} />
                </span>
                <DialogTitle className="text-base font-semibold truncate text-foreground">
                  {transaction.description}
                </DialogTitle>
              </div>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">
                Lampiran struk bukti pembayaran untuk mutasi ini.
              </DialogDescription>
            </div>

            <div className="text-right shrink-0">
              <p
                className={`num text-base sm:text-lg font-bold tabular-nums ${
                  isIncome
                    ? 'text-success'
                    : isTransfer
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-foreground'
                }`}
              >
                {isIncome ? '+' : isTransfer ? '⇄ ' : '-'}
                {formatCurrency(transaction.amount)}
              </p>
            </div>
          </div>

          {/* Transaction Metadata bar */}
          <div className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-border/60 text-xs">
            <span className="inline-flex items-center gap-1 text-muted-foreground bg-secondary/50 px-2 py-0.5 rounded-md">
              <Calendar size={12} />
              <span>{formatShortDate(transaction.date)}</span>
            </span>

            {transaction.category && (
              <span className="inline-flex items-center gap-1 text-muted-foreground bg-secondary/50 px-2 py-0.5 rounded-md">
                <span className="h-1.5 w-1.5 rounded-full bg-primary/60" />
                <span>{transaction.category}</span>
              </span>
            )}

            <span className="inline-flex items-center gap-1 text-muted-foreground bg-secondary/50 px-2 py-0.5 rounded-md">
              <CreditCard size={12} />
              {isTransfer && transaction.destinationAccount ? (
                <span className="inline-flex items-center gap-1">
                  <span>{transaction.account}</span>
                  <ArrowRight size={10} />
                  <span>{transaction.destinationAccount}</span>
                </span>
              ) : (
                <span>{transaction.account}</span>
              )}
            </span>

            {transaction.paymentMethod && (
              <span className="text-muted-foreground/75 px-1 text-[11px]">
                · {transaction.paymentMethod}
              </span>
            )}
          </div>
        </DialogHeader>

        {/* Receipt High Quality Image Container */}
        <div className="relative flex items-center justify-center p-3 sm:p-5 bg-muted/30 dark:bg-black/50 min-h-[300px] max-h-[75vh] overflow-y-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={transaction.receiptUrl}
            alt={`Struk ${transaction.description}`}
            className="max-h-[75vh] w-auto max-w-full object-contain rounded-md shadow-xs border border-border/50"
          />
        </div>

        {/* Dialog Footer Actions */}
        <DialogFooter className="p-3 sm:p-4 border-t border-border bg-card flex items-center justify-between sm:justify-between w-full">
          <a
            href={transaction.receiptUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/80 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary hover:text-foreground transition-colors"
          >
            <ExternalLink size={13} strokeWidth={1.8} />
            <span>Buka gambar asli</span>
          </a>

          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleOpenChange(false)}
            >
              Tutup
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
