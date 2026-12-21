# Los Angeles listings and organizer outreach

The website preview shows real Los Angeles events from `src/data/losAngeles.ts`.
Each one was checked on the event's official page on Dec 21, 2026. Only facts were copied (name, date, time, place, price, ages, link); the descriptions are our own words.

## Refreshing the list

Events go out of date. Every few weeks, remove past one-off events from `src/data/losAngeles.ts`, add new ones from official pages, and run `npm test` (it checks venues, genres, dates and links).

## Inviting organizers to claim their listings

Only once the live app is running with its database (see LAUNCH.md):

1. Run `node --experimental-strip-types scripts/la-outreach.ts https://your-site.com`
2. In Supabase, open the SQL editor and run `outreach/private/seed.sql` once. It adds the organizers, venues, events and one private claim code each.
3. Find each organizer's public business email on the contact page listed in `outreach/private/outreach.csv`.
4. Send the drafts in `outreach/private/emails.md` yourself. Fill in the [brackets] first, and keep the opt-out line and your postal address (US anti-spam law requires both).
5. When an organizer opens their link and signs in, they own their listings and get a verified badge.
6. If anyone asks to be removed, delete their organizer in Supabase (Table editor → organizers). Their venues stay; their events go.

`outreach/private/` is never committed: anyone with a claim link can take over those listings, and this repository is public.
