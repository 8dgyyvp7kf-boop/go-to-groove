# Go to Groove

Find every kind of event near you: concerts, workout classes, art openings, community events and more. Events are sorted by distance from where you are, on the days you pick.

This is the **phase 1 prototype**: a phone-sized web app that runs in the browser on sample data. It has no server yet. Everything you do is saved in your browser's local storage.

## Run it

You need Node 20 or newer.

```sh
npm install
npm run dev        # open the address it prints, ideally at phone width
npm test           # recurrence and date tests
npm run build      # type check and production build
```

## What works

**People looking for events**
- Genre picker at first launch (choose as many genres as you like)
- Discover: events nearest first, a 7-day date strip, search, category chips
- Filters: dates (up to 60 days ahead), time of day, distance, event type, genre, venue type
- Map of nearby venues
- Event page: Interested / Going, reminders when Going, friends who are going, add to calendar, share
- Saved: Going / Interested / Past, and a switch for whether friends can see your list (Only me or Friends; never public)
- Friends: requests, what friends are saving, each friend's list

**Organizers** (link at the bottom of Discover)
- Sign up: role, claim a profile, verify
- New event: up to 3 genres; repeats once, daily (with skip weekends), weekly (on chosen days), yearly, or on several dates; ends never, on a date, or after a number of times
- Dashboard: upcoming, to review (imported), drafts, past; cancel one date of a repeating event, or end the series

## Sample data and placeholders

- `src/data/catalog.ts` has **20 placeholder genres**. Replace them with the final list.
- `src/data/sample.ts` holds fictional venues, events and friends. Dates are relative to today, and they reset each new day.
- Distances come from fixed offsets around a pretend current location. Real location comes in phase 2.
- Text in square brackets, such as `[VENUE ADDRESS]`, is a placeholder.

## Phases

1. **Prototype** (this repo): every screen working on sample data.
2. **Real data**: accounts, a server and database, real location and maps, directions, push reminders, organizer verification.
3. **Imports**: spreadsheet and calendar uploads, and importing from ticketing sites.
4. **Native apps** for iOS and Android.
