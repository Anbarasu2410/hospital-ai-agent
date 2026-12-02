# DATABASE.md

## Stack
Database: Google Sheets (POC only)
Access: Apps Script web app URL deployed from the sheet, called with fetch from the backend
No service account, no Google Cloud project, no ORM, no migrations. The backend owns all reads and writes.
See APPS_SCRIPT.md for the script and request contract.

## Environment
GOOGLE_SCRIPT_URL and GOOGLE_SCRIPT_SECRET come from .env only.
The script URL is public, so the secret token protects it. Do not share the spreadsheet by link.

## Spreadsheet
Name: Hospital_AI_Database
Row 1 of every tab is the header row. Do not rename tabs or columns without approval.

## Tabs and Columns

### Departments
department_id, department_name

### Doctors
doctor_id, name, speciality, location, experience_years, department_id, status (ACTIVE | INACTIVE)

### Schedules
schedule_id, doctor_id, day_of_week (0-6), start_time (HH:mm), end_time (HH:mm), slot_minutes

### Patients
patient_id, name, phone, age, created_at

### Appointments
appointment_id (APT-1001), patient_id, doctor_id, date (YYYY-MM-DD), time (HH:mm),
reason, status (BOOKED | CANCELLED), created_at, updated_at

There is NO Slots tab. Available slots are calculated:
Schedules for that doctor and weekday -> generate times -> remove times that have
a BOOKED row in Appointments for the same doctor and date.

## Relationships
Department 1-N Doctor | Doctor 1-N Schedule | Doctor 1-N Appointment | Patient 1-N Appointment
(Relationships are by ID columns; Sheets does not enforce them, the backend must.)

## Rules
- All access goes through backend/src/database/sheetsClient.js and repository files
- Store dates as YYYY-MM-DD and times as HH:mm (24h); all columns are plain text and all values come back as strings
- Generate IDs in the backend (APT-1001 = last appointment number + 1)
- Cancelling sets status = CANCELLED and updated_at; never delete rows
- Cache Doctors, Departments and Schedules in memory for ~60 seconds to stay inside API quotas
- Never cache Appointments when checking availability

## Double Booking Protection
Google Sheets has no transactions or unique constraints. For this POC:
1. Book with the script's appendUnique action, matching { doctor_id, date, time, status: BOOKED }; CONFLICT -> return 409
2. Also run booking and cancellation inside an in-process async mutex and re-check availability first
3. The script serializes every request with LockService
4. Run only ONE backend instance
This is enough for a demo. Production must use PostgreSQL or another real database.

## Seed Data
npm run seed:sheets creates the tabs and headers if missing, then inserts demo data:
4 departments, 8 doctors (including Madurai), weekday schedules.
Demo data only, no real people.

## Safety
- Never put real patient data in this sheet (Google Sheets is not a compliant clinical database)
- Never share the sheet publicly or commit the script secret
- Do not clear or overwrite tabs without approval
