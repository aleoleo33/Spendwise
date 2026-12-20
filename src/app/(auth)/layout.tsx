'use client';

import Image from 'next/image';
import { usePathname } from 'next/navigation';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const isLogin = usePathname()?.startsWith('/login');
  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <Image
          src={isLogin ? '/auth-login.svg' : '/auth-register.svg'}
          alt={isLogin ? 'Welcome back to Spendwise' : 'Create a Spendwise account'}
          fill
          priority
          unoptimized
          sizes="50vw"
          className="object-cover object-center"
        />
      </div>
      <div className="grid place-items-center px-4 py-10">{children}</div>
    </main>
  );
}
