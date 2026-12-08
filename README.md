# iMovies (MoiveZcubE)

Full-stack cinema ticket booking and theatre management platform featuring real-time seat locking, interactive auditorium seat maps, digital E-tickets, watchlists, audience reviews, and an Admin Studio dashboard.

**Live Demo**: [https://moive-zcub-e.vercel.app/](https://moive-zcub-e.vercel.app/)

## Tech Stack

- **Frontend (`client/`)**: React 18, Vite 6, React Router 6, Framer Motion, Chart.js (`react-chartjs-2`), Lucide React, React Toastify, Socket.IO Client, Axios
- **Backend (`server/`)**: Node.js, Express 4, Socket.IO 4, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, Express Rate Limit, SQLite (default) with optional MongoDB driver support

## Key Features

- **Customer Experience**:
  - Editorial landing experience & curated movie discovery with search, genre/language/sort filters, and watchlists
  - Live showtime selection across theatres and seat tiers (Lower, Middle, Balcony)
  - Real-time 5-minute seat lock protection via Socket.IO to prevent double booking
  - Booking history with E-ticket view, rescheduling, and hold-to-cancel protection
  - Audience ratings & reviews
- **Admin Studio (`/admin`)**:
  - Live box-office KPIs, occupancy charts, and revenue analytics
  - Movie, theatre, and showtime management
  - Audience review moderation

## Project Structure

```text
moiveZ/
├── .github/workflows/ci.yml   # CI pipeline (server tests + client build)
├── client/                    # React + Vite frontend
│   ├── public/                # Static posters, banners, highlights, studio visuals
│   └── src/                   # Components, context, pages (auth, booking, admin)
├── server/                    # Express MVC backend
│   ├── config/                # Database connection setup
│   ├── controllers/           # Auth, movies, theatres, shows, bookings, admin
│   ├── middlewares/           # JWT auth, RBAC, error handling
│   ├── models/                # Data models
│   ├── routes/                # REST API routes
│   ├── tests/                 # Node built-in integration tests
│   └── utils/                 # Seed data & helpers
├── package.json               # Monorepo convenience scripts
└── README.md
```

## Getting Started

### Prerequisites

- Node.js `>= 20` (uses Node's built-in `node:sqlite` / `node --test`)
- npm `>= 10`

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment

Copy the example environment file for the backend:

```bash
cp server/.env.example server/.env
```

Default values in `server/.env.example`:

- `PORT=8000`
- `JWT_SECRET=imovies_dev_secret_change_in_production_2026`
- `CLIENT_ORIGIN=http://localhost:5174`
- `DB_PATH=./data/imovies.db`

> **Note:** Replace `JWT_SECRET` with a strong random secret before deploying to production.

### 3. Run Locally

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend (http://localhost:8000)
npm run dev:server

# Terminal 2 — Frontend (http://localhost:5174)
npm run dev:client
```

### Demo Accounts (Seeded Automatically)

- **Customer**: `sarah@imovies.app` / `MovieFan@123`
- **Admin**: `admin@imovies.app` / `AdminPass@123`

## Testing & Production Build

```bash
# Run backend API integration tests
npm run test:server

# Build production frontend bundle
npm run build:client
```

## License

MIT — see [LICENSE](./LICENSE).
