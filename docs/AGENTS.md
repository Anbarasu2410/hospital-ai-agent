# Agent Instructions

## Project Context
AI Hospital Appointment Booking Agent POC.
Stack: Next.js (App Router) + Tailwind, Node.js + Express, Groq API (tool calling),
Google Sheets as the database, accessed through an Apps Script web app URL (no service account). Monorepo with /frontend and /backend.

## Before You Start
- Read docs/PRD.md
- Read docs/ARCHITECTURE.md
- Read docs/DESIGN_SYSTEM.md
- Read docs/SECURITY.md, CODE_STYLE.md, DATABASE.md, API.md, APPS_SCRIPT.md
- Inspect existing files before creating new ones

## General Rules
- Use TypeScript in the frontend; JavaScript (ES modules) in the backend unless told otherwise
- Business logic lives in Node.js services, never in the AI prompt
- The AI only calls whitelisted tools; it never touches the spreadsheet directly
- Reuse existing components and services
- Ask before major architectural changes or adding dependencies

## Code Guidelines
- Follow docs/CODE_STYLE.md
- Keep modules small: routes -> services -> repositories -> Google Sheets
- Validate every tool argument with Zod

## Design Rules
- Follow docs/DESIGN_SYSTEM.md tokens only; no random colors or fonts

## Security Rules
- Never expose GROQ_API_KEY to the frontend
- Keep secrets in .env, never commit .env
- Treat model output as untrusted input
- Follow docs/SECURITY.md

## Commands
Frontend:  npm install | npm run dev | npm run build | npm run lint
Backend:   npm install | npm run dev | npm run seed
Sheets:    npm run seed:sheets

## Boundaries (ask approval first)
- Changing sheet tabs or columns
- Changing the Apps Script code or its request contract
- Changing the AI tool list or tool contracts
- Adding new dependencies
- Touching authentication logic
