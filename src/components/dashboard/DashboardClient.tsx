'use client';

import { useState } from 'react';
import { PatientAppointments } from '@/components/booking/PatientAppointments';
import { SlotBookingForm } from '@/components/booking/SlotBookingForm';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { AuthUser, BranchItem, DoctorItem } from '@/lib/types';

interface Props {
  user: AuthUser;
  branches: BranchItem[];
  doctors: DoctorItem[];
}

export function DashboardClient({ user, branches, doctors }: Props) {
  const [refreshKey, setRefreshKey] = useState(0);
  const bumpRefresh = () => setRefreshKey((k) => k + 1);

  return (
    <main className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">CareFlow Dashboard</h1>
          <p className="text-sm text-slate-600">
            Signed in as {user.name} ({user.role})
          </p>
        </div>
        <NotificationBell onNoticeReceived={bumpRefresh} />
      </div>

      {user.role === 'PATIENT' ? (
        <div className="space-y-6">
          <SlotBookingForm branches={branches} doctors={doctors} onBooked={bumpRefresh} />
          <PatientAppointments refreshKey={refreshKey} />
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-600">
          Staff workspaces (Receptionist, Doctor, and Admin Audit) will be connected in Phase 9.
        </div>
      )}
    </main>
  );
}