import type {
  AdminDashboardData,
  Appointment,
  ChatResponseData,
  Doctor,
  Schedule,
  SlotAvailability,
} from '@/types/hospital';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      'NETWORK_ERROR',
      'Unable to reach the hospital backend. Make sure the API server is running on port 5000.',
      0
    );
  }

  let payload: {
    success?: boolean;
    data?: T;
    error?: { code?: string; message?: string };
  };

  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      'INVALID_RESPONSE',
      'Received an unexpected response from the server.',
      response.status
    );
  }

  if (!response.ok || !payload?.success) {
    throw new ApiError(
      payload?.error?.code || 'REQUEST_FAILED',
      payload?.error?.message || `Request failed (${response.status})`,
      response.status
    );
  }

  return payload.data as T;
}

export async function sendChatMessage(
  sessionId: string,
  message: string
): Promise<ChatResponseData> {
  return request<ChatResponseData>('/agent/chat', {
    method: 'POST',
    body: JSON.stringify({ sessionId, message }),
  });
}

export async function fetchDoctors(filters?: {
  speciality?: string;
  location?: string;
}): Promise<Doctor[]> {
  const params = new URLSearchParams();
  if (filters?.speciality) params.set('speciality', filters.speciality);
  if (filters?.location) params.set('location', filters.location);
  const qs = params.toString();
  const data = await request<{ doctors: Doctor[] }>(
    `/doctors${qs ? `?${qs}` : ''}`
  );
  return data.doctors;
}

export async function fetchDoctorSlots(
  doctorId: string,
  date: string
): Promise<SlotAvailability> {
  return request<SlotAvailability>(
    `/doctors/${encodeURIComponent(doctorId)}/slots?date=${encodeURIComponent(date)}`
  );
}

export async function fetchAppointmentById(
  appointmentId: string
): Promise<Appointment> {
  const data = await request<{ appointment: Appointment }>(
    `/appointments/${encodeURIComponent(appointmentId)}`
  );
  return data.appointment;
}

export async function cancelAppointment(
  appointmentId: string
): Promise<Appointment> {
  const data = await request<{ appointment: Appointment }>(
    `/appointments/${encodeURIComponent(appointmentId)}/cancel`,
    { method: 'PATCH' }
  );
  return data.appointment;
}

export interface PatientRecord {
  patient_id: string;
  name: string;
  phone: string;
  age: number | null;
  created_at: string;
}

export async function registerPatient(input: {
  name: string;
  phone: string;
  age?: number;
}): Promise<{ patient: PatientRecord; created: boolean }> {
  return request<{ patient: PatientRecord; created: boolean }>('/patients', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function bookAppointment(input: {
  patientId: string;
  doctorId: string;
  date: string;
  time: string;
  reason?: string;
}): Promise<Appointment> {
  const data = await request<{ appointment: Appointment }>('/appointments', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.appointment;
}

export async function lookupAppointmentsByPhone(phone: string): Promise<{
  patient: PatientRecord;
  appointments: Appointment[];
}> {
  return request<{ patient: PatientRecord; appointments: Appointment[] }>(
    `/patients/lookup?phone=${encodeURIComponent(phone)}`
  );
}

export async function adminLogin(
  email: string,
  password: string
): Promise<{ token: string; admin: { email: string; role: string } }> {
  return request<{ token: string; admin: { email: string; role: string } }>(
    '/admin/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }
  );
}

export async function fetchAdminDashboard(
  token: string
): Promise<AdminDashboardData> {
  return request<AdminDashboardData>('/admin/dashboard', { token });
}

export async function adminCreateDoctor(
  token: string,
  input: {
    name: string;
    speciality: string;
    location: string;
    experience_years: number;
    department_id: string;
    status?: 'ACTIVE' | 'INACTIVE';
  }
): Promise<Doctor> {
  const data = await request<{ doctor: Doctor }>('/admin/doctors', {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  });
  return data.doctor;
}

export async function adminUpdateDoctor(
  token: string,
  doctorId: string,
  patch: Partial<{
    name: string;
    speciality: string;
    location: string;
    experience_years: number;
    department_id: string;
    status: 'ACTIVE' | 'INACTIVE';
  }>
): Promise<Doctor> {
  const data = await request<{ doctor: Doctor }>(
    `/admin/doctors/${encodeURIComponent(doctorId)}`,
    {
      method: 'PUT',
      token,
      body: JSON.stringify(patch),
    }
  );
  return data.doctor;
}

export async function adminDeactivateDoctor(
  token: string,
  doctorId: string
): Promise<Doctor> {
  const data = await request<{ doctor: Doctor }>(
    `/admin/doctors/${encodeURIComponent(doctorId)}`,
    {
      method: 'DELETE',
      token,
    }
  );
  return data.doctor;
}

export async function adminSaveSchedule(
  token: string,
  input: {
    doctor_id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    slot_minutes: number;
  }
): Promise<{ schedule: Schedule; updated: boolean }> {
  return request<{ schedule: Schedule; updated: boolean }>('/admin/schedules', {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  });
}

export async function adminUpdateAppointmentStatus(
  token: string,
  appointmentId: string,
  status: 'BOOKED' | 'CANCELLED'
): Promise<Appointment> {
  const data = await request<{ appointment: Appointment }>(
    `/admin/appointments/${encodeURIComponent(appointmentId)}`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify({ status }),
    }
  );
  return data.appointment;
}
