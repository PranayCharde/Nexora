# Nexora System Architecture (Phase 1)

Nexora uses a **Modular Monolith** MERN architecture:
- **Client (`client/`)**: React + Vite + Tailwind CSS SPA. Communicates with the backend over REST (`/api/v1/*`) and Socket.IO (Phase 7).
- **Server (`server/`)**: Node.js + Express REST API organized by layers (`routes` -> `controllers` -> `services` -> `models`).
- **Database**: MongoDB with Mongoose ODM. Multi-tenant isolation via `businessId` on every tenant-owned collection.

