import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import * as appointmentRepository from '../../database/repositories/appointmentRepository.js';
import * as departmentRepository from '../../database/repositories/departmentRepository.js';
import * as doctorRepository from '../../database/repositories/doctorRepository.js';
import * as patientRepository from '../../database/repositories/patientRepository.js';
import * as scheduleRepository from '../../database/repositories/scheduleRepository.js';
import { getJwtSecret } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import { todayLocalDate } from '../schedules/scheduleService.js';

function constantTimeEquals(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function generateNextId(prefix, items, field, start = 1001) {
  let maxNum = start - 1;
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  for (const item of items) {
    const match = pattern.exec(item[field] || '');
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

export async function login({ email, password }) {
  const expectedEmail = process.env.ADMIN_EMAIL?.trim();
  const expectedPassword = process.env.ADMIN_PASSWORD?.trim();

  if (!expectedEmail || !expectedPassword) {
    throw new AppError(
      500,
      'AUTH_CONFIG_ERROR',
      'ADMIN_EMAIL or ADMIN_PASSWORD is not configured in backend/.env'
    );
  }

  const emailMatches =
    email.trim().toLowerCase() === expectedEmail.toLowerCase();
  const passwordMatches = constantTimeEquals(password, expectedPassword);

  if (!emailMatches || !passwordMatches) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid admin email or password'
    );
  }

  const token = jwt.sign(
    { role: 'admin', email: expectedEmail },
    getJwtSecret(),
    { expiresIn: '8h' }
  );

  return {
    token,
    admin: {
      email: expectedEmail,
      role: 'admin',
    },
  };
}

function enrichAppointmentsList(appointments, doctors, patients) {
  const doctorMap = new Map(doctors.map((d) => [d.doctor_id, d]));
  const patientMap = new Map(patients.map((p) => [p.patient_id, p]));

  return appointments
    .map((apt) => {
      const doc = doctorMap.get(apt.doctor_id);
      const pat = patientMap.get(apt.patient_id);
      return {
        ...apt,
        doctor_name: doc?.name || '',
        speciality: doc?.speciality || '',
        location: doc?.location || '',
        patient_name: pat?.name || '',
        patient_phone: pat?.phone || '',
      };
    })
    .sort((a, b) =>
      `${b.date} ${b.time} ${b.created_at}`.localeCompare(
        `${a.date} ${a.time} ${a.created_at}`
      )
    );
}

export async function getDashboard() {
  const [departments, doctors, schedules, patients, appointments] =
    await Promise.all([
      departmentRepository.findAll(),
      doctorRepository.findAll(),
      scheduleRepository.findAll(),
      patientRepository.findAll(),
      appointmentRepository.findAll(),
    ]);

  const deptMap = new Map(
    departments.map((d) => [d.department_id, d.department_name])
  );
  const enrichedDoctors = doctors.map((doc) => ({
    ...doc,
    department_name: deptMap.get(doc.department_id) || '',
  }));

  const today = todayLocalDate();
  const booked = appointments.filter((a) => a.status === 'BOOKED');
  const cancelled = appointments.filter((a) => a.status === 'CANCELLED');
  const todayBooked = booked.filter((a) => a.date === today);

  const enrichedAppointments = enrichAppointmentsList(
    appointments,
    doctors,
    patients
  );

  return {
    stats: {
      totalDoctors: doctors.length,
      activeDoctors: doctors.filter((d) => d.status === 'ACTIVE').length,
      totalPatients: patients.length,
      totalAppointments: appointments.length,
      bookedAppointments: booked.length,
      cancelledAppointments: cancelled.length,
      todayAppointments: todayBooked.length,
    },
    departments,
    doctors: enrichedDoctors,
    schedules,
    appointments: enrichedAppointments,
  };
}

export async function createDoctor(input) {
  const dept = await departmentRepository.findById(input.department_id);
  if (!dept) {
    throw new AppError(
      400,
      'INVALID_DEPARTMENT',
      `Department ${input.department_id} does not exist`
    );
  }

  return appointmentRepository.withWriteLock(async () => {
    const existing = await doctorRepository.findAll({ bypassCache: true });
    const doctorId = generateNextId('DOC', existing, 'doctor_id', 101);

    const created = await doctorRepository.create({
      doctor_id: doctorId,
      name: input.name,
      speciality: input.speciality,
      location: input.location,
      experience_years: input.experience_years,
      department_id: input.department_id,
      status: input.status || 'ACTIVE',
    });

    return {
      ...created,
      department_name: dept.department_name,
    };
  });
}

export async function updateDoctor(doctorId, patch) {
  const existing = await doctorRepository.findById(doctorId);
  if (!existing) {
    throw new AppError(404, 'DOCTOR_NOT_FOUND', `Doctor ${doctorId} not found`);
  }

  if (patch.department_id) {
    const dept = await departmentRepository.findById(patch.department_id);
    if (!dept) {
      throw new AppError(
        400,
        'INVALID_DEPARTMENT',
        `Department ${patch.department_id} does not exist`
      );
    }
  }

  const updated = await doctorRepository.update(doctorId, patch);
  const dept = await departmentRepository.findById(updated.department_id);
  return {
    ...updated,
    department_name: dept?.department_name || '',
  };
}

export async function deactivateDoctor(doctorId) {
  const existing = await doctorRepository.findById(doctorId);
  if (!existing) {
    throw new AppError(404, 'DOCTOR_NOT_FOUND', `Doctor ${doctorId} not found`);
  }

  // Never delete rows from Google Sheets; mark INACTIVE instead
  const updated = await doctorRepository.update(doctorId, { status: 'INACTIVE' });
  const dept = await departmentRepository.findById(updated.department_id);
  return {
    ...updated,
    department_name: dept?.department_name || '',
  };
}

export async function upsertSchedule(input) {
  const doctor = await doctorRepository.findById(input.doctor_id);
  if (!doctor) {
    throw new AppError(
      404,
      'DOCTOR_NOT_FOUND',
      `Doctor ${input.doctor_id} not found`
    );
  }

  if (input.start_time >= input.end_time) {
    throw new AppError(
      400,
      'INVALID_INPUT',
      'end_time must be after start_time'
    );
  }

  return appointmentRepository.withWriteLock(async () => {
    const allSchedules = await scheduleRepository.findAll({ bypassCache: true });
    const existing = allSchedules.find(
      (s) =>
        s.doctor_id === input.doctor_id &&
        s.day_of_week === Number(input.day_of_week)
    );

    if (existing) {
      const updated = await scheduleRepository.update(existing.schedule_id, {
        start_time: input.start_time,
        end_time: input.end_time,
        slot_minutes: input.slot_minutes,
      });
      return { schedule: updated, updated: true };
    }

    const scheduleId = generateNextId('SCH', allSchedules, 'schedule_id', 1001);
    const created = await scheduleRepository.create({
      schedule_id: scheduleId,
      doctor_id: input.doctor_id,
      day_of_week: input.day_of_week,
      start_time: input.start_time,
      end_time: input.end_time,
      slot_minutes: input.slot_minutes,
    });
    return { schedule: created, updated: false };
  });
}

export async function listAppointments({ status, doctorId, date } = {}) {
  const [appointments, doctors, patients] = await Promise.all([
    appointmentRepository.findAll(),
    doctorRepository.findAll(),
    patientRepository.findAll(),
  ]);

  let filtered = appointments;
  if (status) {
    const targetStatus = status.toUpperCase();
    filtered = filtered.filter((a) => a.status === targetStatus);
  }
  if (doctorId) {
    filtered = filtered.filter((a) => a.doctor_id === doctorId);
  }
  if (date) {
    filtered = filtered.filter((a) => a.date === date);
  }

  return enrichAppointmentsList(filtered, doctors, patients);
}

export async function updateAppointmentStatus(appointmentId, status) {
  const nextStatus = status.toUpperCase();

  return appointmentRepository.withWriteLock(async () => {
    const existing = await appointmentRepository.findById(appointmentId);
    if (!existing) {
      throw new AppError(
        404,
        'APPOINTMENT_NOT_FOUND',
        `Appointment ${appointmentId} not found`
      );
    }

    if (nextStatus === 'BOOKED' && existing.status !== 'BOOKED') {
      const bookedSameSlot =
        await appointmentRepository.findBookedByDoctorAndDate(
          existing.doctor_id,
          existing.date
        );
      const conflict = bookedSameSlot.some(
        (a) => a.time === existing.time && a.appointment_id !== appointmentId
      );
      if (conflict) {
        throw new AppError(
          409,
          'SLOT_TAKEN',
          `Cannot re-book ${appointmentId}: ${existing.time} on ${existing.date} is already taken.`
        );
      }
    }

    const updated = await appointmentRepository.updateStatus(
      appointmentId,
      nextStatus,
      new Date().toISOString()
    );

    const [doctors, patients] = await Promise.all([
      doctorRepository.findAll(),
      patientRepository.findAll(),
    ]);

    return enrichAppointmentsList([updated], doctors, patients)[0];
  });
}
