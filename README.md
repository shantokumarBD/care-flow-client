# CareFlow — Web Frontend (`care-flow-client`)

Next.js App Router frontend for CareFlow multi-branch healthcare appointments, live anonymized queue board, real-time notifications, and role-based staff/admin workspaces.

- **Backend Repository:** https://github.com/shantokumarBD/care-flow-server

## Stack & Architecture
- **Next.js (App Router), TypeScript, Tailwind CSS, Socket.IO Client**
- **Server Component Pages (`src/app/**/page.tsx`):** Read session cookies via `next/headers` (`BACKEND_URL`) with zero client bundle bloat.
- **Cross-Domain Auth Safe:** REST calls go through Next.js `/api/*` rewrites (`next.config.ts`) so auth cookies remain first-party (`HttpOnly`, `SameSite=Lax`). Socket.IO connects directly to `NEXT_PUBLIC_SOCKET_URL` using a 60-second token fetched from `/api/auth/socket-token` on every connect/reconnect.

## Local Setup
1. Copy `.env.example` to `.env.local`:
   ```env
   BACKEND_URL=http://localhost:5000
   NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
   ```
2. Install and run:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:3000` (live queue) or `http://localhost:3000/login` (includes 1-click Demo Login buttons for Admin, Receptionist, Doctor, and Patient).