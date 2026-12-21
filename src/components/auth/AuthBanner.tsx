'use client';

import type { PointerEvent } from 'react';
import { Nfc } from 'lucide-react';
import styles from './AuthBanner.module.css';

function tiltCards({ currentTarget, pointerType, clientX, clientY }: PointerEvent<HTMLElement>) {
  if (pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rect = currentTarget.getBoundingClientRect();
  const x = (clientX - rect.left) / rect.width - 0.5;
  const y = (clientY - rect.top) / rect.height - 0.5;
  currentTarget.style.setProperty('--tilt-x', `${-y * 20}deg`);
  currentTarget.style.setProperty('--tilt-y', `${x * 26}deg`);
  currentTarget.style.setProperty('--glint', `${50 + x * 110}%`);
}

function resetTilt({ currentTarget }: PointerEvent<HTMLElement>) {
  for (const key of ['--tilt-x', '--tilt-y', '--glint']) currentTarget.style.removeProperty(key);
}

function CardFace({ back = false }: { back?: boolean }) {
  return (
    <div className={back ? styles.rear : styles.front}>
      <div className={styles.face}>
        <svg className={styles.waves} viewBox="0 0 400 252" fill="none" stroke="currentColor" strokeWidth=".85">
          {Array.from({ length: 46 }, (_, i) => (
            <path key={i} d={`M${-40 + i * 6} 265 C 245 ${225 + i * 4}, ${162 + i * 6} ${-76 + i * 7}, 425 ${-22 + i * 5}`} />
          ))}
        </svg>
        <div className={styles.wordmark}>SpendWise</div>
        <Nfc className={styles.signal} strokeWidth={1.8} />
        <svg className={styles.chip} viewBox="0 0 52 40" fill="none" stroke="currentColor" strokeWidth="1.3">
          <rect x="15" y="8" width="22" height="24" rx="6" />
          <path d="M19 8V0M33 8V0M19 32v8M33 32v8M0 13h15M0 26h15M37 13h15M37 26h15" />
        </svg>
        {!back && (
          <>
            <div className={styles.number}>•••• &nbsp;•••• &nbsp;•••• &nbsp;6782</div>
            <div className={styles.circles} />
          </>
        )}
      </div>
    </div>
  );
}

export default function AuthBanner() {
  return (
    <aside className={styles.banner} onPointerMove={tiltCards} onPointerLeave={resetTilt}>
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.stack}>
          <CardFace back />
          <CardFace />
        </div>
      </div>
      <p className={styles.caption}>Pantau uangmu<br />di satu tempat.</p>
    </aside>
  );
}
