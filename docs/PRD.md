# Product Requirements Document

## Product Overview
Product: AI Hospital Appointment Booking Agent (POC)
One-line: A patient books, views and cancels hospital appointments by chatting with an AI agent.
Vision: Replace manual calls to reception with a conversational booking flow backed by real data.

## Problem
Patients must call reception or navigate multiple pages to book appointments.
This is slow, and reception staff spend time on repetitive requests.

## Goal
Demonstrate to management that an AI agent can complete a real booking
end-to-end (search doctor -> check slot -> collect details -> confirm -> save in Google Sheets).

## Target Users
- Patients (chat interface)
- Hospital admin / receptionist (dashboard)
- Manager (demo audience)

## Core Features
- Patient chat interface with quick actions
- Doctor search by speciality and location
- Real slot availability from the database
- Patient registration via chat (name, phone, age optional)
- Booking summary + explicit confirmation
- Appointment ID generation (APT-1001 format)
- View my appointments, cancel appointment
- Admin dashboard: doctors, schedules, appointments

## User Flows
1. Book: chat -> speciality -> doctor -> slot -> details -> summary -> confirm -> APT ID
2. View: chat -> phone verification -> list upcoming appointments
3. Cancel: chat -> pick appointment -> confirm -> status CANCELLED
4. Admin: login -> add doctor -> set schedule -> view bookings

## Requirements
Functional:
- AI must only use backend tools; never invent doctors or slots
- Never book without explicit patient confirmation
- Re-check slot availability right before booking
- Prevent double booking (availability re-check + write lock in the backend)
UX:
- Typing indicator, appointment cards, slot buttons
- Loading, error and empty states
Performance:
- Chat reply under ~5 seconds
Platform:
- Desktop and mobile browsers, localhost for demo

## Success Metrics
- Full booking completed through chat without manual steps
- Zero double bookings in test
- Booking visible in the admin dashboard and in the Google Sheet within seconds
- Manager demo completed in 5 minutes

## Out of Scope
- Real hospital/EHR integration
- Medical diagnosis or medical advice
- Payments, insurance
- A production-grade database (Google Sheets is for the POC only)
- SMS / WhatsApp notifications
- Rescheduling (add after core POC if time allows)
