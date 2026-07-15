# Slot Booking System

## Overview
This project contains a small full-stack slot booking system with:
- a TypeScript Express backend
- a Next.js frontend
- JWT-based auth
- atomic slot booking backed by MongoDB and Mongoose

## How double-booking is prevented
The booking endpoint uses a single database-level guard. The booking logic updates the slot document with a conditional `$inc` on `availableSeats` only when `availableSeats > 0`, which means the database enforces the capacity limit atomically. If two requests race, only one update can succeed for the final seat. The second request sees that no seat remains and returns a conflict response instead of overbooking the slot.

## Trade-offs
- I used a lightweight document model rather than a more complex transactional design because the assignment focuses on the race-condition guard and keeping the surface area small.
- I store a booking record per user-slot pair and count active bookings to enforce the “max 2 active bookings” rule on the backend.
- I kept the UI intentionally simple so the core booking behavior is obvious and easy to verify.

## What I would add with more time
- Server-side validation middleware for every route
- stronger error handling and logging
- seeded demo data for a smoother first-run experience
- a dedicated admin page for creating slots and reviewing bookings

## Setup and run
### Backend
```bash
cd backend
npm install
npm run dev
```
The API runs at `http://localhost:5000/api`.

### Frontend
```bash
cd frontend
npm install
npm run dev
```
The UI runs at `http://localhost:3000`.

### Environment variables
The backend expects a MongoDB connection string in `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/slot-booking-system
JWT_SECRET=change-me
```
