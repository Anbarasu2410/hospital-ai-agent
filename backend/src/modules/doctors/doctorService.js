import * as departmentRepository from '../../database/repositories/departmentRepository.js';
import * as doctorRepository from '../../database/repositories/doctorRepository.js';
import * as scheduleRepository from '../../database/repositories/scheduleRepository.js';
import { AppError } from '../../middleware/errorHandler.js';

const SPECIALITY_ALIASES = {
  cardiologist: 'cardiology',
  cardiac: 'cardiology',
  heart: 'cardiology',
  orthopedist: 'orthopedics',
  orthopaedic: 'orthopedics',
  orthopaedics: 'orthopedics',
  ortho: 'orthopedics',
  dermatologist: 'dermatology',
  skin: 'dermatology',
  pediatrician: 'pediatrics',
  paediatrician: 'pediatrics',
  paediatrics: 'pediatrics',
  child: 'pediatrics',
};

function matchesSpeciality(doctorSpeciality, querySpeciality) {
  if (!querySpeciality) return true;
  const target = doctorSpeciality.toLowerCase();
  const query = querySpeciality.trim().toLowerCase();
  if (!query) return true;

  const mapped = SPECIALITY_ALIASES[query] || query;
  return target.includes(mapped) || mapped.includes(target);
}

function matchesLocation(doctorLocation, queryLocation) {
  if (!queryLocation) return true;
  const query = queryLocation.trim().toLowerCase();
  if (!query) return true;
  return doctorLocation.toLowerCase().includes(query);
}

export async function listDoctors({ speciality, location, includeInactive = false } = {}) {
  const [doctors, departments] = await Promise.all([
    doctorRepository.findAll(),
    departmentRepository.findAll(),
  ]);

  const deptMap = new Map(
    departments.map((d) => [d.department_id, d.department_name])
  );

  return doctors
    .filter((doc) => (includeInactive ? true : doc.status === 'ACTIVE'))
    .filter((doc) => matchesSpeciality(doc.speciality, speciality))
    .filter((doc) => matchesLocation(doc.location, location))
    .map((doc) => ({
      ...doc,
      department_name: deptMap.get(doc.department_id) || '',
    }));
}

export async function getDoctorById(doctorId) {
  const [doctor, departments, schedules] = await Promise.all([
    doctorRepository.findById(doctorId),
    departmentRepository.findAll(),
    scheduleRepository.findByDoctorId(doctorId),
  ]);

  if (!doctor) {
    throw new AppError(404, 'DOCTOR_NOT_FOUND', `Doctor ${doctorId} not found`);
  }

  const dept = departments.find((d) => d.department_id === doctor.department_id);

  return {
    ...doctor,
    department_name: dept?.department_name || '',
    schedules: schedules.sort((a, b) => a.day_of_week - b.day_of_week),
  };
}
