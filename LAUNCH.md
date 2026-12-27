# Launching Go to Groove

The code is ready for the website and both app stores. What's left needs **your** accounts, keys and decisions. Steps are in order; each says roughly how long it takes.

Prices and rules below were right in December 2026. Check each provider's current pricing before you sign up.

---

## 1. Decisions only you can make (before anything else)

| What | Where it goes |
|---|---|
| **Your 20 genres** | `src/data/catalog.ts` (`GENRES`). Then update `supabase/functions/_shared/ticketmaster.ts` (`GENRE_MAP`); a test fails until the two match. |
| **Company or legal name, contact email, postal address** | `.env.production` (`VITE_COMPANY_NAME`, `VITE_CONTACT_EMAIL`) and `[POSTAL ADDRESS]`, `[STATE / COUNTRY]`, `[BACKUP PERIOD]` in `src/screens/Legal.tsx` |
| **App ID** (permanent once uploaded) | Reverse of your domain, e.g. `com.yourdomain.gotogroove`. Set it in `capacitor.config.ts`, then run `npm run cap:sync`. Also change it in Xcode (Signing & Capabilities) and `android/app/build.gradle` (`applicationId` and `namespace`). |
| **Privacy Policy and Terms** | Drafts are in the app (`/privacy`, `/terms`). **Have a lawyer review them.** |

## 2. Accounts to create

