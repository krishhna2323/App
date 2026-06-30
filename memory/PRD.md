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
- Auth (login, register, /me, logout) with seeded admin/driver/attender
- Models: users, buses, routes, stops, drivers, attenders, students, alerts, history
- GPS simulation: buses move along stops, status auto-changes (moving/slowing/stopped)
- Intelligent Stop Alert: when bus is "slowing" approaching next stop and a student has pickup/drop there → alert created
- Live map (Leaflet+OSM) with bus markers (status colors), route polylines, stop markers
- Admin dashboard with stats, fleet status, live map
- Students CRUD with mandatory fields, search, class/section filters, status badges, alert glow
- Drivers/Attenders CRUD with photo cards
- Buses CRUD with route/driver/attender assignment
- Routes CRUD (stops with lat/lng)
- Reports (Pickup/Drop summary, history, alerts) + CSV/JSON export
- Driver console: current trip, next stop, active alerts, emergency button
- Attender console: per-student pickup/drop marking with visual highlight on alert
- Global AlertWatcher: polls alerts, plays beep, shows sonner toast, dispatches window event

## Backlog / Next
- P1: Email/SMS notifications, PDF/Excel exports, route ETA calculation
- P1: Parent role with read-only tracking
- P2: WebSocket push, driver in-bus app for GPS uplink, route editing on map
