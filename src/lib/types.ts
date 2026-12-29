export type Role = 'ADMIN' | 'RECEPTIONIST' | 'DOCTOR' | 'PATIENT';

export type AppointmentStatus =
  | 'BOOKED'
  | 'CHECKED_IN'
  | 'IN_CONSULTATION'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW'
  | 'NEEDS_REBOOKING';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  branchId: string | null;
}

export interface BranchItem {
  id: string;
  name: string;
  code: string;
  address: string;
  phone: string;
}

export interface DoctorItem {
  id: string;
  branchId: string;
  specialty: string;
  roomNumber: string;
  user: { name: string };
  branch: { id: string; name: string; code: string };
}

export interface SlotItem {
  tokenNumber: number;
  slotStartUtc: string;
  slotEndUtc: string;
  timeLabelDhaka: string;
  isAvailable: boolean;
}

export interface AppointmentItem {
  id: string;
  branchId: string;
  doctorId: string;
  patientId: string;
  scheduleId: string;
  clinicDate: string;
  slotStartUtc: string;
  slotEndUtc: string;
  tokenNumber: number;
  status: AppointmentStatus;
  reason: string | null;
  rebookedFromId: string | null;
  branch: { name: string; code: string };
  doctor: { roomNumber: string; specialty: string; user: { name: string } };
  patient: { name: string; phone: string };
}

export interface PublicQueueState {
  branchId: string;
  doctorId: string;
  clinicDate: string;
  currentToken: number | null;
  waitingCount: number;
  upcomingTokens: number[];
  slotDurationMinutes: number;
  patientsAhead: number;
  estimatedWaitMinutes: number;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  reason: string | null;
  createdAt: string;
  actor: { id: string; name: string; role: Role };
}