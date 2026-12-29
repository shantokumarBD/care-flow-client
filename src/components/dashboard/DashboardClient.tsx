'use client';

import { useState } from 'react';
import { PatientAppointments } from '@/components/booking/PatientAppointments';
import { SlotBookingForm } from '@/components/booking/SlotBookingForm';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { AdminPanel } from '@/components/staff/AdminPanel';
import { DoctorLeavePanel } from '@/components/staff/DoctorLeavePanel';
import { ReceptionistBookingPanel } from '@/components/staff/ReceptionistBookingPanel';
import { StaffAppointmentsTable } from '@/components/staff/StaffAppointmentsTable';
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

      {user.role === 'PATIENT' && (
        <div className="space-y-6">
          <SlotBookingForm branches={branches} doctors={doctors} onBooked={bumpRefresh} />
          <PatientAppointments refreshKey={refreshKey} />
        </div>
      )}

      {user.role === 'RECEPTIONIST' && (
        <div className="space-y-6">
          <ReceptionistBookingPanel
            branches={branches}
            doctors={doctors}
            staffBranchId={user.branchId}
            onBooked={bumpRefresh}
          />
          <StaffAppointmentsTable
            role={user.role}
            refreshKey={refreshKey}
            onUpdated={bumpRefresh}
          />
        </div>
      )}

      {user.role === 'DOCTOR' && (
        <div className="space-y-6">
          <DoctorLeavePanel user={user} doctors={doctors} onLeaveCreated={bumpRefresh} />
          <StaffAppointmentsTable
            role={user.role}
            refreshKey={refreshKey}
            onUpdated={bumpRefresh}
          />
        </div>
      )}

      {user.role === 'ADMIN' && (
        <div className="space-y-6">
          <StaffAppointmentsTable
            role={user.role}
            refreshKey={refreshKey}
            onUpdated={bumpRefresh}
          />
          <DoctorLeavePanel user={user} doctors={doctors} onLeaveCreated={bumpRefresh} />
          <AdminPanel user={user} doctors={doctors} refreshKey={refreshKey} />
        </div>
      )}
    </main>
  );
}