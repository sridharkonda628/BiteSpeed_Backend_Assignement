# Bitespeed Identity Reconciliation

Backend service for identity reconciliation: links contacts by `email` or `phoneNumber`, keeps the oldest contact as primary and returns a consolidated view.

## Tech stack

- **Runtime:** Node.js 18+
- **Language:** TypeScript
- **Framework:** Express
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Validation:** Zod
- **Tooling:** ESLint, Prettier

## Setup

### Prerequisites

- Node.js 18+
- PostgreSQL (local or Docker)
- npm

### 1. Clone and install

```bash
git clone <repo-url>
cd Bite_Speed_Assignment
npm install
```

### 2. Environment

Copy the example env and set your database URL:

```bash
cp .env.example .env
```

Edit `.env`:

```
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
```

### 3. Database

Apply migrations:

```bash
npx prisma migrate deploy
```

Or for local development:

```bash
npm run db:migrate
```

### 4. Run

**Development:**

```bash
npm run dev
```

**Production:**

```bash
npm run build
npm start
```

Server listens on `PORT` (default `3000`).

## API

### Health

```http
GET /health
```

**Response:** `200 OK`  
```json
{"status":"ok"}
```

### Identify (reconcile contacts)

```http
POST /identify
Content-Type: application/json
```

**Body (JSON):** at least one of `email` or `phoneNumber`.

| Field        | Type   | Required | Description   |
|-------------|--------|----------|---------------|
| `email`     | string | no*      | Email address |
| `phoneNumber` | string | no*    | Phone number  |

\* At least one of `email` or `phoneNumber` must be present.

**Example request:**

```bash
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","phoneNumber":"+1234567890"}'
```

**Example response:** `200 OK`

```json
{
  "contact": {
    "primaryContactId": 1,
    "emails": ["user@example.com"],
    "phoneNumbers": ["+1234567890"],
    "secondaryContactIds": []
  }
}
```

- `primaryContactId`: ID of the primary (oldest) contact.
- `emails`: All emails in the link graph; primary’s email first.
- `phoneNumbers`: All phone numbers in the link graph; primary’s phone first.
- `secondaryContactIds`: IDs of secondary contacts linked to the primary.

**Validation error:** `400 Bad Request`

```json
{
  "error": "Validation failed",
  "details": { ... }
}
```

## Docker

Build and run with PostgreSQL:

```bash
docker compose up --build
```

- App: http://localhost:3000  
- DB: `localhost:5432` (user `bitespeed`, password `bitespeed`, database `bitespeed`)

Migrations run on startup before the app.

## Tests

Integration tests need a running PostgreSQL and a valid `DATABASE_URL` in `.env`.

```bash
npm test
```

Run only integration tests:

```bash
npm run test:integration
```

## Deployment (e.g. Render)

1. Create a **Web Service**.
2. Connect the repo and set:
   - **Build command:** `npm install --include=dev && npx prisma generate && npm run build`
   - **Start command:** `npx prisma migrate deploy && npm start`
3. Add environment variable:
   - `DATABASE_URL`: your PostgreSQL connection string (e.g. Render PostgreSQL add-on).
4. Deploy.

**Production URL (placeholder):**  
https://your-app-name.onrender.com

After deployment, verify:

```bash
curl https://your-app-name.onrender.com/health
```

## Scripts

| Script            | Description                |
|-------------------|----------------------------|
| `npm run dev`     | Start dev server (ts-node-dev) |
| `npm run build`   | Compile TypeScript         |
| `npm start`       | Run production build       |
| `npm run lint`    | Run ESLint                 |
| `npm run format`  | Format with Prettier       |
| `npm test`        | Run tests                  |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:migrate`   | Run migrations (dev)   |
| `npm run db:push`     | Push schema (dev)      |

## License

ISC
