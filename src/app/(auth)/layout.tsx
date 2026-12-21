import AuthBanner from '@/components/auth/AuthBanner';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-svh grid-rows-[auto_1fr] bg-card p-3 min-[900px]:grid-cols-2 min-[900px]:grid-rows-1 min-[900px]:p-5">
      <AuthBanner />
      <div className="grid place-items-center px-3 py-8 sm:px-10 min-[900px]:py-12">
        {children}
      </div>
    </main>
  );
}
