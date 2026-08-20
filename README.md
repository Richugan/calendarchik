# Calendarchik

A private calendar built for one job: creating an event in two clicks and getting it onto an iPhone.

Click a day (or a time slot), pick **Work** or **Photo**, press **Add**. Every event lives in your
account and is published to a read-only calendar feed that Apple Calendar subscribes to.

## Stack

| Piece    | Choice                                                     |
| -------- | ---------------------------------------------------------- |
| Framework| Next.js 16.3 (App Router, Turbopack, React 19.2)           |
| Styling  | Tailwind CSS v4                                            |
| Database | Neon Postgres via Prisma 7 (`@prisma/adapter-neon`)        |
| Auth     | Username + password, bcrypt hash, signed JWT session cookie|
| iPhone   | RFC 5545 `.ics` subscription feed over `webcal://`         |

There is no email, no confirmation step, and no third-party auth provider.

## Quick start

### 1. Create a Neon database

Sign up at [neon.com](https://neon.com), create a project, then open **Connect** and copy both
connection strings. You need both:

- the **pooled** one (hostname contains `-pooler`) for the running app
- the **direct** one (no `-pooler`) for migrations, because Neon's pooler cannot run DDL

### 2. Configure the environment

```bash
cp .env.example .env
```

Fill in `DATABASE_URL` and `DATABASE_URL_UNPOOLED`, then generate a session key:

```bash
openssl rand -base64 32
```

Put that in `AUTH_SECRET`. Changing it later signs everyone out.

### 3. Create the schema and run

```bash
npm install
npm run db:migrate
npm run dev
```

Open http://localhost:3000, create an account, and you are on the calendar.

## How iPhone sync actually works

iOS gives websites no way to write into the Calendar app, so Calendarchik publishes a feed that Apple
Calendar polls:

```
/api/feed/<your-secret-token>.ics
```

Tapping **Yes → Subscribe** after creating your first event opens that URL with the `webcal://`
scheme, which makes iOS show its native *Subscribe to Calendar* sheet. That is a one-time step.
Afterwards every event you add, edit, or delete flows to the phone on its own.

Two things are worth knowing, because they are properties of iOS rather than of this app:

- **Updates are not instant.** iOS decides when to re-poll. Set the interval under
  *Settings → Apps → Calendar → Accounts → Calendarchik → Refresh* (5 minutes is the fastest option),
  and note that iOS treats it as a target, deferring fetches on low battery. Opening the Calendar
  app and pulling down forces an immediate refresh.
- **The calendar is read-only on the phone.** Edits have to happen in Calendarchik, which then
  propagates them. Every event carries a stable `UID` and a `SEQUENCE` that increments on edit, so
  Apple Calendar updates the existing entry instead of creating a duplicate.

The feed URL is the only credential protecting your events, so treat it as a secret. If it leaks,
**Settings → Generate a new feed link** rotates it, which instantly breaks the old URL.

## Deploying to Vercel

1. Push the repo and import it at [vercel.com/new](https://vercel.com/new).
2. Add these environment variables:

   | Variable                | Value                                                    |
   | ----------------------- | -------------------------------------------------------- |
   | `DATABASE_URL`          | Neon **pooled** connection string                         |
   | `DATABASE_URL_UNPOOLED` | Neon **direct** connection string                         |
   | `AUTH_SECRET`           | Output of `openssl rand -base64 32`                       |
   | `NEXT_PUBLIC_APP_URL`   | `https://your-app.vercel.app` (no trailing slash)         |

3. Deploy. The build script runs `prisma generate && prisma migrate deploy` before `next build`, so
   the schema is applied automatically.

Setting `NEXT_PUBLIC_APP_URL` matters: it pins the `webcal://` URL handed to your phone. Without it
the app falls back to the request host, which on a preview deployment is a URL that will later stop
existing, silently breaking an existing subscription.

## Scripts

| Command              | Purpose                                        |
| -------------------- | ---------------------------------------------- |
| `npm run dev`        | Dev server                                     |
| `npm run build`      | Generate client, apply migrations, build       |
| `npm run db:migrate` | Create and apply a migration locally           |
| `npm run db:studio`  | Browse the database                            |
| `npm run typecheck`  | `tsc --noEmit`                                 |
| `npm run lint`       | ESLint                                         |

## Project layout

```
prisma/schema.prisma          User and Event models
proxy.ts                      Route guard (Next 16's renamed middleware)
src/lib/ics.ts                RFC 5545 serializer: folding, escaping, floating stamps
src/lib/floating.ts           The wall-clock representation shared by both sides
src/lib/time.ts               View ranges plus the overlap-column layout algorithm
src/lib/feed.ts               Builds the webcal:// and https:// feed URLs
src/app/api/feed/[token]/     The public, token-authenticated calendar feed
src/components/calendar/      Header, month grid, day/week time grid, dialogs
```

## Notes

- **Event times float.** 9am means 9am wherever you are: create an event in Los Angeles, open the app
  in Paris, and it still reads 9am — on your phone too, after you land. Nothing stores or applies an
  offset. `startsAt` and `endsAt` are Postgres `timestamp` (without time zone), the API speaks
  zone-less `2026-08-21T09:00:00` strings, and the feed emits RFC 5545 floating stamps with no
  trailing `Z` and no `TZID`. `src/lib/floating.ts` explains the one subtlety, which is that a JS
  `Date` can only ever *carry* a wall clock and which half of it does so differs by side.
  `X-WR-TIMEZONE` is deliberately not emitted: its whole purpose is to pin floating times to a named
  zone, which is exactly what must not happen here. Only `DTSTAMP`, `CREATED` and `LAST-MODIFIED`
  stay UTC instants, because they describe the record rather than the appointment.
- **The calendar renders only after mount.** Not for timezone reasons any more, but because which day
  is "today" comes from your clock, and the starting view comes from `localStorage` and a media
  query. Server-rendering the grid fails hydration on both counts.
- **Week starts on Monday.** Change `WEEK_STARTS_ON` in `src/lib/time.ts` to `0` for Sunday.
- **Local Postgres works too.** `src/lib/db.ts` picks the Neon WebSocket driver only for
  `neon.tech` hosts and falls back to plain `pg`, so pointing `DATABASE_URL` at a local Postgres is
  enough to develop offline.
- **Keyboard shortcuts:** `d` / `w` / `m` switch views, `t` jumps to today, arrow keys navigate.
