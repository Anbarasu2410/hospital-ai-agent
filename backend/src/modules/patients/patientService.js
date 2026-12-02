import * as patientRepository from '../../database/repositories/patientRepository.js';
import { AppError } from '../../middleware/errorHandler.js';

function generateNextPatientId(patients) {
  let maxNum = 1000;
  for (const p of patients) {
    const match = /^PAT-(\d+)$/.exec(p.patient_id);
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `PAT-${maxNum + 1}`;
}

export async function registerPatient({ name, phone, age }) {
  return patientRepository.withWriteLock(async () => {
    const existing = await patientRepository.findByPhone(phone);
    if (existing) {
      return { patient: existing, created: false };
    }

    const allPatients = await patientRepository.findAll();
    const patientId = generateNextPatientId(allPatients);

    const patient = await patientRepository.createUnlocked({
      patient_id: patientId,
      name,
      phone,
      age: age ?? '',
      created_at: new Date().toISOString(),
    });

    return { patient, created: true };
  });
}

export async function getPatientById(patientId) {
  const patient = await patientRepository.findById(patientId);
  if (!patient) {
    throw new AppError(404, 'PATIENT_NOT_FOUND', `Patient ${patientId} not found`);
  }
  return patient;
}

export async function getPatientByPhone(phone) {
  const patient = await patientRepository.findByPhone(phone);
  if (!patient) {
    throw new AppError(
      404,
      'PATIENT_NOT_FOUND',
      'No patient found with that phone number'
    );
  }
  return patient;
}
