# CODE_STYLE.md

## Stack
Frontend: TypeScript, React, Next.js, Tailwind, ESLint, Prettier
Backend: Node.js (ES modules), Express, Zod, built-in fetch (Apps Script web app)

## Principles
- Readable over clever
- Small focused functions and components
- Reuse before creating

## Naming
Components: PascalCase (DoctorCard.tsx)
Functions/variables: camelCase (getAvailableSlots)
Constants: UPPER_SNAKE_CASE (MAX_SLOTS_PER_DAY)
Booleans: isLoading, hasSlots, canCancel
Backend files: camelCase.js (appointmentService.js)

## Backend Structure
route -> controller -> service -> repository -> Google Sheets
- Routes only wire paths to controllers
- Services hold business logic
- Tools in agentTools.js call services, never the sheets client directly
- Only repositories call sheetsClient.js; wrap booking and cancel writes in the mutex

## Frontend
- Functional components with typed props
- Handle loading, error and empty states
- API calls only through /services

## Comments
Explain WHY, not WHAT.

## Before Finishing
- npm run lint
- Type check (frontend)
- Test the booking flow manually
- Remove console.logs and dead code