| Service | What for | Cost |
|---|---|---|
| [Supabase](https://supabase.com) | Database, sign-in, server functions | Free to start. Use **Pro (about $25/month)** for launch: the free plan pauses after a week without visits and has no daily backups. |
| An email sender, e.g. [Resend](https://resend.com) or [Postmark](https://postmarkapp.com) | Sign-in code emails | Free tiers exist. **Required**: Supabase's built-in email only sends to your own team's addresses. |
| [MapTiler](https://www.maptiler.com/cloud/) | Street map and place search | Free plan is for testing; a commercial app needs a paid plan. |
| [Ticketmaster Developer](https://developer.ticketmaster.com) | Imported concert and show listings | Free, 5,000 calls a day. Read their terms: listings must link to Ticketmaster for tickets (the app does). |
| Web host: [Netlify](https://www.netlify.com) or [Cloudflare Pages](https://pages.cloudflare.com) | The website, on your domain | Free tiers are enough to start. |
| [Apple Developer Program](https://developer.apple.com/programs/) | App Store | $99 a year. Needs a **Mac with Xcode** to build. |
| [Google Play Console](https://play.google.com/console) | Google Play | $25 once. New personal accounts must run a **closed test with at least 12 testers for 14 days** before going public; an organization account (needs a D-U-N-S number) skips this. Start early. |

## 3. Set up the database (about 1 hour)

1. Create a Supabase project. Note the **Project URL** and **anon / publishable key** (Project Settings → API).
2. Install the [Supabase CLI](https://supabase.com/docs/guides/cli), then from this folder:
   ```sh
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push                  # creates every table, rule and function
   supabase secrets set TICKETMASTER_API_KEY=your_key
   supabase functions deploy import-area --no-verify-jwt
   ```
3. In the Supabase dashboard:
   - **Authentication → Emails → SMTP**: connect your email sender.
   - **Authentication → Emails → Templates → Magic link**: paste `supabase/templates/code.html`. It must contain `{{ .Token }}`, because the app signs people in with a 6-digit code.
   - **Authentication → URL configuration**: set Site URL to your domain.
4. Optional check: `npm run test:db` runs the 21 access checks against a local Postgres (they also run on GitHub for every change).

## 4. Publish the website (about 30 minutes)

**Free option: GitHub Pages.** It's already set up in `.github/workflows/pages.yml`.

1. In the GitHub repository, open Settings → Pages and set Source to **GitHub Actions** (one time).
2. Every change to `main` then publishes the site at `https://<your-github-name>.github.io/go-to-groove/`.
3. To use real events, add the `VITE_…` values under Settings → Secrets and variables → Actions → **Variables**. Without them the site shows sample events.
4. For your own domain: add it under Settings → Pages, and change `BASE_PATH` in the workflow to `/`.

**Or** use Netlify or Cloudflare Pages:

1. Copy `.env.example` to `.env.production` and fill in every value.
2. On Netlify or Cloudflare Pages, connect the GitHub repository with:
   - build command `npm run build`
   - output folder `dist`
   - the same `VITE_…` values as environment variables
3. Point your domain at the host (they show the DNS records to add).
4. Open the site on your phone, sign in, set your location, and save an event.

The website is installable: on iPhone, Share → Add to Home Screen; on Android, the browser offers "Install app".

## 5. Build the phone apps

Do this after the website works. `.env.production` already holds the public settings, so the apps use the real database (without it they would show sample events).

```sh
npm install
npm run cap:sync        # builds the app and copies it into ios/ and android/
npm run cap:ios         # opens Xcode (on a Mac)
npm run cap:android     # opens Android Studio
```

**iPhone (Xcode):** choose your team under Signing & Capabilities, set the version, then Product → Archive → Distribute to App Store Connect.

**Android (Android Studio):** Build → Generate Signed App Bundle. Keep the signing key safe: losing it means you can't update the app. Upload the `.aab` to Play Console.

Raise the version for every upload:
- iPhone: `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION`
- Android: `versionName` and `versionCode` in `android/app/build.gradle`

### Store listings

You need:
- Screenshots (iPhone 6.9" and Android phone).
- A short and a long description.
- Category: Entertainment or Lifestyle.
- Your privacy policy web address: `https://YOURDOMAIN/privacy`.
- A support email.

**Reviewers:** give Apple and Google a test email address you can read, so they can sign in with a code. Mention that browsing works without signing in.

**Privacy answers.** These are suggestions; check them against your final setup.

| Data | Collected? | Linked to the person? | Why |
|---|---|---|---|
| Email address | Yes | Yes | Account |
| Name, username, Instagram username (optional) | Yes | Yes | Account, friends |
| Location (precise and approximate) | Sent to find nearby events and name the area, **not stored** | No | App functionality |
| Saved events, friends | Yes | Yes | App functionality |
| Organizer listings | Yes | Yes | App functionality |

- No tracking, no ads, nothing sold.
- People can delete their account in the app (Account → Delete account), which both stores require.

## 6. Running it after launch

- **Verify organizers:**
  - Supabase → Table Editor → `organizers`.
  - Each new row shows how they asked to be verified (`verification_method`, `verification_note`).
  - Check them yourself, then set `verified` to true. They can list events before that; the badge only appears once verified.
- **Reports:** check the `reports` table daily at first. To remove a listing, set its `status` to `draft`. To ban someone, delete their user under Authentication.
- **Claims:** if a venue wants to manage an imported Ticketmaster listing, set that event's `organizer_id` to their organizer row. Future imports then leave it alone.
- **Backups:** on Supabase Pro, daily backups are automatic.

## What isn't built yet (and why)

- **Alerts when a saved event changes or is cancelled.** These need push notifications from a server. Reminders before events do work, scheduled on the phone itself. On the website people use "Add to calendar".
- **Eventbrite imports.** Eventbrite no longer offers a public event search. Organizers there can upload a spreadsheet instead (Organizer dashboard → Upload a spreadsheet; the template is one tap away).
- **Automatic organizer verification** (sending codes by email or phone). For now the team checks by hand, as above.
- **Sports and film listings.** These aren't app categories yet, so Ticketmaster imports skip them.
- **Finding friends from contacts.** Friends are added by username or invite link.

## Automatic listings

- **Concerts and big shows:** Ticketmaster, once `TICKETMASTER_API_KEY` is set (section 3).
- **Galleries, markets, small venues:** `src/data/losAngeles.ts`. Whenever that file changes on `main`, GitHub loads it into the live database (`.github/workflows/listings.yml`).
  1. Run `supabase/migrations/20270106000000_listing_loader.sql` in the Supabase SQL editor, then `select new_listing_key();`
  2. Save the key it shows as a GitHub secret named `LISTINGS_KEY` (Settings → Secrets and variables → Actions). Running `new_listing_key()` again turns the old key off.
- The loader never changes a claimed listing, and never puts back one you deleted. To take a listing down, set its `status` to `draft` in Supabase, or add its id to `LA_REMOVED`.

## Los Angeles launch listings

The website preview already shows real LA events. To put them in the live database and invite their organizers to claim them, follow [outreach/README.md](outreach/README.md). Claim links only work on the live app, not on the free GitHub Pages preview.
