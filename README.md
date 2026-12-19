# Taskboard monolith

A single application organized into three folders:

```text
frontend/   React + Vite browser application
backend/    Node.js + Express API
database/   PostgreSQL schema
```

In production, the backend serves the built React app and API from one server.
The database remains a PostgreSQL service; it is not a separate application
service or microservice. No CI/CD workflows are generated as part of this app.

## Requirements

- Node.js 24+
- PostgreSQL 14+

## Run locally

1. Create a PostgreSQL database named `practice_app`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your PostgreSQL
   connection string.
3. Install packages and create the table:

   ```sh
   npm ci
   npm run db:setup
   ```

4. Start the backend and frontend in separate terminals:

   ```sh
   npm start
   ```

   ```sh
   npm run dev:frontend
   ```

5. Open <http://localhost:5173>. Vite forwards `/api` requests to the backend
   on port 3000.

For production-style local testing, build and start the app with `npm run build`
then `npm start`, and open <http://localhost:3000>.

## Commands

```sh
npm run lint
npm test
npm run build
npm run db:setup
npm start
```

The database setup command safely creates the `tasks` table if it does not
already exist. The Dockerfile builds the React frontend and packages it with the
backend; configure `DATABASE_URL` to point to a separate PostgreSQL instance.
