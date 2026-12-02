# Architecture

## System Overview
Patient / Admin
  ↓
Next.js Frontend (chat, doctors, admin)
  ↓
Express API (REST + /api/agent/chat)
  ↓
Agent Service (Groq tool calling) → Tool Executor
  ↓
Services (doctors, slots, patients, appointments)
  ↓
Repository layer (sheetsClient.js -> fetch POST)
  ↓
Apps Script web app (secret token + script lock)
  ↓
Google Spreadsheet: Hospital_AI_Database

External Services:
- Groq API → natural language + tool calling
- Google Apps Script web app → gateway to the Google Sheet (no service account)

## Tech Stack
Frontend: Next.js, React, Tailwind CSS
Backend: Node.js, Express
AI: Groq (groq-sdk)
Database: Google Sheets via Apps Script web app URL (see APPS_SCRIPT.md)
Validation: Zod
Auth: Simple demo admin login (JWT)

## Project Structure
hospital-ai-agent/
├── frontend/
│   ├── app/            # routes: chat, doctors, my-appointments, admin
│   ├── components/     # ChatWindow, DoctorCard, SlotSelector...
│   └── services/       # API client
├── backend/
│   ├── src/
│   │   ├── agents/     # hospitalAgent.js, agentTools.js, hospital-prompts.js
│   │   ├── database/   # sheetsClient.js, cache.js, mutex.js, repositories/
│   │   ├── modules/    # doctors, patients, schedules, appointments
│   │   ├── routes/
│   │   ├── middleware/ # auth, validation, errorHandler
│   │   └── server.js
│   ├── scripts/        # seedSheets.js
│   └── apps-script/    # Code.gs (copy of the script pasted into the sheet)
└── docs/

## Data Flow (chat booking)
1. User sends message to POST /api/agent/chat
2. Backend sends message + history + tool definitions to Groq
3. Groq returns a tool call (e.g. search_doctors)
4. Backend validates args (Zod) and runs the service
5. Service reads/writes the sheet through the repository layer -> Apps Script URL
6. Result returned to Groq, which writes the reply
7. Loop until final text reply, then respond to the UI

## Database & Storage
Google Spreadsheet "Hospital_AI_Database" (see DATABASE.md).
Bookings use the script's appendUnique action (atomic conflict check); the backend also serializes booking/cancel with a mutex and re-checks availability first.

## Deployment
Localhost for the POC. Run a single backend instance.

## Scalability Notes
- Apps Script calls take about 1-2 seconds and have daily quotas: fine for a demo, not for production
- Migrate the repository layer to PostgreSQL later; services and tools stay unchanged
- Add Redis for chat session state
