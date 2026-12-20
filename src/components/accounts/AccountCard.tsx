import { useId } from 'react';
import { Banknote, Nfc, Wallet } from 'lucide-react';
import { formatCurrency } from '@/lib/constants';
import type { AccountBalance } from '@/lib/ledger';
import { getIssuer } from './issuers';

function CardPrint({ label, accent }: { label: string; accent: string }) {
  const motif = useId();
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full"
      viewBox="0 0 320 190" preserveAspectRatio="none" fill={accent}>
      {label === 'BCA' ? (
        <>
          <pattern id={motif} width="56" height="56" patternUnits="userSpaceOnUse">
            {[0, 90, 180, 270].map((angle) => (
              <g key={angle} transform={`rotate(${angle} 28 28)`}>
                <path d="M2 2Q28 2 26 26Q2 28 2 2Z" fill="none" stroke={accent} strokeWidth="1.2" />
                <ellipse cx="14" cy="14" rx="3" ry="8" transform="rotate(-45 14 14)" />
                <circle cx="28" cy="6" r="1.7" />
              </g>
            ))}
          </pattern>
          <path d="M90 190Q228 113 172 0H320V190Z" opacity=".12" />
          <path d="M88 190Q225 90 196 0H320V190Z" fill={`url(#${motif})`} opacity=".35" />
        </>
      ) : label === 'mandiri' ? (
        <g transform="translate(45 19) rotate(-22 240 104)">
          {[0, 1, 2].map((i) => (
            <path key={i} transform={`translate(0 ${i * 22})`} opacity={0.3 + i * 0.24}
              d="M76 112C175 -12 234 163 380 30C260 192 170 16 76 112Z" />
          ))}
        </g>
      ) : label === 'BNI' ? (
        <>
          <path d="M238 0H320V190H123Z" opacity=".18" />
          <path d="M320 48V115L273 190H229Z" />
          <path d="M320 120V190H275Z" opacity=".65" />
        </>
      ) : (
        <g stroke={accent} fill="none" opacity=".33">
          {Array.from({ length: 18 }, (_, i) => (
            <path key={i} transform={`translate(${i * 5} ${i * 3})`}
              d={label === 'BRI'
                ? 'M120 220L230 110Q248 92 230 74L132 -24M290 220L232 162Q216 146 232 130L380 -18'
                : 'M45 210C285 210 123 25 360 -16'} />
          ))}
        </g>
      )}
    </svg>
  );
}

function Chip() {
  return (
    <span className="flex items-center gap-1.5" aria-hidden="true">
      <svg width="32" height="25" viewBox="0 0 32 25">
        <rect width="32" height="25" rx="5" fill="#efd798" />
        <path d="M0 8H9L14 3H32M0 17H9L14 22H32M9 8V17M32 8H22V17H32M14 3V0M14 22V25"
          stroke="#896c32" strokeWidth=".9" fill="none" />
      </svg>
      <Nfc size={17} strokeWidth={1.8} />
    </span>
  );
}

export default function AccountCard({ row }: { row: AccountBalance }) {
  const { account, balance } = row;
  const { label, color, accent } = getIssuer(account);
  const amount = formatCurrency(balance);
  return (
    <div className="@container min-w-0">
      <div className="relative isolate flex min-h-36 flex-col justify-between gap-3 overflow-hidden rounded-2xl p-[clamp(14px,6cqw,22px)] text-white h-[clamp(150px,60cqw,222px)]"
        style={{ backgroundColor: color }}>
        <CardPrint label={label} accent={accent} />
        <div className="relative flex items-center justify-between gap-3">
          {account.type === 'Bank' ? <Chip /> : account.type === 'Tunai' ? <Banknote /> : <Wallet />}
          <span className={`truncate text-xl font-extrabold tracking-tight ${label === 'BCA' ? 'italic' : ''}`}
            title={account.institution}>
            {label}
          </span>
        </div>
        <div className="relative">
          <p className="text-xs font-medium">Saldo</p>
          <p className="num font-semibold leading-tight" style={{ fontSize: `min(26px, 8.5cqw, ${140 / amount.length}cqw)` }}>
            {amount}
          </p>
        </div>
        <div className="relative flex items-center justify-between gap-2 text-sm font-medium">
          <p className="truncate" title={account.name}>{account.name}</p>
          {account.type === 'Bank' && account.lastFour && (
            <span className="shrink-0 whitespace-nowrap rounded-md bg-black/55 px-1.5 py-0.5 text-xs tabular-nums">
              <span className="sr-only">Nomor rekening berakhir dengan </span>
              <span aria-hidden="true">•••• </span>{account.lastFour}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
