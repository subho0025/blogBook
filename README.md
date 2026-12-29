<p align="center">
    <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
        <img src="assets/logo-light.svg" alt="BlogBook" width="300">
    </picture>
</p>

<h3 align="center">A full-stack social blogging platform</h3>

BlogBook is a social blogging application where people can publish posts, share images, follow other writers and participate in threaded conversations.

## Features

- Email and password authentication with session management.
- Public feed, individual posts and user profiles.
- Create, edit and delete posts with ownership-based authorization.
- Image attachments uploaded to Cloudinary and served through the backend.
- Like and dislike reactions with optimistic UI updates.
- Threaded comments, nested replies and comment management.
- User biographies, followers and following lists.
- Responsive interface, persistent light/dark theme and text draft recovery.
- Arcjet protection for bot detection, common web attacks and request rate limiting.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Lucide |
| Routing and data | React Router, TanStack Query, Axios |
| Backend | Node.js, Express, TypeScript, Zod |
| Database | PostgreSQL (Neon), Drizzle ORM |
| Authentication | Better Auth |
| Image storage | Cloudinary, Multer |
| Security | Arcjet, origin checks, input validation |

## Architecture

The React frontend communicates with the Express REST API. Better Auth manages sessions, Drizzle handles database access, and the backend integrates with Cloudinary for image storage. Arcjet protects API traffic before application routes process requests.

```text
blogBook/
├── frontend/        # React application
│   └── src/         # Pages, components, API clients and query hooks
├── backend/         # Express REST API
│   ├── src/         # Routes, middleware, validators, services and database schema
│   └── drizzle/     # Database migrations
└── assets/          # BlogBook branding
```

## Engineering Documentation

- [Architecture and System Flows](docs/flowcharts.md)
- [Development Journal and Design Decisions](docs/development-journal.md)

## Getting started

### Prerequisites

- Node.js 22.21+ (22.x LTS) or 24.5+ and npm
- A PostgreSQL database (local or hosted, such as Neon)
- Cloudinary and Arcjet accounts

Clone the repository.

```bash
git clone https://github.com/subho0025/blogBook.git
cd blogBook
```

### Backend

```bash
cd backend
npm ci
cp .env.example .env
```

Configure `backend/.env` using your own development credentials.

```dotenv
PORT=5000
CLIENT_URL=http://localhost:5173
DB_URL=postgresql://USER:PASSWORD@HOST/DATABASE
BETTER_AUTH_URL=http://localhost:5000
BETTER_AUTH_SECRET=YOUR_RANDOM_SECRET
CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME
ARCJET_ENV=development
ARCJET_KEY=YOUR_ARCJET_KEY
```

Generate a random authentication secret with `openssl rand -hex 32`. Keep the actual credentials in your local environment and use a development database for testing.

Run the database migrations and start the API.

```bash
npm run db:migrate
npm run dev
```

### Frontend

Open another terminal from the repository root.

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

The default frontend environment is:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Open [http://localhost:5173](http://localhost:5173).

## Production build

From the repository root:

```bash
(cd frontend && npm run build && npm run lint)
(cd backend && npm run build)
```

The frontend build output is `frontend/dist/`. Serve it with a static host configured to return `index.html` for client-side routes. Start the compiled backend with `npm start` from `backend/`.

Set the production frontend origin in `CLIENT_URL`, the public backend origin in `BETTER_AUTH_URL`, and the public API URL ending in `/api` in `VITE_API_URL`. Configure production secrets independently, set `ARCJET_ENV=production`, and apply migrations to the intended database before releasing.

The API exposes `GET /api/health` and `GET /api/health/db` for service and database checks.

Built by [Subhajit Maji](https://github.com/subho0025).