import 'dotenv/config';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

function getNextWeekdayDate() {
  const dt = new Date();
  dt.setDate(dt.getDate() + 2);
  while (dt.getDay() === 0 || dt.getDay() === 6) {
    dt.setDate(dt.getDate() + 1);
  }
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getNextSundayDate() {
  const dt = new Date();
  dt.setDate(dt.getDate() + 1);
  while (dt.getDay() !== 0) {
    dt.setDate(dt.getDate() + 1);
  }
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const app = createApp();
const server = await new Promise((resolve) => {
  const s = app.listen(0, '127.0.0.1', () => resolve(s));
});
const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

async function request(method, pathname, body, headers = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, headers: res.headers, json };
}

let createdAptId = null;

try {
  console.log('Running Hospital AI Appointment Booking POC test cases...\n');

  // Security headers + CORS check
  const health = await request('GET', '/health', null, {
    Origin: 'http://localhost:3000',
  });
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(
    health.headers.get('access-control-allow-origin'),
    'http://localhost:3000'
  );
  console.log('PASS [Security]: Helmet headers + CORS origin verified');

  // Register/reuse test patient
  const patRes = await request('POST', '/patients', {
    name: 'Test Suite Patient',
    phone: '9876543211',
    age: 30,
  });
  assert.ok([200, 201].includes(patRes.status));
  const patientId = patRes.json.data.patient.patient_id;

  const weekdayDate = getNextWeekdayDate();
  const sundayDate = getNextSundayDate();

  // Test Case 1: Unavailable slot (non-working Sunday + off-hours time)
  const sundaySlots = await request(
    'GET',
    `/doctors/DOC-101/slots?date=${sundayDate}`
  );
  assert.equal(sundaySlots.status, 200);
  assert.equal(sundaySlots.json.data.available_slots.length, 0);

  const unavailableBook = await request('POST', '/appointments', {
    patientId,
    doctorId: 'DOC-101',
    date: weekdayDate,
    time: '19:30',
    reason: 'Unavailable slot test',
  });
  assert.equal(unavailableBook.status, 400);
  assert.equal(unavailableBook.json.error.code, 'SLOT_UNAVAILABLE');
  console.log(
    `PASS [Test Case 1 - Unavailable Slot]: Sunday (${sundayDate}) has 0 slots; 19:30 rejected with 400 SLOT_UNAVAILABLE`
  );

  // Test Case 2: Book valid slot -> then Duplicate booking attempt -> 409 SLOT_TAKEN
  const slotsBefore = await request(
    'GET',
    `/doctors/DOC-101/slots?date=${weekdayDate}`
  );
  assert.equal(slotsBefore.status, 200);
  const targetSlot = slotsBefore.json.data.available_slots[0];
  assert.ok(targetSlot, `Expected at least 1 open slot on ${weekdayDate}`);

  const bookRes = await request('POST', '/appointments', {
    patientId,
    doctorId: 'DOC-101',
    date: weekdayDate,
    time: targetSlot,
    reason: 'Automated test booking',
  });
  assert.equal(bookRes.status, 201);
  createdAptId = bookRes.json.data.appointment.appointment_id;
  assert.equal(bookRes.json.data.appointment.status, 'BOOKED');

  const duplicateRes = await request('POST', '/appointments', {
    patientId,
    doctorId: 'DOC-101',
    date: weekdayDate,
    time: targetSlot,
    reason: 'Duplicate attempt',
  });
  assert.equal(duplicateRes.status, 409);
  assert.equal(duplicateRes.json.error.code, 'SLOT_TAKEN');
  console.log(
    `PASS [Test Case 2 - Duplicate Booking]: Booked ${createdAptId} (${weekdayDate} ${targetSlot}); duplicate rejected with 409 SLOT_TAKEN`
  );

  // Test Case 3: Cancellation -> status CANCELLED, row preserved, slot reopened
  const cancelRes = await request(
    'PATCH',
    `/appointments/${createdAptId}/cancel`
  );
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.json.data.appointment.status, 'CANCELLED');

  const slotsAfterCancel = await request(
    'GET',
    `/doctors/DOC-101/slots?date=${weekdayDate}`
  );
  assert.equal(slotsAfterCancel.status, 200);
  assert.ok(slotsAfterCancel.json.data.available_slots.includes(targetSlot));
  console.log(
    `PASS [Test Case 3 - Cancellation]: ${createdAptId} updated to CANCELLED; slot ${targetSlot} reopened`
  );

  console.log('\nALL TEST CASES PASSED.');
} finally {
  server.close();
}
