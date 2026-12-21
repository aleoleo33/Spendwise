'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, Mail, UserRound, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signIn, signUp, useSession } from '@/lib/auth-client';
import { LogoMark } from '@/components/layout/LogoMark';

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isLogin = mode === 'login';

  useEffect(() => {
    if (!isPending && session) router.replace('/');
  }, [isPending, session, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = isLogin
        ? await signIn.email({ email, password })
        : await signUp.email({ email, password, name });
      if (result.error) {
        setError(result.error.message || 'Terjadi kesalahan. Coba lagi.');
        return;
      }
      router.replace('/');
      router.refresh();
    } catch {
      setError('Tidak dapat terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[400px]">
      <div className="mb-7 flex items-center gap-2.5 text-xl font-extrabold tracking-[-0.045em] sm:mb-10">
        <LogoMark size={38} />
        <span aria-hidden="true">SpendWise</span>
      </div>
      <h1 className="text-[min(7.5vw,clamp(1.75rem,3vw,2.2rem))] leading-tight font-bold tracking-[-0.035em]">
        {isLogin ? 'Selamat datang kembali' : 'Buat akun baru'}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-foreground/65">
        {isLogin
          ? 'Masuk untuk melihat ringkasan keuanganmu.'
          : 'Daftar untuk mulai mencatat pemasukan dan pengeluaran.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-5 sm:mt-9">
        {!isLogin && (
          <AuthField
            id="name"
            label="Nama lengkap"
            icon={UserRound}
            autoComplete="name"
            placeholder="Nama kamu"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}

        <AuthField
          id="email"
          label="Email"
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="nama@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <AuthField
          id="password"
          label="Kata sandi"
          icon={LockKeyhole}
          type={showPassword ? 'text' : 'password'}
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          placeholder={isLogin ? 'Masukkan kata sandi' : 'Minimal 8 karakter'}
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        >
          <button
            type="button"
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center rounded-xl text-muted-foreground hover:text-foreground focus-visible:outline-2"
          >
            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </AuthField>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-[var(--pill-negative-bg)] px-3 py-2 text-sm font-medium text-[var(--pill-negative-ink)]"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="group mt-2 h-12 w-full cursor-pointer gap-2 rounded-xl text-[15px] font-semibold"
        >
          {isLogin ? 'Masuk' : 'Daftar'}
          {loading ? (
            <Loader2 className="animate-spin" />
          ) : (
            <ArrowRight className="size-[18px] motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
          )}
        </Button>
      </form>

      <p className="mt-7 text-center text-sm text-foreground/65">
        {isLogin ? 'Belum punya akun? ' : 'Sudah punya akun? '}
        <Link
          href={isLogin ? '/register' : '/login'}
          className="font-bold text-[#c13d15] underline-offset-4 hover:underline dark:text-[var(--accent-hue)]"
        >
          {isLogin ? 'Daftar sekarang' : 'Masuk di sini'}
        </Link>
      </p>
    </div>
  );
}

type AuthFieldProps = React.ComponentProps<'input'> & {
  id: string;
  label: string;
  icon: LucideIcon;
};

function AuthField({ id, label, icon: Icon, children, ...props }: AuthFieldProps) {
  return (
    <div className="grid gap-2.5">
      <Label className="font-semibold" htmlFor={id}>{label}</Label>
      <div className="relative">
        <Icon size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={id}
          name={id}
          required
          className="h-12 rounded-xl pr-4 pl-11 placeholder:text-foreground/60 focus-visible:border-[var(--accent-hue)] focus-visible:ring-orange-500/15 [&:has(+button)]:pr-12"
          {...props}
        />
        {children}
      </div>
    </div>
  );
}
