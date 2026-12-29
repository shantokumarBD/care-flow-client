'use client';

import { FormEvent, useMemo, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { getTodayDhaka } from '@/lib/time';
import { AuthUser, DoctorItem } from '@/lib/types';

interface Props {
  user: AuthUser;
  doctors: DoctorItem[];
  onLeaveCreated: () => void;
}

export function DoctorLeavePanel({ user, doctors, onLeaveCreated }: Props) {
  const branchDoctors = useMemo(
    () => doctors.filter((d) => !user.branchId || d.branchId === user.branchId),
    [doctors, user.branchId],
  );
  const defaultDoctor =
    branchDoctors.find((d) => d.user.name === user.name) ?? branchDoctors[0] ?? null;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const formData = new FormData(formEl);

    const doctorId = String(formData.get('doctorId') ?? defaultDoctor?.id ?? '');
    const leaveDate = String(formData.get('leaveDate') ?? '');
    const reason = String(formData.get('reason') ?? '').trim();

    if (!doctorId || !leaveDate || reason.length < 3) {
      setError('Doctor, leave date, and reason (min 3 chars) are required');
      return;
    }

    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const data = await apiFetch<{ affectedCount: number }>('/api/leaves', {
        method: 'POST',
        body: JSON.stringify({ doctorId, leaveDate, reason }),
      });
      setSuccess(
        `Leave saved for ${leaveDate}. ${data.affectedCount} appointment(s) marked NEEDS_REBOOKING and notified.`,
      );
      formEl.reset();
      onLeaveCreated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create leave');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
      <h2 className="text-lg font-semibold text-slate-900">Declare Doctor Leave</h2>

      {error && (
        <div role="alert" className="p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 rounded bg-teal-50 border border-teal-200 text-sm text-teal-800">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <div>
          <label htmlFor="leave-doctor" className="block text-xs font-semibold text-slate-600 mb-1">
            Doctor
          </label>
          <select
            id="leave-doctor"
            name="doctorId"
            defaultValue={defaultDoctor?.id ?? ''}
            disabled={user.role === 'DOCTOR' || busy}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
          >
            {branchDoctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.user.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="leave-date" className="block text-xs font-semibold text-slate-600 mb-1">
            Leave Date (Dhaka)
          </label>
          <input
            id="leave-date"
            name="leaveDate"
            type="date"
            required
            min={getTodayDhaka()}
            defaultValue={getTodayDhaka()}
            disabled={busy}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>

        <div>
          <label htmlFor="leave-reason" className="block text-xs font-semibold text-slate-600 mb-1">
            Reason
          </label>
          <input
            id="leave-reason"
            name="reason"
            type="text"
            required
            minLength={3}
            disabled={busy}
            placeholder="e.g. Emergency conference"
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>

        <button
          type="submit"
          disabled={busy || !defaultDoctor}
          className="py-2 px-4 rounded bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 disabled:opacity-50"
        >
          {busy ? 'Saving...' : 'Declare Leave'}
        </button>
      </form>
    </section>
  );
}