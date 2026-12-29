'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { formatDhakaDateTime } from '@/lib/time';
import { AuditLogItem, AuthUser, DoctorItem } from '@/lib/types';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function AdminPanel({
  user,
  doctors,
  refreshKey,
}: {
  user: AuthUser;
  doctors: DoctorItem[];
  refreshKey: number;
}) {
  const branchDoctors = useMemo(
    () => doctors.filter((d) => !user.branchId || d.branchId === user.branchId),
    [doctors, user.branchId],
  );

  const [saving, setSaving] = useState(false);
  const [scheduleMsg, setScheduleMsg] = useState('');
  const [scheduleErr, setScheduleErr] = useState('');
  const [logs, setLogs] = useState<AuditLogItem[]>([]);

  const loadLogs = useCallback(async () => {
    try {
      const data = await apiFetch<{ logs: AuditLogItem[] }>('/api/audit-logs');
      setLogs(data.logs);
    } catch {
      // Handled gracefully
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs, refreshKey]);

  async function handleCreateSchedule(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const doctorId = String(formData.get('doctorId') ?? '');
    const dayOfWeek = Number(formData.get('dayOfWeek') ?? 0);
    const startTime = String(formData.get('startTime') ?? '');
    const endTime = String(formData.get('endTime') ?? '');
    const slotDurationMinutes = Number(formData.get('slotDurationMinutes') ?? 15);

    const targetDoc = branchDoctors.find((d) => d.id === doctorId);
    if (!targetDoc) {
      setScheduleErr('Please select a valid doctor');
      return;
    }

    setScheduleMsg('');
    setScheduleErr('');
    setSaving(true);
    try {
      await apiFetch('/api/schedules', {
        method: 'POST',
        body: JSON.stringify({
          doctorId,
          branchId: targetDoc.branchId,
          dayOfWeek,
          startTime,
          endTime,
          slotDurationMinutes,
        }),
      });
      setScheduleMsg(`Active schedule saved for ${WEEKDAYS[dayOfWeek]}.`);
      await loadLogs();
    } catch (err: unknown) {
      setScheduleErr(err instanceof Error ? err.message : 'Failed to create schedule');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Create Doctor Schedule</h2>
        {scheduleErr && (
          <div role="alert" className="p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700">
            {scheduleErr}
          </div>
        )}
        {scheduleMsg && (
          <div className="p-3 rounded bg-teal-50 border border-teal-200 text-sm text-teal-800">
            {scheduleMsg}
          </div>
        )}

        <form onSubmit={handleCreateSchedule} className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
          <div className="md:col-span-2">
            <label htmlFor="sched-doctor" className="block text-xs font-semibold text-slate-600 mb-1">
              Doctor
            </label>
            <select
              id="sched-doctor"
              name="doctorId"
              defaultValue={branchDoctors[0]?.id ?? ''}
              disabled={saving}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            >
              {branchDoctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.user.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sched-day" className="block text-xs font-semibold text-slate-600 mb-1">
              Weekday
            </label>
            <select
              id="sched-day"
              name="dayOfWeek"
              defaultValue="0"
              disabled={saving}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            >
              {WEEKDAYS.map((day, idx) => (
                <option key={day} value={idx}>
                  {day}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sched-start" className="block text-xs font-semibold text-slate-600 mb-1">
              Start (Dhaka)
            </label>
            <input
              id="sched-start"
              name="startTime"
              type="time"
              defaultValue="09:00"
              required
              disabled={saving}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="sched-end" className="block text-xs font-semibold text-slate-600 mb-1">
              End (Dhaka)
            </label>
            <input
              id="sched-end"
              name="endTime"
              type="time"
              defaultValue="17:00"
              required
              disabled={saving}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label htmlFor="sched-mins" className="block text-xs font-semibold text-slate-600 mb-1">
                Mins
              </label>
              <input
                id="sched-mins"
                name="slotDurationMinutes"
                type="number"
                min={5}
                max={120}
                defaultValue={15}
                required
                disabled={saving}
                className="w-full rounded border border-slate-300 px-2 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="py-2 px-3 rounded bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Branch Audit Trail</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 uppercase text-slate-500">
                <th className="py-2 pr-3">When (Dhaka)</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Old → New</th>
                <th className="py-2">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2 pr-3 whitespace-nowrap">
                    {formatDhakaDateTime(log.createdAt)}
                  </td>
                  <td className="py-2 pr-3">
                    {log.actor.name} ({log.actor.role})
                  </td>
                  <td className="py-2 pr-3 font-semibold">
                    {log.entityType} · {log.action}
                  </td>
                  <td className="py-2 pr-3 font-mono text-[11px] text-slate-600">
                    {log.oldValue ? JSON.stringify(log.oldValue) : '—'} →{' '}
                    {log.newValue ? JSON.stringify(log.newValue) : '—'}
                  </td>
                  <td className="py-2 text-slate-600">{log.reason ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}