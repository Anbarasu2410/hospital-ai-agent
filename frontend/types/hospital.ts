export interface Doctor {
  doctor_id: string;
  name: string;
  speciality: string;
  location: string;
  experience_years: number;
  department_id: string;
  department_name?: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface SlotAvailability {
  doctor_id: string;
  doctor_name: string;
  speciality: string;
  location: string;
  date: string;
  day_of_week: number;
  all_slots: string[];
  booked_slots: string[];
  available_slots: string[];
}

export interface Appointment {
  appointment_id: string;
  patient_id: string;
  patient_name?: string;
  patient_phone?: string;
  doctor_id: string;
  doctor_name?: string;
  speciality?: string;
  location?: string;
  date: string;
  time: string;
  reason?: string;
  status: 'BOOKED' | 'CANCELLED';
  created_at: string;
  updated_at: string;
}

export interface ChatResponseData {
  sessionId: string;
  reply: string;
  doctors?: Doctor[];
  slots?: SlotAvailability;
  appointments?: Appointment[];
}

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  doctors?: Doctor[];
  slots?: SlotAvailability;
  appointments?: Appointment[];
  isError?: boolean;
}

export interface Department {
  department_id: string;
  department_name: string;
}

export interface Schedule {
  schedule_id: string;
  doctor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_minutes: number;
}

export interface AdminStats {
  totalDoctors: number;
  activeDoctors: number;
  totalPatients: number;
  totalAppointments: number;
  bookedAppointments: number;
  cancelledAppointments: number;
  todayAppointments: number;
}

export interface AdminDashboardData {
  stats: AdminStats;
  departments: Department[];
  doctors: Doctor[];
  schedules: Schedule[];
  appointments: Appointment[];
}
