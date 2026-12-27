# Skills Learning Tracker

A practice journal for any skill. Log a session in seconds, keep a streak going, and see a year of effort on one calendar.

**[Live site](https://skills-learning-tracker.vercel.app)** · Built for the [Frontend Mentor](https://www.frontendmentor.io) Skills Learning Tracker product challenge

<!-- GAP (guest demo): when /guest is released, link it above as "Try the demo, no account needed". -->

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/desktop-dark.webp">
  <img src="docs/images/desktop-light.webp" alt="Desktop dashboard with an 8-day streak, a year-long practice heatmap, skill cards with goal rings, and recent sessions">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/phone-dark.webp">
  <img src="docs/images/phone-light.webp" alt="Three phone screens: the Today tab with the streak, the History tab with a month calendar, and the Log a session sheet">
</picture>

<sub>Screenshots use sample data.</sub>

## What it does

- **Fast logging.** Pick a skill, tap a preset or type `45`, `1h 30m` or `1.5`, and save. Date and notes are there when you need them.
- **Streaks.** One overall and one per skill, with an "at risk" state when you practiced yesterday but not yet today.
- **A year of practice.** A heatmap you can filter by skill on larger screens, and a tappable month calendar on phones.
- **Goals.** Weekly or total hours, shown as a progress ring.
- **Private accounts.** Email sign-up, sign-in and password reset. Each person can only read and change their own data.
- **Light and dark themes** that follow the system setting.

<!-- GAP (guest demo): add a bullet once /guest is released. -->
<!-- GAP (stretch goals): add a bullet for each stretch goal once it is released. -->

## Stack

| Layer | Choice |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 on top of the challenge's design tokens |
| Behavior | Radix UI for dialogs, menus and selects; React DayPicker for the date picker |
| Backend | Neon: Postgres, Auth and Data API, with [row-level security](db/schema.sql) |
| Hosting | Vercel |
| Tests | Vitest |

## Design notes

Most of the design work came from using the app and fixing what felt off:

- **Phone and desktop have their own layouts.** One responsive page felt like the same design squeezed to fit, so the phone version got tabs, a month calendar and a log button within thumb reach.
- **Logging is a quick pop-up,** so you never leave the dashboard.
- **The loading state matches the page.** The first version was a rough outline and everything shifted when the data arrived. Now the placeholder uses the real layout.
- **Things stay put.** Opening a dialog doesn't push the page sideways, calendars keep the same height every month, and refreshing keeps your place.

<!-- GAP (accessibility and speed): add measured results, such as Lighthouse scores, once that pass is done. -->

## Known limits

- Streaks and totals are worked out in the browser from all of your sessions, which could get slow after years of heavy use.
- Tests cover streaks, dates and durations, but not the screens or the database access rules.

## Run it locally

You need Node.js 22.13 or later in the 22 line, or Node.js 24.

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>. With no configuration, the app uses this project's hosted backend.

To use your own backend:

1. Create a [Neon](https://neon.com) project, then enable Neon Auth and the Data API.
2. Run [`db/schema.sql`](db/schema.sql) once in the Neon SQL editor, then refresh the Data API schema cache.
3. Put both URLs in `.env.local`:

   ```bash
   NEXT_PUBLIC_NEON_AUTH_URL=https://...
   NEXT_PUBLIC_NEON_DATA_API_URL=https://...
   ```

4. When you deploy, add your site's domain to the trusted domains in Neon Auth.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests |
| `npm run lint` | Runs ESLint |
| `npm run build` | Type-checks and builds for production |

## Where things are

```text
src/app/         Pages: landing, sign-in, sign-up, password reset, dashboard
src/components/  Dashboards, dialogs, heatmap, calendar, loading placeholder
src/lib/         Data access, streaks, dates, durations
db/schema.sql    Tables, access rules and grants
starter/         Design tokens from the challenge
data/            Sample data from the challenge
```

<!-- GAP (Bruno): optional "What I learned" section, in your own words. -->

## Credits

Built with [Claude](https://claude.com/claude-code), which wrote the code. Bruno directed the work, tested each version and gave the design feedback.

The brief, design tokens and sample data come from Frontend Mentor.
