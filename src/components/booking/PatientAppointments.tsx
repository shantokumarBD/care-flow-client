'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { formatDhakaTime, getTodayDhaka } from '@/lib/time';
import { AppointmentItem, SlotItem } from '@/lib/types';

export function PatientAppointments({ refreshKey }: { refreshKey: number }) {
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Rebook modal state
  const [rebookTarget, setRebookTarget] = useState<AppointmentItem | null>(null);
  const [rebookDate, setRebookDate] = useState(getTodayDhaka());
  const [scheduleId, setScheduleId] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<SlotItem | null>(null);
  const [rebookKey, setRebookKey] = useState('');
  const [busy, setBusy] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch<{ appointments: AppointmentItem[] }>('/api/appointments');
      setAppointments(data.appointments);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments, refreshKey]);

  useEffect(() => {
    if (!rebookTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRebookTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rebookTarget]);

  useEffect(() => {
    if (!rebookTarget) return;
    async function loadRebookSlots() {
      if (!rebookTarget) return;
      setSelectedSlot(null);
      const qs = new URLSearchParams({ branchId: rebookTarget.branchId, date: rebookDate });
      const data = await apiFetch<{ scheduleId: string | null; slots: SlotItem[] }>(
        `/api/doctors/${rebookTarget.doctorId}/slots?${qs.toString()}`,
      );
      setScheduleId(data.scheduleId);
      setSlots(data.slots);
    }
    void loadRebookSlots();
  }, [rebookTarget, rebookDate]);

  async function handleCancel(id: string) {
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/api/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELLED', reason: 'Cancelled by patient' }),
      });
      await loadAppointments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Cancel failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleRebook() {
    if (!rebookTarget || !scheduleId || !selectedSlot || !rebookKey) return;
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/api/appointments/${rebookTarget.id}/rebook`, {
        method: 'POST',
        headers: { 'Idempotency-Key': rebookKey },
        body: JSON.stringify({
          scheduleId,
          slotStartUtc: selectedSlot.slotStartUtc,
        }),
      });
      setRebookTarget(null);
      await loadAppointments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Rebook failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">My Appointments</h2>

      {error && (
        <div role="alert" className="p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading appointments...</p>
      ) : appointments.length === 0 ? (
        <p className="text-sm text-slate-500">No appointments booked yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">Date &amp; Time (Dhaka)</th>
                <th className="py-2 pr-3">Branch &amp; Doctor</th>
                <th className="py-2 pr-3">Token</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((appt) => (
                <tr
                  key={appt.id}
                  className={appt.status === 'NEEDS_REBOOKING' ? 'bg-amber-50' : ''}
                >
                  <td className="py-3 pr-3">
                    <div className="font-medium">{appt.clinicDate}</div>
                    <div className="text-xs text-slate-500">{formatDhakaTime(appt.slotStartUtc)}</div>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-medium">{appt.doctor.user.name}</div>
                    <div className="text-xs text-slate-500">
                      {appt.branch.name} · {appt.doctor.roomNumber}
                    </div>
                  </td>
                  <td className="py-3 pr-3 font-semibold">#{appt.tokenNumber}</td>
                  <td className="py-3 pr-3">
                    <span className="px-2 py-0.5 text-xs font-semibold rounded bg-slate-100 text-slate-800">
                      {appt.status}
                    </span>
                  </td>
                  <td className="py-3 text-right space-x-2">
                    {appt.status === 'NEEDS_REBOOKING' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setRebookTarget(appt);
                          setRebookDate(getTodayDhaka());
                          setRebookKey(crypto.randomUUID());
                        }}
                        className="px-2.5 py-1 rounded bg-amber-600 text-white text-xs font-medium hover:bg-amber-700"
                      >
                        Rebook
                      </button>
                    )}
                    {(appt.status === 'BOOKED' ||
                      appt.status === 'CHECKED_IN' ||
                      appt.status === 'NEEDS_REBOOKING') && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleCancel(appt.id)}
                        className="px-2.5 py-1 rounded border border-red-300 text-red-700 text-xs hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rebookTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-lg w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Rebook {rebookTarget.doctor.user.name}
              </h3>
              <button
                type="button"
                onClick={() => setRebookTarget(null)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Esc / Close
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                New Clinic Date (Dhaka)
              </label>
              <input
                type="date"
                min={getTodayDhaka()}
                value={rebookDate}
                onChange={(e) => setRebookDate(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
              {slots.length === 0 ? (
                <p className="col-span-3 text-xs text-slate-500">No slots on this date.</p>
              ) : (
                slots.map((s) => (
                  <button
                    key={s.slotStartUtc}
                    type="button"
                    disabled={!s.isAvailable || busy}
                    onClick={() => setSelectedSlot(s)}
                    className={`p-2 rounded border text-xs ${
                      selectedSlot?.slotStartUtc === s.slotStartUtc
                        ? 'bg-teal-700 text-white border-teal-700'
                        : s.isAvailable
                        ? 'border-slate-300 hover:border-teal-600'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {formatDhakaTime(s.slotStartUtc)} (#{s.tokenNumber})
                  </button>
                ))
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRebookTarget(null)}
                className="px-3 py-1.5 rounded border border-slate-300 text-sm"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!selectedSlot || busy}
                onClick={() => void handleRebook()}
                className="px-4 py-1.5 rounded bg-teal-700 text-white text-sm font-medium disabled:opacity-50"
              >
                {busy ? 'Rebooking...' : 'Confirm Rebook'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}