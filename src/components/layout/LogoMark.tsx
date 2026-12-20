import React from 'react';
import Image from 'next/image';

export function LogoMark({ size = 36, className = '' }: { size?: number; className?: string }) {
  return (
    <Image
      src="/logo-mark.svg"
      alt="SpendWise"
      width={size}
      height={size}
      unoptimized
      className={`shrink-0 ${className}`}
    />
  );
}
