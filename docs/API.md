# API.md

## Base
Development: http://localhost:5000/api
Format: JSON

## Auth
Admin endpoints: Authorization: Bearer <token>
Patient endpoints: verified by phone number in chat/session

## Response Shape
Success: { "success": true, "data": {...} }
Error:   { "success": false, "error": { "code": "INVALID_INPUT", "message": "..." } }

## Public Endpoints
POST   /api/agent/chat                    AI chat { sessionId, message }
GET    /api/doctors?speciality=&location=
GET    /api/doctors/:id
GET    /api/doctors/:id/slots?date=YYYY-MM-DD
POST   /api/patients
POST   /api/appointments
GET    /api/appointments/:id
GET    /api/patients/:id/appointments
PATCH  /api/appointments/:id/cancel

## Admin Endpoints
POST   /api/admin/login
GET    /api/admin/dashboard
POST   /api/admin/doctors
PUT    /api/admin/doctors/:id
DELETE /api/admin/doctors/:id
POST   /api/admin/schedules
GET    /api/admin/appointments
PATCH  /api/admin/appointments/:id

## AI Tools (called only by the agent)
search_doctors({ speciality, location })
get_doctor_details({ doctorId })
get_available_slots({ doctorId, date })
register_patient({ name, phone, age? })
book_appointment({ patientId, doctorId, date, time })   // needs confirmation
get_my_appointments({ phone })
cancel_appointment({ appointmentId })                   // needs confirmation

## Status Codes
200, 201, 400, 401, 403, 404, 409 (slot taken), 429, 500

## Rate Limits
/api/agent/chat and /api/admin/login

## Third-Party
Groq: natural language + tool calling. Env: GROQ_API_KEY (server only).
Google Apps Script web app (Google Sheet as database): see APPS_SCRIPT.md. Env: GOOGLE_SCRIPT_URL, GOOGLE_SCRIPT_SECRET (server only).
