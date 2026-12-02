# SECURITY.md

## Purpose
Security rules for all developers and AI coding agents.

## Authentication & Authorization
- Admin routes require a valid JWT, verified server-side
- Patients access private appointments only after phone verification
- Never trust IDs or roles sent only from the client

## Secrets
- GROQ_API_KEY, JWT_SECRET, GOOGLE_SCRIPT_URL, GOOGLE_SCRIPT_SECRET live in .env only
- Never commit .env; keep .env.example with names only
- The Apps Script web app URL is public, so every call must carry GOOGLE_SCRIPT_SECRET
- Only the Express backend may call the script; never expose the URL or secret to the frontend
- Keep the spreadsheet itself private (do not share it by link)

## Input Validation
- Validate all request bodies and AI tool arguments with Zod
- Reject unexpected fields and wrong types

## AI Safety
- AI can call whitelisted tools only
- AI never accesses Google Sheets directly; only backend tools do
- Never book or cancel without explicit user confirmation
- Treat model output as untrusted input
- AI must not give medical diagnosis or advice
- Do not send secrets or other patients' data into prompts

## API Security
- Rate limit /api/agent/chat and admin login
- CORS restricted to the frontend origin
- No stack traces in responses

## Data Protection
- Collect only name, phone, age (optional), non-sensitive reason
- Do not log phone numbers or full chat content in production
- This POC uses demo data only. Google Sheets is not suitable for real patient data; production needs a compliant database and review

## Never Do
- Hardcode credentials or paste the script URL or secret into code
- Disable auth to make a feature work
- Expose the Groq key in frontend code
