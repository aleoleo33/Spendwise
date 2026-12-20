import type { Metadata } from 'next';
import AuthForm from '@/components/auth/AuthForm';

export const metadata: Metadata = { title: 'Masuk — SpendWise' };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
