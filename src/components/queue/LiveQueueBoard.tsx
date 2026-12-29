'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { apiFetch } from '@/lib/api';
import { getTodayDhaka } from '@/lib/time';
import { BranchItem, DoctorItem, PublicQueueState } from '@/lib/types';

interface Props {
  initialBranches: BranchItem[];
  initialDoctors: DoctorItem[];
  isAuthenticated: boolean;
}

export function LiveQueueBoard({ initialBranches, initialDoctors, isAuthenticated }: Props) {
  const initialBranchId = initialBranches[0]?.id ?? '';
  const [branchId, setBranchId] = useState(initialBranchId);
  const doctorsForBranch = useMemo(
    () => initialDoctors.filter((d) => !branchId || d.branchId === branchId),
    [initialDoctors, branchId],
  );

  const [doctorId, setDoctorId] = useState(
    () => initialDoctors.find((d) => !initialBranchId || d.branchId === initialBranchId)?.id ?? '',
  );
  const [clinicDate, setClinicDate] = useState(getTodayDhaka());
  const [tokenInput, setTokenInput] = useState('');
  const [queue, setQueue] = useState<PublicQueueState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleBranchChange(nextBranchId: string) {
    setBranchId(nextBranchId);
    const firstDoctor = initialDoctors.find((d) => d.branchId === nextBranchId);
    setDoctorId(firstDoctor?.id ?? '');
    setError('');
  }

  const fetchQueue = useCallback(async () => {
    if (!branchId || !doctorId || !clinicDate) {
      setQueue(null);
      return;
    }
    const activeDoc = initialDoctors.find((d) => d.id === doctorId);
    if (!activeDoc || activeDoc.branchId !== branchId) {
      return;
    }

    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ branchId, doctorId, date: clinicDate });
      const parsedToken = Number(tokenInput);
      if (tokenInput.trim() && Number.isInteger(parsedToken) && parsedToken > 0) {
        params.set('tokenNumber', String(parsedToken));
      }

      const data = await apiFetch<{ queue: PublicQueueState }>(`/api/queue?${params.toString()}`);
      setQueue(data.queue);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load queue');
    } finally {
      setLoading(false);
    }
  }, [branchId, doctorId, clinicDate, tokenInput, initialDoctors]);

  useEffect(() => {
    void fetchQueue();
  }, [fetchQueue]);

  const queueTarget = useMemo(
    () => (branchId && doctorId && clinicDate ? { branchId, doctorId, clinicDate } : null),
    [branchId, doctorId, clinicDate],
  );

  const handleQueueUpdated = useCallback(
    (incoming: PublicQueueState) => {
      if (
        incoming.branchId === branchId &&
        incoming.doctorId === doctorId &&
        incoming.clinicDate === clinicDate
      ) {
        if (tokenInput.trim()) {
          void fetchQueue();
        } else {
          setQueue(incoming);
        }
      }
    },
    [branchId, doctorId, clinicDate, tokenInput, fetchQueue],
  );

  useSocket({
    authenticated: isAuthenticated,
    queueTarget,
    onQueueUpdated: handleQueueUpdated,
  });

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Live Anonymized Waiting Queue</h1>
          <p className="mt-1 text-sm text-slate-600">
            Real-time token updates in Asia/Dhaka time. No patient personal details are displayed.
          </p>
        </div>
        <Link
          href={isAuthenticated ? '/dashboard' : '/login'}
          className="px-4 py-2 rounded bg-teal-700 text-white text-sm font-medium hover:bg-teal-800"
        >
          {isAuthenticated ? 'Open My Dashboard' : 'Login to Book / Manage'}
        </Link>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Branch</label>
          <select
            value={branchId}
            onChange={(e) => handleBranchChange(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          >
            {initialBranches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Doctor</label>
          <select
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          >
            {doctorsForBranch.map((d) => (
              <option key={d.id} value={d.id}>
                {d.user.name} ({d.specialty})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Clinic Date (Dhaka)
          </label>
          <input
            type="date"
            value={clinicDate}
            onChange={(e) => setClinicDate(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Your Token # (Optional)
          </label>
          <input
            type="number"
            min={1}
            placeholder="e.g. 4"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading && !queue ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
          Loading live queue...
        </div>
      ) : !queue ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
          Select a branch and doctor to view the live queue.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-semibold uppercase text-slate-500">Current Token</div>
              <div className="mt-2 text-3xl font-bold text-teal-700">
                {queue.currentToken !== null ? `#${queue.currentToken}` : '—'}
              </div>
              <div className="mt-1 text-xs text-slate-500">Currently in consultation</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-semibold uppercase text-slate-500">
                {tokenInput.trim() ? 'Checked-In Ahead of You' : 'Checked-In Waiting'}
              </div>
              <div className="mt-2 text-3xl font-bold text-slate-900">
                {tokenInput.trim() ? queue.patientsAhead : queue.waitingCount}
              </div>
              <div className="mt-1 text-xs text-slate-500">Total waiting: {queue.waitingCount}</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-semibold uppercase text-slate-500">Estimated Wait</div>
              <div className="mt-2 text-3xl font-bold text-slate-900">
                {queue.estimatedWaitMinutes} min
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {queue.slotDurationMinutes} min per slot
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-sm font-semibold text-slate-800 mb-3">
              Upcoming Checked-In Tokens
            </div>
            {queue.upcomingTokens.length === 0 ? (
              <p className="text-sm text-slate-500">No patients currently waiting in check-in queue.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {queue.upcomingTokens.map((t) => (
                  <span
                    key={t}
                    className="px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-sm font-semibold"
                  >
                    Token #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}