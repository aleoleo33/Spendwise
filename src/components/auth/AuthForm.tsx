'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
    <div className="flex w-full max-w-[400px] flex-col gap-5">
      <div className="flex items-center gap-2.5 px-1">
        <LogoMark size={44} />
        <div className="leading-tight">
          <p className="text-base font-semibold tracking-tight text-foreground">SpendWise</p>
          <p className="text-xs text-muted-foreground">Catatan keuangan & arus kas</p>
        </div>
      </div>

      <Card className="w-full rounded-[24px] p-1">
        <CardHeader className="pt-5">
          <CardTitle className="text-xl font-semibold tracking-tight">
            {isLogin ? 'Masuk ke akun' : 'Buat akun baru'}
          </CardTitle>
          <CardDescription>
            {isLogin
              ? 'Gunakan email dan kata sandi yang sudah terdaftar.'
              : 'Daftar sekali untuk mulai mencatat pemasukan dan pengeluaran.'}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {!isLogin && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="name">Nama lengkap</Label>
                <Input
                  id="name"
                  name="name"
                  autoComplete="name"
                  placeholder="Nama kamu"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 rounded-xl"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">Kata sandi</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                placeholder="Minimal 8 karakter"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[var(--pill-negative-bg)] px-3 py-2 text-xs font-medium text-[var(--pill-negative-ink)]"
              >
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-full text-sm font-semibold"
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {isLogin ? 'Masuk' : 'Daftar'}
            </Button>
          </form>
        </CardContent>

        <div className="px-5 pb-5 text-center text-xs text-muted-foreground">
          {isLogin ? 'Belum punya akun? ' : 'Sudah punya akun? '}
          <Link
            href={isLogin ? '/register' : '/login'}
            className="font-semibold text-[var(--accent-hue)] underline-offset-4 hover:underline"
          >
            {isLogin ? 'Daftar sekarang' : 'Masuk di sini'}
          </Link>
        </div>
      </Card>
    </div>
  );
}
