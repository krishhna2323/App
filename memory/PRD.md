# Vayu - PRD

## Original Problem Statement
School Bus GPS Tracking Web Application "Vayu" with real-time tracking, student/driver/attender management, intelligent stop alerts, multi-role access, and reporting.

## Architecture
- **Backend**: FastAPI + MongoDB (motor), JWT auth, background asyncio task for GPS simulation
- **Frontend**: React 19, Tailwind, shadcn/ui, react-leaflet for maps, sonner for toasts, framer-motion ready
- **Auth**: JWT (cookie + bearer), bcrypt, roles: admin/driver/attender
- **Real-time**: Server-side GPS simulation moves buses along route stops every 3s; frontend polls every 3.5-4s

## User Personas
- **Admin**: Full CRUD on buses/routes/students/drivers/attenders, dashboard, reports
- **Driver**: Sees assigned bus's route, current/next stop, alerts, emergency
- **Attender**: Marks student pickup/drop status, receives alerts

## Implemented (2026-02-30)
- Auth (login, register, /me, logout) with seeded admin/driver/attender/parent + httpOnly cookie only (no localStorage)
- Password change endpoint + Settings page
- Models: users (with role + student_id link), buses, routes, stops, drivers, attenders, students, alerts, history, notifications
- GPS simulation: buses move along stops, status auto-changes (moving/slowing/stopped), tracks rolling avg_speed
- Intelligent Stop Alert: when bus is "slowing" approaching next stop and a student has pickup/drop there → alert created + send_notification() stub fires (logged + DB row)
- Live map (Leaflet+OSM) with bus markers (status colors), route polylines, stop markers
- Admin dashboard with stats, fleet status (with ETA), live map
- Students CRUD with mandatory fields, search, class/section filters, status badges, alert glow
- Drivers/Attenders CRUD with photo cards
- Buses CRUD with route/driver/attender assignment, returns eta_minutes
- Routes CRUD (stops with lat/lng)
- Reports (Pickup/Drop, history, alerts) + CSV/JSON/**PDF (jspdf+autotable)/Excel (xlsx)** exports
- Driver console: current trip, next stop, active alerts, emergency button
- Attender console: per-student pickup/drop marking, visual highlight on alert
- **Parent console (NEW)**: read-only `/parent` page showing linked child + bus + ETA + live map
- ETA computation: dist_to_next_stop / max(avg_speed, 10) → minutes, refreshed every 4s
- Global AlertWatcher: polls alerts, plays beep, shows sonner toast, dispatches window event
- Notifications stub: send_notification(channel, to, subj, msg) — logs + DB row; will route to SendGrid/Twilio when SENDGRID_API_KEY / TWILIO_ACCOUNT_SID env vars are set

## Backlog / Next
- P1 ready to wire: Email (SendGrid) + SMS (Twilio) — pending API keys
- P1: Auto-create parent account from "Add Student" admin flow (currently manual via /api/auth/register)
- P2: WebSocket push, driver in-bus app for GPS uplink, route editing on map, dark-mode toggle wiring
