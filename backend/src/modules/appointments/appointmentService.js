import * as appointmentRepository from '../../database/repositories/appointmentRepository.js';
import * as doctorRepository from '../../database/repositories/doctorRepository.js';
import * as patientRepository from '../../database/repositories/patientRepository.js';
import { AppError } from '../../middleware/errorHandler.js';
import * as scheduleService from '../schedules/scheduleService.js';

function generateNextAppointmentId(appointments) {
  let maxNum = 1000;
  for (const apt of appointments) {
    const match = /^APT-(\d+)$/.exec(apt.appointment_id);
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `APT-${maxNum + 1}`;
}

function enrichAppointment(appointment, doctorMap, patientMap) {
  const doctor = doctorMap.get(appointment.doctor_id);
  const patient = patientMap.get(appointment.patient_id);

  return {
    ...appointment,
    doctor_name: doctor?.name || '',
    speciality: doctor?.speciality || '',
    location: doctor?.location || '',
    patient_name: patient?.name || '',
    patient_phone: patient?.phone || '',
  };
}

export async function bookAppointment({
  patientId,
  doctorId,
  date,
  time,
  reason = '',
}) {
  if (date < scheduleService.todayLocalDate()) {
    throw new AppError(
      400,
      'INVALID_DATE',
      'Cannot book an appointment for a past date'
    );
  }

  const [patient, doctor] = await Promise.all([
    patientRepository.findById(patientId),
    doctorRepository.findById(doctorId),
  ]);

  if (!patient) {
    throw new AppError(404, 'PATIENT_NOT_FOUND', `Patient ${patientId} not found`);
  }
  if (!doctor) {
    throw new AppError(404, 'DOCTOR_NOT_FOUND', `Doctor ${doctorId} not found`);
  }
  if (doctor.status !== 'ACTIVE') {
    throw new AppError(
      400,
      'DOCTOR_INACTIVE',
      `${doctor.name} is currently not accepting appointments`
    );
  }

  return appointmentRepository.withWriteLock(async () => {
    // Re-check live availability right before writing to Google Sheets
    const slots = await scheduleService.getAvailableSlots(doctorId, date);

    if (!slots.all_slots.includes(time)) {
      throw new AppError(
        400,
        'SLOT_UNAVAILABLE',
        `${doctor.name} does not have a scheduled slot at ${time} on ${date}`
      );
    }

    if (!slots.available_slots.includes(time)) {
      throw new AppError(
        409,
        'SLOT_TAKEN',
        `The ${time} slot on ${date} with ${doctor.name} is already booked`
      );
    }

    const existingAppointments = await appointmentRepository.findAll();
    const appointmentId = generateNextAppointmentId(existingAppointments);
    const now = new Date().toISOString();

    const created = await appointmentRepository.createUnique({
      appointment_id: appointmentId,
      patient_id: patientId,
      doctor_id: doctorId,
      date,
      time,
      reason,
      created_at: now,
      updated_at: now,
    });

    return {
      ...created,
      doctor_name: doctor.name,
      speciality: doctor.speciality,
      location: doctor.location,
      patient_name: patient.name,
      patient_phone: patient.phone,
    };
  });
}

export async function getAppointmentById(appointmentId) {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) {
    throw new AppError(
      404,
      'APPOINTMENT_NOT_FOUND',
      `Appointment ${appointmentId} not found`
    );
  }

  const [doctor, patient] = await Promise.all([
    doctorRepository.findById(appointment.doctor_id),
    patientRepository.findById(appointment.patient_id),
  ]);

  return {
    ...appointment,
    doctor_name: doctor?.name || '',
    speciality: doctor?.speciality || '',
    location: doctor?.location || '',
    patient_name: patient?.name || '',
    patient_phone: patient?.phone || '',
  };
}

export async function getAppointmentsByPatientId(patientId) {
  const patient = await patientRepository.findById(patientId);
  if (!patient) {
    throw new AppError(404, 'PATIENT_NOT_FOUND', `Patient ${patientId} not found`);
  }

  const [appointments, doctors] = await Promise.all([
    appointmentRepository.findByPatientId(patientId),
    doctorRepository.findAll(),
  ]);

  const doctorMap = new Map(doctors.map((d) => [d.doctor_id, d]));
  const patientMap = new Map([[patient.patient_id, patient]]);

  return appointments
    .map((apt) => enrichAppointment(apt, doctorMap, patientMap))
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
}

export async function getAppointmentsByPhone(phone) {
  const patient = await patientRepository.findByPhone(phone);
  if (!patient) {
    throw new AppError(
      404,
      'PATIENT_NOT_FOUND',
      'No patient found with that phone number'
    );
  }

  const appointments = await getAppointmentsByPatientId(patient.patient_id);
  return { patient, appointments };
}

export async function cancelAppointment(appointmentId) {
  return appointmentRepository.withWriteLock(async () => {
    const existing = await appointmentRepository.findById(appointmentId);
    if (!existing) {
      throw new AppError(
        404,
        'APPOINTMENT_NOT_FOUND',
        `Appointment ${appointmentId} not found`
      );
    }

    if (existing.status === 'CANCELLED') {
      throw new AppError(
        400,
        'ALREADY_CANCELLED',
        `Appointment ${appointmentId} is already cancelled`
      );
    }

    const updated = await appointmentRepository.updateStatus(
      appointmentId,
      'CANCELLED',
      new Date().toISOString()
    );

    const [doctor, patient] = await Promise.all([
      doctorRepository.findById(updated.doctor_id),
      patientRepository.findById(updated.patient_id),
    ]);

    return {
      ...updated,
      doctor_name: doctor?.name || '',
      speciality: doctor?.speciality || '',
      location: doctor?.location || '',
      patient_name: patient?.name || '',
      patient_phone: patient?.phone || '',
    };
  });
}
