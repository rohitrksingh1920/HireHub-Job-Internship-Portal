# HireHub — Job & Internship Portal

HireHub is a full-stack job portal that connects **candidates** with **employers**. An **admin** moderates users, companies and reported listings.

## Features

- **Accounts and roles:** register, login, logout, change password, forgot/reset password. Three roles: candidate, employer, admin (admins cannot self-register).
- **Candidate:** profile (education, experience, skills, links), PDF resume upload, job search and filters, apply with a cover letter, withdraw an application, track status, notifications.
- **Employer:** company profile (verified by an admin), post jobs and internships (draft, published or closed), see applicants, change their status, add private notes, dashboard numbers, notifications.
- **Admin:** dashboard stats, suspend or delete users, verify or reject companies, review reported listings (dismiss or remove).
- **Search:** keyword, type, work mode, location, skills, experience, sorting and pagination.

**Security:** passwords hashed with bcrypt, JWT login, role and ownership checks on the server, helmet and a CORS allow-list. Resumes must be real PDFs (max 2 MB) and are not public: only the owner, the employer who received the application, or an admin can open them. Password-reset tokens are stored hashed, expire after 30 minutes, and are never sent in an API response.

## Tech stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router
- **Backend:** Node.js (ES modules), Express, Mongoose
- **Database:** MongoDB
- **Other:** JWT (`jsonwebtoken`), `bcryptjs`, Multer 2 (uploads), `helmet`, `cors`, `dotenv`

## Project structure

```
client/                 React app
  src/components/       shared pieces (Layout, ui, JobCard, ...)
  src/context/          login state and toast messages
  src/pages/            one file per page (admin/, candidate/, employer/ inside)
  src/services/api.js   the API helper
server/                 Express API
  src/app.js            Express app and routes setup
  src/server.js         starts the server (npm start)
  src/config/           database connection and test-database safety checks
  src/models/           Mongoose models (User, CandidateProfile, Company, Job, Application, Notification)
  src/routes/           API routes (auth, profile, companies, jobs, applications, notifications, employer, admin)
  src/middleware/       auth (JWT, roles), upload (resume PDFs), error (shared 404/error handler)
  src/seed.js           demo data (test database only)
  src/smoke.test.js     API test (test database only)
  uploads/resumes/      uploaded resumes (created automatically)
```

## Prerequisites

- Node.js 18.11 or newer (with npm)
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

## Installation and setup

```bash
# Backend
cd server
npm install
cp .env.example .env

# Frontend (in a second terminal)
cd client
npm install
cp .env.example .env     # optional: VITE_API_URL can stay empty while developing
```

### Environment variables

Edit `server/.env` (copied from `server/.env.example`):

| Variable         | Meaning                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `PORT`           | API port (default `5000`)                                                                                                            |
| `MONGO_URI`      | your normal development database, e.g. `mongodb://127.0.0.1:27017/hirehub`                                                           |
| `JWT_SECRET`     | **required**: replace the example value with a long random string. The server will not start with a missing or `change_me...` secret |
| `JWT_EXPIRES_IN` | login token lifetime (default `7d`)                                                                                                  |
| `CLIENT_URL`     | allowed frontend origin(s), comma-separated (default `http://localhost:5173`)                                                        |
| `MONGO_TEST_URI` | test database used only by `npm test` and `npm run seed` (see below)                                                                 |

`client/.env` has one variable, `VITE_API_URL`. Leave it empty in development (Vite forwards `/api` to `http://localhost:5000`). For a deployed site set it to your API address ending in `/api`.

Never commit `.env` files.

## Running the app

Start the backend and the frontend in two terminals.

```bash
# Terminal 1 - API on http://localhost:5000
cd server
npm run dev        # auto-restarts on changes; use "npm start" for a plain start

# Terminal 2 - website on http://localhost:5173
cd client
npm run dev
```

Check the API at `http://localhost:5000/api/health` (it answers `{"ok":true}`).

