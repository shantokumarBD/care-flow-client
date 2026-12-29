import { redirect } from 'next/navigation';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { getServerUser } from '@/lib/server-auth';

export default async function RegisterPage({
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
      <RegisterForm callbackUrl={callbackUrl} />
    </main>
  );
}