'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { AuthUser } from '@/lib/types';

const DEMO_ACCOUNTS = [
  { label: 'Demo Admin', email: 'admin@careflow.demo', role: 'Branch Admin' },
  { label: 'Demo Receptionist', email: 'reception@careflow.demo', role: 'Receptionist' },
  { label: 'Demo Doctor', email: 'doctor@careflow.demo', role: 'Doctor' },
  { label: 'Demo Patient', email: 'patient@careflow.demo', role: 'Global Patient' },
];

function getSafeRedirect(param?: string): string {
  if (!param) return '/dashboard';
  if (!param.startsWith('/') || param.startsWith('//') || param.includes('://')) {
    return '/dashboard';
  }
  return param;
}

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const destination = getSafeRedirect(callbackUrl);
  const registerHref =
    destination !== '/dashboard'
      ? `/register?callbackUrl=${encodeURIComponent(destination)}`
      : '/register';

  async function submitCredentials(email: string, password: string) {
    setError('');
    setLoading(true);
    try {
      await apiFetch<{ user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      router.push(destination);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get('email') ?? '').trim().toLowerCase();
    const password = String(formData.get('password') ?? '');

    if (!email || !password) {
      setError('Email and password are required');
      return;
    }

    void submitCredentials(email, password);
  }

  return (
    <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Sign in to CareFlow</h1>
      <p className="mt-1 text-sm text-slate-600">Use your account or 1-click demo login below.</p>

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
          <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={loading}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            disabled={loading}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 rounded bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-200">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
          1-Click Demo Login (Seeded Fictional Accounts)
        </p>
        <div className="grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((demo) => (
            <button
              key={demo.email}
              type="button"
              disabled={loading}
              onClick={() => void submitCredentials(demo.email, 'CareFlowDemo123!')}
              className="text-left p-2 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
            >
              <div className="text-xs font-semibold text-slate-800">{demo.label}</div>
              <div className="text-[11px] text-slate-500">{demo.role}</div>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 text-center text-sm text-slate-600">
        New patient?{' '}
        <Link href={registerHref} className="text-teal-700 font-medium hover:underline">
          Create account
        </Link>
      </p>
    </div>
  );
}