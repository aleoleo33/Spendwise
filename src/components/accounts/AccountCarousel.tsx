'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, CreditCard, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AccountBalance } from '@/lib/ledger';
import AccountCard from './AccountCard';
import AccountForm from './AccountForm';

export default function AccountCarousel({ balances }: { balances: AccountBalance[] }) {
  const track = useRef<HTMLUListElement>(null);
  const addedId = useRef<string | undefined>(undefined);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!addedId.current || !track.current) return;
    const index = balances.findIndex(({ account }) => account.id === addedId.current);
    const card = track.current.children[index] as HTMLElement | undefined;
    if (card) track.current.scrollTo({ left: card.offsetLeft });
    addedId.current = undefined;
  }, [balances]);

  function move(direction: number) {
    const list = track.current;
    if (!list || list.children.length < 2) return;
    const step = (list.children[1] as HTMLElement).offsetLeft;
    const target = Math.round(list.scrollLeft / step) + direction;
    const count = list.children.length;
    list.scrollTo({
      left: ((target + count) % count) * step,
      behavior: target < 0 || target >= count ? 'instant' : 'auto',
    });
  }

  return (
    <section className="flex min-w-0 flex-1 flex-col justify-between" aria-label="Kartu saya">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-1">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <CreditCard size={19} /> Kartu saya
        </h2>
        <Button size="sm" variant="secondary" className="rounded-full" aria-label="Tambah rekening"
          onClick={() => setAdding(true)}>
          <Plus /> Tambah
        </Button>
      </div>
      {balances.length === 0 ? (
        <p className="grid flex-1 place-items-center rounded-xl border border-dashed px-5 py-5 text-center text-sm text-muted-foreground">
          Tambahkan rekening untuk melihat kartumu di sini.
        </p>
      ) : (
        <ul ref={track} tabIndex={0} aria-label="Daftar kartu rekening"
          className="relative -mr-5 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pr-5 motion-safe:scroll-smooth [scrollbar-width:none]">
          {balances.map((row) => (
            <li key={row.account.id} className="min-w-0 shrink-0 basis-[clamp(min(100%,210px),84%,300px)] snap-start only:basis-full only:max-w-96">
              <AccountCard row={row} />
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex items-center justify-between">
        <Link href="/accounts" className="inline-flex items-center gap-0.5 py-2 text-xs font-medium underline-offset-4 hover:underline">
          Semua rekening <ChevronRight size={14} />
        </Link>
        {balances.length > 1 && (
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" className="rounded-full" aria-label="Kartu sebelumnya" onClick={() => move(-1)}>
              <ChevronLeft />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full" aria-label="Kartu berikutnya" onClick={() => move(1)}>
              <ChevronRight />
            </Button>
          </div>
        )}
      </div>
      {adding && <AccountForm onClose={(saved) => {
        addedId.current = saved?.id;
        setAdding(false);
      }} />}
    </section>
  );
}
