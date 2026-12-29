'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { formatDhakaTime, getTodayDhaka } from '@/lib/time';
import { AppointmentItem, AppointmentStatus, Role } from '@/lib/types';

interface Props {
  role: Role;
  refreshKey: number;
  onUpdated: () => void;
}

export function StaffAppointmentsTable({ role, refreshKey, onUpdated }: Props) {
  const [date, setDate] = useState(getTodayDhaka());
  const [showAllDates, setShowAllDates] = useState(false);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = !showAllDates && date ? `?date=${encodeURIComponent(date)}` : '';
      const data = await apiFetch<{ appointments: AppointmentItem[] }>(`/api/appointments${qs}`);
      setAppointments(data.appointments);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  }, [date, showAllDates]);

  useEffect(() => {
    void loadList();
  }, [loadList, refreshKey]);

  async function transitionStatus(id: string, status: AppointmentStatus) {
    setBusyId(id);
    setError('');
    try {
      await apiFetch(`/api/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadList();
      onUpdated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setBusyId(null);
    }
  }

  const canCheckInOrCancel = role === 'RECEPTIONIST' || role === 'ADMIN';
  const canConsult = role === 'DOCTOR' || role === 'ADMIN';

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Branch Appointments Queue</h2>
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-1.5 text-slate-600">
            <input
              type="checkbox"
              checked={showAllDates}
              onChange={(e) => setShowAllDates(e.target.checked)}
            />
            All dates
          </label>
          {!showAllDates && (
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded border border-slate-300 px-2.5 py-1 text-sm"
            />
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading branch queue...</p>
      ) : appointments.length === 0 ? (
        <p className="text-sm text-slate-500">No appointments found for this filter.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">Token</th>
                <th className="py-2 pr-3">Time (Dhaka)</th>
                <th className="py-2 pr-3">Patient</th>
                <th className="py-2 pr-3">Doctor</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((appt) => {
                const isBusy = busyId === appt.id;
                return (
                  <tr key={appt.id}>
                    <td className="py-2.5 pr-3 font-bold">#{appt.tokenNumber}</td>
                    <td className="py-2.5 pr-3">
                      <div>{appt.clinicDate}</div>
                      <div className="text-xs text-slate-500">{formatDhakaTime(appt.slotStartUtc)}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium">{appt.patient.name}</div>
                      <div className="text-xs text-slate-500">{appt.patient.phone}</div>
                    </td>
                    <td className="py-2.5 pr-3">{appt.doctor.user.name}</td>
                    <td className="py-2.5 pr-3">
                      <span className="px-2 py-0.5 text-xs font-semibold rounded bg-slate-100 text-slate-800">
                        {appt.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right space-x-1.5">
                      {canCheckInOrCancel && appt.status === 'BOOKED' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void transitionStatus(appt.id, 'CHECKED_IN')}
                          className="px-2 py-1 rounded bg-teal-700 text-white text-xs hover:bg-teal-800 disabled:opacity-50"
                        >
                          Check In
                        </button>
                      )}
                      {canConsult && appt.status === 'CHECKED_IN' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void transitionStatus(appt.id, 'IN_CONSULTATION')}
                          className="px-2 py-1 rounded bg-blue-700 text-white text-xs hover:bg-blue-800 disabled:opacity-50"
                        >
                          Start Consult
                        </button>
                      )}
                      {canConsult && appt.status === 'IN_CONSULTATION' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void transitionStatus(appt.id, 'COMPLETED')}
                          className="px-2 py-1 rounded bg-emerald-700 text-white text-xs hover:bg-emerald-800 disabled:opacity-50"
                        >
                          Complete
                        </button>
                      )}
                      {(appt.status === 'BOOKED' || appt.status === 'CHECKED_IN') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void transitionStatus(appt.id, 'NO_SHOW')}
                          className="px-2 py-1 rounded border border-slate-300 text-slate-700 text-xs hover:bg-slate-50"
                        >
                          No Show
                        </button>
                      )}
                      {canCheckInOrCancel &&
                        (appt.status === 'BOOKED' ||
                          appt.status === 'CHECKED_IN' ||
                          appt.status === 'NEEDS_REBOOKING') && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void transitionStatus(appt.id, 'CANCELLED')}
                            className="px-2 py-1 rounded border border-red-300 text-red-700 text-xs hover:bg-red-50"
                          >
                            Cancel
                          </button>
                        )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}