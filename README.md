# Nexora — All-in-One Multi-Tenant MERN SaaS Platform

Nexora is a modular-monolith MERN-stack SaaS platform for small businesses, shops, agencies, and service providers to manage operations, e-commerce, CRM, staff tasks, real-time messaging, analytics, and official integrations from one workspace.

## Architecture & Modules
- **Authentication & RBAC:** `bcryptjs`, `jsonwebtoken`, `HttpOnly` cookies, `zod` validation, `express-rate-limit`, forgot/reset password.
- **Multi-Tenant Workspaces:** `Business`, `Membership`, `Invitation`, `ActivityLog`, `x-business-id` tenant isolation middleware, and role-based permissions.
- **E-Commerce & Orders:** `Category`, `Product`, `Coupon`, `Order`, `Payment` (stock deduction, customer CRM upsert, payment intent abstraction).
- **CRM & Tasks:** `Customer`, `Lead` pipeline, `EmployeeTask`.
- **Real-Time (Socket.IO):** Tenant-scoped rooms (`business:<id>`), live order/task/notification events, real-time support inbox.
- **Integrations & AI (₹0 Friendly):** Official Meta WhatsApp Cloud API adapter, Meta Graph API adapter, Razorpay/Stripe signature verification, Nodemailer fallback, and AI copy/classification adapter with free deterministic fallback.
- **Super Admin:** Platform-wide overview protected by `authorize('super_admin')`.

## Local Setup (Windows PowerShell)

### 1. Backend
```powershell
cd server
Copy-Item .env.example .env
# Edit server/.env if using MongoDB Atlas instead of local MongoDB
npm install
npm run dev
```

### 2. Frontend
```powershell
cd client
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Run Automated Tests
```powershell
cd server
npm test
```

## Free-Tier Deployment Guide
- **Database:** MongoDB Atlas M0 Free Tier (512 MB)
- **Backend:** Render / Railway free tier (set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`)
- **Frontend:** Vercel / Netlify free tier (set `VITE_API_URL` to your deployed backend URL)
