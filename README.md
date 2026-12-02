# AI Hospital Appointment Booking Agent (POC)

A conversational hospital appointment booking system built with **Next.js (App Router)**, **Node.js + Express**, **Groq tool calling**, and **Google Sheets** (via a Google Apps Script web app gateway).

Patients chat naturally with an AI assistant to find doctors, check real-time availability, register, confirm, book, view, and cancel appointments—persisted live in Google Sheets and visible in the Hospital Admin Dashboard.

---

## Architecture

- **Frontend (`frontend/`)**: Next.js 16 (App Router), TypeScript, Tailwind CSS
  - `/` & `/chat` — AI Appointment Chat with `DoctorCard`, clickable `SlotSelector` chips, `AppointmentCard`, quick actions, and typing indicator
  - `/doctors` — Browse & filter doctors by speciality/location, inspect live slots, quick book
  - `/my-appointments` — Phone-verified or Appointment ID lookup + confirmed cancellation
  - `/admin` — JWT-protected Admin Console (stats, Doctors CRUD, Weekday Schedule setup, Appointments status table)
- **Backend (`backend/`)**: Node.js (ES modules), Express 5, Zod, Groq SDK, `helmet`, `cors`, `express-rate-limit`, `jsonwebtoken`
  - AI Agent (`src/agents/`): 7 Zod-validated backend tools, max 6 iterations, per-`sessionId` in-memory history, server-side confirmation guard
  - Database (`src/database/`): `sheetsClient.js` -> Apps Script Web App URL, 60s in-memory cache for `Departments`/`Doctors`/`Schedules`, uncached live reads for `Appointments`, in-process FIFO `AsyncMutex`, plus `appendUnique` atomic conflict check

---

## Setup Instructions

### 1. Google Sheet & Apps Script Setup

1. Create a Google Sheet named **`Hospital_AI_Database`**.
2. Open **Extensions → Apps Script** and paste the contents of `backend/apps-script/Code.gs`.
3. Set `SECRET` at line 1 of `Code.gs` to your own strong random string.
4. Click **Deploy → New deployment → Web app**:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
5. Authorize the script when prompted and copy the `/exec` Web app URL.
6. *(Reminder: after any future edit to `Code.gs`, go to **Deploy → Manage deployments → Edit → New version** so the URL stays the same.)*

### 2. Backend Setup

```powershell
cd hospital-ai-agent/backend
npm install
```

Configure `backend/.env` (use `backend/.env.example` as reference):

```env
PORT=5000
GROQ_API_KEY=your_groq_api_key
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:3000
ADMIN_EMAIL=admin@hospital.com
ADMIN_PASSWORD=your_admin_password
GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/XXXX/exec
GOOGLE_SCRIPT_SECRET=same_secret_as_Code_gs
```

Seed the Google Sheet with the 5 tabs (`Departments`, `Doctors`, `Schedules`, `Patients`, `Appointments`), 4 departments, 8 doctors (including Madurai), and 40 weekday schedules:

```powershell
npm run seed:sheets
```

Start the backend API (`http://localhost:5000`):

```powershell
npm run dev
```

### 3. Frontend Setup

```powershell
cd hospital-ai-agent/frontend
npm install
npm run dev
```

Open **`http://localhost:3000`** in your browser.

---

## 5-Minute Manager Demo Script

1. **Open AI Chat (`http://localhost:3000`)**
   - Click the **"Book an appointment"** quick action (or type: *"Find a cardiologist in Madurai"*).
   - Point out the live `DoctorCard` for **Dr. Arvind Kumar** (`DOC-101`, Cardiology, Madurai, 14 yrs exp).
2. **Check Live Slots**
   - Click **"Check available slots"** on the doctor card (or ask: *"Check slots for Dr. Arvind Kumar tomorrow"*).
   - Show the clickable `SlotSelector` time chips pulled live from `Schedules` minus `BOOKED` rows in `Appointments`.
3. **Register & Confirm Booking**
   - Click a time chip (e.g., `10:00`).
   - When asked, provide patient name & phone (e.g., *"Anitha Raman, 9876543211"*).
   - Point out the **Booking Summary** safety gate—the AI does **not** book until you reply **`yes`**.
   - Reply **`yes`** → receive the `AppointmentCard` with generated ID (e.g., `APT-1003`, status `BOOKED`).
4. **Verify in Google Sheet & Admin Dashboard**
   - Open your **`Hospital_AI_Database`** Google Sheet → **`Appointments`** tab and show the newly appended `APT-XXXX` row (and **`Patients`** tab row).
   - Navigate to **`http://localhost:3000/admin`**, sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`, and show the updated dashboard metrics and row in the **Appointments** table.
5. **View & Cancel**
   - Return to Chat (or **`/my-appointments`**), ask *"Show my appointments for 9876543211"*, then click **"Cancel appointment"** and confirm with **`yes`**.
   - Refresh the Google Sheet **`Appointments`** tab to show the row status updated to **`CANCELLED`** (row preserved, never deleted) and the slot reopened.

---

## Verification & Test Cases

Run the automated backend test cases (`unavailable slot`, `duplicate booking attempt`, `cancellation`, and security headers):

```powershell
cd hospital-ai-agent/backend
npm test
```

Run frontend lint and production build checks:

```powershell
cd hospital-ai-agent/frontend
npm run lint
npm run build
```
