'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { apiFetch } from '@/lib/api';
import { AuthUser } from '@/lib/types';

export function Navbar({ user }: { user: AuthUser | null }) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-lg font-bold text-teal-700">
            CareFlow
          </Link>
          <nav className="flex items-center gap-4 text-sm text-slate-600">
            <Link href="/" className="hover:text-slate-900">
              Live Queue
            </Link>
            {user && (
              <Link href="/dashboard" className="hover:text-slate-900 font-medium text-teal-700">
                Dashboard
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              <span className="text-slate-700">
                {user.name}{' '}
                <span className="ml-1 px-2 py-0.5 text-xs font-semibold rounded bg-slate-100 text-slate-700">
                  {user.role}
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="px-3 py-1.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {loggingOut ? 'Logging out...' : 'Logout'}
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="px-3 py-1.5 rounded text-slate-700 hover:bg-slate-100">
                Login
              </Link>
              <Link
                href="/register"
                className="px-3 py-1.5 rounded bg-teal-700 text-white hover:bg-teal-800"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}