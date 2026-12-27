# Go to Groove

Find every kind of event near you: concerts, workout classes, art openings, community events and more. Events are sorted by distance from where you are, on the days you pick.

One codebase runs as:
- a website that can be installed on a phone's home screen
- an iPhone app
- an Android app

**To publish it, follow [LAUNCH.md](LAUNCH.md).**

## Run it

You need Node 22 or newer.

```sh
npm install
npm run dev          # open the address it prints, ideally at phone width
```

- **No `.env.local` file:** the app runs on sample events, friends and venues.
- **With one:** copy `.env.example` to `.env.local` and fill it in. The app then uses the real database, real sign-in, your location and the street map.

## Checks

```sh
npm run typecheck
npm test             # 33 tests: dates, repeats, reminders, spreadsheet upload, imports, database rows
npm run test:db      # 21 database access checks, against a local Postgres (PGHOST etc.)
npm run build
```

GitHub runs all of these on every push (`.github/workflows/ci.yml`).

## What it does

**People looking for events**
- Genre picker at first launch (any number of genres).
- Discover shows events nearest first, with a 7-day date strip, search and category chips.
- Filters: dates (up to 60 days ahead), time of day, distance, event type, genre, venue type.
- A street map of nearby events.
- Event page:
  - Interested / Going.
  - Reminders before events on the phone apps.
  - Which friends are going.
  - Directions, add to calendar, share.
  - Report a listing or hide an organizer.
- Sign in with an email code; there are no passwords.
- Saved list: Going / Interested / Past. Visible to "Only me" or "Friends", never the public.
- Friends:
  - Find by name, exact email, username or Instagram username, or send an invite link. People can opt out in Account.
  - Accept or decline requests.
  - See what friends are saving.
  - Remove or block.
- Account: name, username, privacy, location, delete account, Privacy Policy and Terms.

**Organizers** (link at the bottom of Discover, or in Account)
- Sign up and ask to be verified.
- Add venues by address search.
- New and edit event:
  - Up to 3 genres.
  - Repeats daily (with skip weekends), weekly on chosen days, yearly, or on several dates.
  - Repeats end never, on a date, or after a number of times.
- Dashboard: upcoming, to review, drafts, past. Cancel one date of a series, or end the series.
- Upload many events from a spreadsheet, with a downloadable template.

**Imports:** Ticketmaster listings are pulled in for each area people search, refreshed at most every 12 hours.

## Where things are

| Path | What |
|---|---|
| `src/screens/` | One file per screen |
| `src/state/store.tsx` | App state: live mode (database) and sample mode |
| `src/data/remote.ts` | Every database call |
| `src/data/catalog.ts` | Genres (**placeholders: replace with the final list**), categories, venue types |
| `src/lib/` | Dates, repeating events, location, reminders, spreadsheet reading, calendar files |
| `supabase/migrations/` | Database tables and access rules |
| `supabase/functions/import-area/` | Ticketmaster import |
| `supabase/tests/` | Database access checks |
| `ios/`, `android/` | Phone app projects (Capacitor) |
| `assets/` | App icon and splash screen sources |