Password reset has no email service. In development, the reset link is printed in the **server terminal** after you use "Forgot password". In production nothing is printed.

## Safe test database

`npm test` and `npm run seed` **delete all data** in their database before filling it. To protect your real data:

- They use only `MONGO_TEST_URI`, and never `MONGO_URI`.
- The database name in `MONGO_TEST_URI` must be exactly `hirehub_test`, for example `mongodb://127.0.0.1:27017/hirehub_test`.
- If `MONGO_TEST_URI` is missing or has any other database name, they stop with an error before deleting anything. They also check the database they are really connected to.

## Demo accounts and testing

Demo data exists only in the `hirehub_test` database:

```bash
cd server
npm run seed       # fills hirehub_test with demo users, companies, jobs and applications
npm test           # runs the API test: 13 groups (it re-seeds hirehub_test first)
```

The password for every demo account is `Password123`.

| Role      | Email                                                                                                                                         |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin     | `admin@hirehub.dev`                                                                                                                           |
| Candidate | `aarav@hirehub.dev` (also `meera@`, `rohan@`, `sara@` + `hirehub.dev`)                                                                        |
| Employer  | `recruiter@hirehub.dev` (Nimbus Labs, verified), `studio@hirehub.dev` (PixelForge Studio, verified), `data@hirehub.dev` (DataBridge, pending) |

To try the website with the demo data, set `MONGO_URI` in `server/.env` to the same `hirehub_test` address, then restart the API. Remember that `npm test` and `npm run seed` will reset that database again. For your own work, keep `MONGO_URI` on a different database (for example `hirehub`) and register new accounts there.

The test covers validation, login, roles, resume upload, search, duplicate applications, status changes and notifications, resume access control, moderation, suspension and password reset.

## Build for production

```bash
cd client
npm run build      # creates client/dist
npm run preview    # optional: serve the built site locally
```

Set `VITE_API_URL` in `client/.env` before building, because it is baked into the build. Host `client/dist` on any static host and add a rewrite of all paths to `index.html` (the site uses client-side routing).

The API has no build step. Run it with `npm start` and set `NODE_ENV=production` and the variables from `server/.env.example` on the host.

Uploaded resumes are saved on the server's disk in `server/uploads/resumes/`. On hosts where the disk is reset on every deploy, they will be lost. Use persistent storage for production.

## API overview

All routes start with `/api`. Errors are JSON `{ "message": "...", "details": ... }` with the usual codes (400, 401, 403, 404, 409).

| Area             | Routes                                                                                                                                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/auth`          | `POST /register`, `POST /login`, `POST /logout`, `GET /me`, `PATCH /me`, `PATCH /password`, `POST /forgot-password`, `POST /reset-password/:token`                                                                   |
| `/profile`       | `GET /`, `PUT /`, `POST /resume`, `GET /resume-file/:file`, `GET /candidate/:userId`                                                                                                                                 |
| `/companies`     | `GET /mine`, `POST /`, `PUT /:id`, `GET /:id`                                                                                                                                                                        |
| `/jobs`          | `GET /`, `GET /stats/public`, `GET /mine`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`, `POST /:id/apply`, `POST /:id/report`, `GET /:id/applications`                                                           |
| `/applications`  | `GET /mine`, `GET /:id`, `DELETE /:id`, `PATCH /:id/status`, `POST /:id/notes`                                                                                                                                       |
| `/notifications` | `GET /`, `PATCH /read-all`, `PATCH /:id/read`, `DELETE /:id`                                                                                                                                                         |
| `/employer`      | `GET /stats`                                                                                                                                                                                                         |
| `/admin`         | `GET /stats`, `GET /users`, `PATCH /users/:id/status`, `DELETE /users/:id`, `GET /companies`, `PATCH /companies/:id/verification`, `GET /reported-jobs`, `PATCH /jobs/:id/remove`, `PATCH /jobs/:id/dismiss-reports` |




© 2026 HireHub-Job & Internship Portal. All Rights Reserved. Created by Rohit.
