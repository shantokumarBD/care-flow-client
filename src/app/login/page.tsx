import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth/LoginForm';
import { getServerUser } from '@/lib/server-auth';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const user = await getServerUser();
  if (user) {
    redirect('/dashboard');
  }

  const { callbackUrl } = await searchParams;

  return (
    <main className="min-h-[calc(100vh-64px)] flex items-center justify-center p-6">
      <LoginForm callbackUrl={callbackUrl} />
    </main>
  );
}