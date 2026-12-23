# India Mart USA — Restaurant Pickup Ordering Platform

Full-stack restaurant ordering application built with **Next.js (App Router, TypeScript, Tailwind CSS)** and **Node.js (Express + MongoDB)**, configured for **USA restaurant pickup standards** (USD pricing, 8.25% US sales tax, tip presets, Zabiha Halal & dietary tags, US phone numbers, and 12-hour AM/PM times).

## Key Features
- **Two Roles**:
  - **Admin (`/admin/login` & `/admin`)**: Email OTP authentication with **3-day valid JWT session**. Manage categories, menu items, Today's Specials, Hero Banners/Carousels (**images & videos**), Festival Offers/Promo Codes, and live Pickup Orders (adjust prep time & update status).
  - **User (`/login`, `/`, `/checkout`, `/orders/[id]`, `/profile`)**: Mobile OTP authentication via **Firebase Phone Auth** (with built-in dev fallback when Firebase keys are not yet set). Uses short-lived access tokens + **30-day rotating refresh tokens** (`httpOnly` cookie + token rotation).
- **Pickup-Only Workflow & Token Numbers**:
  - Every order receives a daily sequential **Token Number** (e.g., `IM-101`, `IM-102`).
  - Real-time order status & preparing time tracking via **Server-Sent Events (SSE)**.
  - Automatic **Order Ready for Pickup** notification (in-app toast, notification bell, and browser Notification API).

## Quick Start (Local Development)

### 1. Backend (Node.js)
```bash
cd backend
npm install
npm test        # Runs API & auth integration tests
npm run dev     # Starts Express API on http://localhost:5000
```

### 2. Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev     # Starts Next.js on http://localhost:3000
```

## Environment Configuration
- `backend/.env`: Configure `MONGODB_URI`, `MONGODB_DB_NAME`, `ADMIN_EMAILS`, `SMTP_*` (for Admin Email OTP), and `FIREBASE_*` (for Firebase Admin token verification). In development mode without SMTP/Firebase keys, OTP previews are logged to the server console and returned in dev responses for easy testing.
- `frontend/.env.local`: Configure `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_FIREBASE_*` keys for production Firebase Phone Auth.
