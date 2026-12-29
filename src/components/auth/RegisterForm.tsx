'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { AuthUser } from '@/lib/types';

function getSafeRedirect(param?: string): string {
  if (!param) return '/dashboard';
  if (!param.startsWith('/') || param.startsWith('//') || param.includes('://')) {
    return '/dashboard';
  }
  return param;
}

export function RegisterForm({ callbackUrl }: { callbackUrl?: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const destination = getSafeRedirect(callbackUrl);
  const loginHref =
    destination !== '/dashboard'
      ? `/login?callbackUrl=${encodeURIComponent(destination)}`
      : '/login';

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    const formData = new FormData(e.currentTarget);
    const name = String(formData.get('name') ?? '').trim();
    const email = String(formData.get('email') ?? '').trim().toLowerCase();
    const phone = String(formData.get('phone') ?? '').trim();
    const password = String(formData.get('password') ?? '');

    if (name.length < 2 || !email || phone.length < 8 || password.length < 8) {
      setError('Please fill all fields (password min 8 chars, valid phone)');
      return;
    }

    setLoading(true);
    try {
      await apiFetch<{ user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, password }),
      });
      router.push(loginHref);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Patient Registration</h1>
      <p className="mt-1 text-sm text-slate-600">
        Register once as a global patient and book across all CareFlow branches.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700">
            Full Name
          </label>
          <input
            id="reg-name"
            name="name"
            type="text"
            required
            minLength={2}
            disabled={loading}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700">
            Email
          </label>
          <input
            id="reg-email"
            name="email"
            type="email"
            required
            disabled={loading}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700">
            Phone
          </label>
          <input
            id="reg-phone"
            name="phone"
            type="text"
            required
            minLength={8}
            disabled={loading}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700">
            Password (min 8 chars)
          </label>
          <input
            id="reg-password"
            name="password"
            type="password"
            required
            minLength={8}
            disabled={loading}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 rounded bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50"
        >
          {loading ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Already registered?{' '}
        <Link href={loginHref} className="text-teal-700 font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}