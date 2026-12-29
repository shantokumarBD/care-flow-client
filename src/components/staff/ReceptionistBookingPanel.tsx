'use client';

import { FormEvent, useState } from 'react';
import { SlotBookingForm } from '@/components/booking/SlotBookingForm';
import { apiFetch } from '@/lib/api';
import { BranchItem, DoctorItem } from '@/lib/types';

interface PatientMatch {
  id: string;
  name: string;
  phone: string;
}

interface Props {
  branches: BranchItem[];
  doctors: DoctorItem[];
  staffBranchId: string | null;
  onBooked: () => void;
}

export function ReceptionistBookingPanel({
  branches,
  doctors,
  staffBranchId,
  onBooked,
}: Props) {
  const [matches, setMatches] = useState<PatientMatch[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientMatch | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  async function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const phone = String(formData.get('phone') ?? '').trim();

    if (phone.length < 3) {
      setError('Enter at least 3 digits of phone number');
      return;
    }

    setError('');
    setSearching(true);
    try {
      const data = await apiFetch<{ patients: PatientMatch[] }>(
        `/api/patients?phone=${encodeURIComponent(phone)}`,
      );
      setMatches(data.patients);
      if (data.patients.length === 1) {
        setSelectedPatient(data.patients[0]);
      } else if (data.patients.length === 0) {
        setSelectedPatient(null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Patient lookup failed');
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Desk Walk-In Booking (Global Patient Lookup)
        </h2>

        {error && (
          <div role="alert" className="p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
          <input
            name="phone"
            type="text"
            required
            minLength={3}
            disabled={searching}
            placeholder="Search patient by phone (e.g. 01755)"
            className="flex-1 min-w-56 rounded border border-slate-300 px-3 py-2 text-sm disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={searching}
            className="px-4 py-2 rounded bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
          >
            {searching ? 'Searching...' : 'Find Patient'}
          </button>
        </form>

        {matches.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {matches.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPatient(p)}
                className={`px-3 py-1.5 rounded border text-xs ${
                  selectedPatient?.id === p.id
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'border-slate-300 hover:bg-slate-50'
                }`}
              >
                {p.name} ({p.phone})
              </button>
            ))}
          </div>
        )}
      </section>

      {selectedPatient && (
        <SlotBookingForm
          branches={branches}
          doctors={doctors}
          patientId={selectedPatient.id}
          fixedBranchId={staffBranchId}
          onBooked={onBooked}
        />
      )}
    </div>
  );
}