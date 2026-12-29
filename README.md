<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo-light.svg" alt="BlogBook" width="340">
  </picture>
</p>

<p align="center">
  <strong>A full-stack blogging platform with threaded discussions.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&amp;logo=typescript&amp;logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/React_19-172B43?style=flat-square&amp;logo=react&amp;logoColor=61DAFB" alt="React 19">
  <img src="https://img.shields.io/badge/Express_5-263548?style=flat-square&amp;logo=express&amp;logoColor=white" alt="Express 5">
  <img src="https://img.shields.io/badge/PostgreSQL-336791?style=flat-square&amp;logo=postgresql&amp;logoColor=white" alt="PostgreSQL">
</p>

<p align="center">
  <a href="#preview"><strong>Preview</strong></a> &nbsp;·&nbsp;
  <a href="#run-locally">Run locally</a> &nbsp;·&nbsp;
  <a href="#engineering-documentation">Documentation</a>
</p>

Publish ideas, share images, follow writers and join conversations.

## Preview

[![BlogBook home feed with an image post and reactions](assets/screenshots/feed.webp)](assets/screenshots/feed.webp)

<p align="center"><sub>Home feed · Image posts, reactions and navigation</sub></p>

<details>
<summary><strong>Threaded discussions</strong> — nested replies, lazy loading and soft deletion</summary>

[![Nested comment threads with expanded replies and a deleted comment](assets/screenshots/threaded-comments.webp)](assets/screenshots/threaded-comments.webp)

</details>

<details>
<summary><strong>User profiles and social connections</strong> — bios, post history and followers</summary>

[![User profile with biography, follower counts and published posts](assets/screenshots/profile.webp)](assets/screenshots/profile.webp)

[![Followers dialog listing the accounts that follow a writer](assets/screenshots/followers.webp)](assets/screenshots/followers.webp)

</details>

<details>
<summary><strong>Mobile experience</strong> — responsive layout and dark theme</summary>

<p align="center">
  <a href="assets/screenshots/mobile-dark.webp"><img src="assets/screenshots/mobile-dark.webp" alt="BlogBook mobile profile in dark mode" width="300"></a>
</p>

</details>

<sub>Screenshots from the application using fictional demo accounts.</sub>

## Features

- Email/password authentication, session management and recoverable drafts.
- Post creation, editing, deletion and image attachments.
- Optimistic reactions, nested replies and follow/unfollow.
- Arcjet bot detection and rate limiting, plus origin checks and input validation.

## Tech stack

| Client | API | Data & services |
| --- | --- | --- |
| React, Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query | Node.js, Express, TypeScript, Zod, Better Auth | PostgreSQL (Neon), Drizzle ORM, Cloudinary, Arcjet |

## Engineering documentation

- [Architecture and system flows](docs/flowcharts.md) — API routing, reactions, threaded comments and image delivery.
- [Development journal](docs/development-journal.md) — design decisions, trade-offs and failure handling.

## Run locally

**Prerequisites** — Node.js 22.21+ (22.x) or 24.5+, npm, PostgreSQL, Cloudinary and Arcjet credentials.

### Backend

```bash
git clone https://github.com/subho0025/blogBook.git
cd blogBook/backend
npm ci
cp .env.example .env
```

In `backend/.env`, fill the four values left blank in the [environment template](backend/.env.example) — `DB_URL`, `BETTER_AUTH_SECRET`, `CLOUDINARY_URL` and `ARCJET_KEY`. Generate the secret with `openssl rand -hex 32`. Use `cloudinary://API_KEY:API_SECRET@CLOUD_NAME` for Cloudinary.

```bash
npm run db:migrate
npm run dev
```

### Frontend

In a second terminal from the repository root, run:

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Open [localhost:5173](http://localhost:5173). The default API URL is `http://localhost:5000/api`.

<details>
<summary><strong>Build and deploy</strong></summary>

From the repository root:

```bash
(cd frontend && npm run lint && npm run build)
(cd backend && npm run build)
```

- Set `VITE_API_URL` to the public API URL ending in `/api` before building. Serve `frontend/dist/` with an SPA fallback.
- Configure the backend's `CLIENT_URL`, `BETTER_AUTH_URL`, production secrets and `ARCJET_ENV=production`. Apply database migrations and run `npm start` from `backend/`.
- Check `GET /api/health` for process health and `GET /api/health/db` for database connectivity.

</details>

---

<p align="center">Built by <a href="https://github.com/subho0025">Subhajit Maji</a></p>