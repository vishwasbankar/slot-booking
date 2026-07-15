# Slot Booking System

## Overview

This project is a compact full-stack slot booking app with:

- a TypeScript Express backend
- a Next.js frontend with auth flows
- JWT-based authentication
- a race-safe booking endpoint that prevents overbooking under concurrency

## 1) How double-booking is prevented

The booking endpoint uses a database-level guard rather than a read-then-write check in application code.

Mechanics:

1. The slot document is updated with a conditional change using `findOneAndUpdate` and a filter of `availableSeats: { $gt: 0 }`.
2. The update decrements `availableSeats` and sets the slot to `FULL` only when the seat count reaches zero.
3. Because the update is atomic, two requests that hit the endpoint at the same time cannot both consume the final seat. One update wins, the other misses the condition and returns a `409` conflict.
4. The backend also uses a unique index on `(user, slot, status)` for active bookings and a per-user `activeBookingCount` field to enforce the “max 2 active bookings” rule safely.

That is the exact mechanism preventing overbooking.

## 2) Trade-offs made

- I chose a document-based MongoDB design to keep the assignment focused on the core booking guard and keep the project easy to reason about.
- I used a single booking document plus a lightweight per-user counter instead of a more complex queue or reservation system because the business rule is small and the assignment requires correctness over scale.
- I kept the UI simple and explicit so the loading, success, and failure states are easy to verify while still feeling polished.

## 3) What I would add with more time

- a dedicated admin flow for creating and managing slots
- stronger server-side validation middleware for every route
- seeded demo data for a faster first-run experience
- better logging and monitoring for booking failures

## 4) Setup and run

### Prerequisites

- Node.js 20+
- MongoDB running locally (or a reachable MongoDB Atlas URI)

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

The API will be available at `http://localhost:5000/api`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The UI will be available at `http://localhost:3000`.

### Environment variables

Create a backend environment file with:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/slot-booking-system
JWT_SECRET=change-me
```

If you want to test the app quickly, seed a few slots through the API or create them directly in MongoDB.
