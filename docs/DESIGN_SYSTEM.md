# Design System

## Direction
Clean, calm, trustworthy healthcare UI. Lots of white space, soft blue/teal accents,
rounded cards. Chat-first layout.

## Colors
--background: #F8FAFC
--surface: #FFFFFF
--text: #0F172A
--muted: #64748B
--primary: #0EA5E9
--primary-dark: #0369A1
--secondary: #14B8A6
--success: #22C55E
--warning: #F59E0B
--error: #EF4444
--border: #E2E8F0

## Typography
Font: Inter
H1: 36px / 44px / Bold
H2: 28px / 36px / Semibold
H3: 20px / 28px / Semibold
Body: 16px / 24px / Regular
Small: 14px / 20px / Regular

## Spacing
8px system: 8, 16, 24, 32, 48, 64

## Radius & Shadows
Cards: 16px radius, shadow-sm
Buttons/inputs: 12px radius
Chat bubbles: 18px radius

## Components
- Buttons: Primary, Secondary, Ghost, Danger
- ChatWindow, ChatMessage (user right / AI left), TypingIndicator
- DoctorCard, SlotSelector (time chips), AppointmentCard
- Admin: Sidebar, StatCard, DataTable, Modal, Form inputs
- Inputs include label, error, focus and disabled states

## States
Hover, focus ring (primary), active, disabled, loading (skeleton/spinner),
empty state, error state for every list and form.

## Responsive
Mobile: < 640px (chat full screen, admin sidebar collapses)
Tablet: 640-1024px
Desktop: > 1024px

## Accessibility
- Contrast AA minimum
- Visible focus states
- Semantic HTML, labelled inputs
- Full keyboard support in chat and forms
