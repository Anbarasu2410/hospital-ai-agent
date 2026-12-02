import 'dotenv/config';
import * as departmentRepo from '../src/database/repositories/departmentRepository.js';
import * as doctorRepo from '../src/database/repositories/doctorRepository.js';
import * as scheduleRepo from '../src/database/repositories/scheduleRepository.js';
import * as patientRepo from '../src/database/repositories/patientRepository.js';
import * as appointmentRepo from '../src/database/repositories/appointmentRepository.js';

const SEED_DEPARTMENTS = [
  { department_id: 'DEPT-01', department_name: 'Cardiology' },
  { department_id: 'DEPT-02', department_name: 'Orthopedics' },
  { department_id: 'DEPT-03', department_name: 'Dermatology' },
  { department_id: 'DEPT-04', department_name: 'Pediatrics' },
];

const SEED_DOCTORS = [
  {
    doctor_id: 'DOC-101',
    name: 'Dr. Arvind Kumar',
    speciality: 'Cardiology',
    location: 'Madurai',
    experience_years: 14,
    department_id: 'DEPT-01',
    status: 'ACTIVE',
  },
  {
    doctor_id: 'DOC-102',
    name: 'Dr. Meera Nair',
    speciality: 'Cardiology',
    location: 'Chennai',
    experience_years: 11,
    department_id: 'DEPT-01',
    status: 'ACTIVE',
  },
  {
    doctor_id: 'DOC-103',
    name: 'Dr. Rajeshwari Sundaram',
    speciality: 'Orthopedics',
    location: 'Madurai',
    experience_years: 12,
    department_id: 'DEPT-02',
    status: 'ACTIVE',
  },
  {
    doctor_id: 'DOC-104',
    name: 'Dr. Vikram Menon',
    speciality: 'Orthopedics',
    location: 'Coimbatore',
    experience_years: 9,
    department_id: 'DEPT-02',
    status: 'ACTIVE',
  },
  {
    doctor_id: 'DOC-105',
    name: 'Dr. Priya Dharshini',
    speciality: 'Dermatology',
    location: 'Madurai',
    experience_years: 8,
    department_id: 'DEPT-03',
    status: 'ACTIVE',
  },
  {
    doctor_id: 'DOC-106',
    name: 'Dr. Karthik Subramanian',
    speciality: 'Dermatology',
    location: 'Chennai',
    experience_years: 10,
    department_id: 'DEPT-03',
    status: 'ACTIVE',
  },
  {
    doctor_id: 'DOC-107',
    name: 'Dr. Ananya Krishnan',
    speciality: 'Pediatrics',
    location: 'Madurai',
    experience_years: 15,
    department_id: 'DEPT-04',
    status: 'ACTIVE',
  },
  {
    doctor_id: 'DOC-108',
    name: 'Dr. Suresh Babu',
    speciality: 'Pediatrics',
    location: 'Coimbatore',
    experience_years: 7,
    department_id: 'DEPT-04',
    status: 'ACTIVE',
  },
];

// Monday (1) through Friday (5)
const WEEKDAYS = [1, 2, 3, 4, 5];

function buildWeekdaySchedules() {
  const schedules = [];
  let counter = 1001;

  for (const doctor of SEED_DOCTORS) {
    // Alternate morning/full-day blocks across doctors for realistic slot variety
    const isMorningOnly = ['DOC-102', 'DOC-104', 'DOC-106', 'DOC-108'].includes(
      doctor.doctor_id
    );
    const startTime = isMorningOnly ? '10:00' : '09:00';
    const endTime = isMorningOnly ? '14:00' : '13:00';

    for (const day of WEEKDAYS) {
      schedules.push({
        schedule_id: `SCH-${counter++}`,
        doctor_id: doctor.doctor_id,
        day_of_week: day,
        start_time: startTime,
        end_time: endTime,
        slot_minutes: 30,
      });
    }
  }

  return schedules;
}

async function seedMissing(label, existingIds, items, idKey, createFn) {
  let created = 0;
  let skipped = 0;

  for (const item of items) {
    const id = item[idKey];
    if (existingIds.has(id)) {
      skipped += 1;
      continue;
    }
    await createFn(item);
    created += 1;
    console.log(`  + ${label}: inserted ${id}`);
  }

  return { created, skipped };
}

async function main() {
  console.log('1. Ensuring sheet tabs and headers...');
  await departmentRepo.ensureHeaders();
  console.log('  - Departments ready');
  await doctorRepo.ensureHeaders();
  console.log('  - Doctors ready');
  await scheduleRepo.ensureHeaders();
  console.log('  - Schedules ready');
  await patientRepo.ensureHeaders();
  console.log('  - Patients ready');
  await appointmentRepo.ensureHeaders();
  console.log('  - Appointments ready');

  console.log('\n2. Seeding Departments (4)...');
  const existingDepts = await departmentRepo.findAll({ bypassCache: true });
  const deptIds = new Set(existingDepts.map((d) => d.department_id));
  const deptStats = await seedMissing(
    'Department',
    deptIds,
    SEED_DEPARTMENTS,
    'department_id',
    departmentRepo.create
  );

  console.log('\n3. Seeding Doctors (8)...');
  const existingDoctors = await doctorRepo.findAll({ bypassCache: true });
  const doctorIds = new Set(existingDoctors.map((d) => d.doctor_id));
  const doctorStats = await seedMissing(
    'Doctor',
    doctorIds,
    SEED_DOCTORS,
    'doctor_id',
    doctorRepo.create
  );

  console.log('\n4. Seeding Weekday Schedules (40)...');
  const seedSchedules = buildWeekdaySchedules();
  const existingSchedules = await scheduleRepo.findAll({ bypassCache: true });
  const scheduleIds = new Set(existingSchedules.map((s) => s.schedule_id));
  const scheduleStats = await seedMissing(
    'Schedule',
    scheduleIds,
    seedSchedules,
    'schedule_id',
    scheduleRepo.create
  );

  console.log('\nSeed complete:');
  console.log(
    `  Departments: ${deptStats.created} created, ${deptStats.skipped} already existed`
  );
  console.log(
    `  Doctors:     ${doctorStats.created} created, ${doctorStats.skipped} already existed`
  );
  console.log(
    `  Schedules:   ${scheduleStats.created} created, ${scheduleStats.skipped} already existed`
  );
}

main().catch((err) => {
  console.error('\nSeed failed:', err.message);
  process.exit(1);
});
