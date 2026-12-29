'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { formatDhakaTime, getTodayDhaka } from '@/lib/time';
import { BranchItem, DoctorItem, SlotItem } from '@/lib/types';

interface SlotsResponse {
  clinicDate: string;
  onLeave: boolean;
  leaveReason: string | null;
  scheduleId: string | null;
  slots: SlotItem[];
}

interface Props {
  branches: BranchItem[];
  doctors: DoctorItem[];
  patientId?: string;
  fixedBranchId?: string | null;
  onBooked: () => void;
}

export function SlotBookingForm({
  branches,
  doctors,
  patientId,
  fixedBranchId,
  onBooked,
}: Props) {
  const initialBranchId = fixedBranchId ?? branches[0]?.id ?? '';
  const [branchId, setBranchId] = useState(initialBranchId);
  const branchDoctors = useMemo(
    () => doctors.filter((d) => !branchId || d.branchId === branchId),
    [doctors, branchId],
  );
  const [doctorId, setDoctorId] = useState(
    () => doctors.find((d) => !initialBranchId || d.branchId === initialBranchId)?.id ?? '',
  );
  const [date, setDate] = useState(getTodayDhaka());
  const [slotsData, setSlotsData] = useState<SlotsResponse | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotItem | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [reason, setReason] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  function handleBranchChange(nextBranchId: string) {
    setBranchId(nextBranchId);
    const firstDoctor = doctors.find((d) => d.branchId === nextBranchId);
    setDoctorId(firstDoctor?.id ?? '');
    setSelectedSlot(null);
    setError('');
  }

  const loadSlots = useCallback(async () => {
    if (!branchId || !doctorId || !date) return;
    const activeDoc = doctors.find((d) => d.id === doctorId);
    if (!activeDoc || activeDoc.branchId !== branchId) return;

    setLoadingSlots(true);
    setError('');
    setSelectedSlot(null);
    try {
      const qs = new URLSearchParams({ branchId, date });
      const data = await apiFetch<SlotsResponse>(`/api/doctors/${doctorId}/slots?${qs.toString()}`);
      setSlotsData(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load slots');
    } finally {
      setLoadingSlots(false);
    }
  }, [branchId, doctorId, date, doctors]);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  function handleSelectSlot(slot: SlotItem) {
    setSelectedSlot(slot);
    setIdempotencyKey(crypto.randomUUID());
    setSuccessMsg('');
    setError('');
  }

  async function handleBook() {
    if (!selectedSlot || !slotsData?.scheduleId || !idempotencyKey) return;
    setSubmitting(true);
    setError('');
    setSuccessMsg('');

    try {
      const data = await apiFetch<{ appointment: { tokenNumber: number; clinicDate: string } }>(
        '/api/appointments',
        {
          method: 'POST',
          headers: { 'Idempotency-Key': idempotencyKey },
          body: JSON.stringify({
            doctorId,
            branchId,
            scheduleId: slotsData.scheduleId,
            slotStartUtc: selectedSlot.slotStartUtc,
            ...(patientId ? { patientId } : {}),
            ...(reason.trim() ? { reason: reason.trim() } : {}),
          }),
        },
      );
      setSuccessMsg(
        `Confirmed! Token #${data.appointment.tokenNumber} for ${data.appointment.clinicDate}.`,
      );
      setSelectedSlot(null);
      setReason('');
      await loadSlots();
      onBooked();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Booking failed');
      await loadSlots();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">Book an Appointment</h2>

      {error && (
        <div role="alert" className="p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-3 rounded bg-teal-50 border border-teal-200 text-sm text-teal-800">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Branch</label>
          <select
            value={branchId}
            disabled={Boolean(fixedBranchId)}
            onChange={(e) => handleBranchChange(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
          >
            {branches.map((b) => (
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
            {branchDoctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.user.name} — {d.specialty} ({d.roomNumber})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Date (Dhaka)</label>
          <input
            type="date"
            min={getTodayDhaka()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {loadingSlots ? (
        <p className="text-sm text-slate-500">Loading available slots...</p>
      ) : slotsData?.onLeave ? (
        <div className="p-3 rounded bg-amber-50 border border-amber-200 text-sm text-amber-800">
          Doctor is on leave on {slotsData.clinicDate}: {slotsData.leaveReason}
        </div>
      ) : !slotsData || slotsData.slots.length === 0 ? (
        <p className="text-sm text-slate-500">No schedule available for this day.</p>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {slotsData.slots.map((slot) => {
            const isSelected = selectedSlot?.slotStartUtc === slot.slotStartUtc;
            return (
              <button
                key={slot.slotStartUtc}
                type="button"
                disabled={!slot.isAvailable || submitting}
                onClick={() => handleSelectSlot(slot)}
                className={`p-2 rounded border text-xs font-medium ${
                  isSelected
                    ? 'bg-teal-700 text-white border-teal-700'
                    : slot.isAvailable
                    ? 'bg-white text-slate-800 border-slate-300 hover:border-teal-600'
                    : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                }`}
              >
                <div>{formatDhakaTime(slot.slotStartUtc)}</div>
                <div className="text-[11px] opacity-80">Token #{slot.tokenNumber}</div>
              </button>
            );
          })}
        </div>
      )}

      {selectedSlot && (
        <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Reason / symptoms (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="flex-1 min-w-48 rounded border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleBook()}
            className="px-4 py-2 rounded bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50"
          >
            {submitting
              ? 'Booking...'
              : `Confirm ${formatDhakaTime(selectedSlot.slotStartUtc)} (Token #${selectedSlot.tokenNumber})`}
          </button>
        </div>
      )}
    </section>
  );
}