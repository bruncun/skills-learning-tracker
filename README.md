# Skills Learning Tracker

A practice journal for any skill. Log a session in seconds, keep a streak going, and see a year of effort on one calendar.

**[Try the demo](https://skills-learning-tracker.vercel.app/guest)** (no account needed) · [Live site](https://skills-learning-tracker.vercel.app) · Built for the [Frontend Mentor](https://www.frontendmentor.io) Skills Learning Tracker product challenge

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/desktop-dark.webp">
  <img src="docs/images/desktop-light.webp" alt="Desktop dashboard with an 8-day streak, a year-long practice heatmap, skill cards with goal rings, and recent sessions">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/phone-dark.webp">
  <img src="docs/images/phone-light.webp" alt="Three phone screens: the Today tab with the streak, the History tab with a month calendar, and the Log past session sheet">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/skill-dark.webp">
  <img src="docs/images/skill-light.webp" alt="A skill page for Spanish with total practice, streaks, a weekly trend chart, goal progress, and its own heatmap">
</picture>

<sub>Screenshots use sample data.</sub>

## What it does

- **Fast logging.** Pick a skill, tap a preset or type `45`, `1h 30m` or `1.5`, and save. Date and notes are there when you need them.
- **Practice timer.** Start it for a skill and practice. It keeps going if you close the browser, and fills in the log when you finish.
- **Streaks.** One overall and one per skill, with an "at risk" state when you practiced yesterday but not yet today.
- **A year of practice.** A heatmap you can filter by skill on larger screens, and a tappable month calendar on phones.
- **Goals.** Weekly or total hours, shown as a progress ring.
- **A page for each skill.** Totals, streaks, a weekly or monthly trend, progress toward its goal, and its full history.
- **Guest demo.** The real dashboard with sample data, kept in your browser tab. If you sign up from there, any practice you logged comes with you.
- **Private accounts.** Email sign-up, sign-in and password reset. Each person can only read and change their own data.
- **Light and dark themes.** Follow the system setting, or pick one.

## Stack

| Layer | Choice |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 on top of the challenge's design tokens |
| Behavior | Radix UI for dialogs, menus and selects; React DayPicker for the date picker |
| Backend | Neon: Postgres, Auth and Data API, with [row-level security](db/schema.sql) |
| Hosting | Vercel |
| Tests | Vitest and Testing Library, with PGlite (Postgres in memory) for the access rules; GitHub Actions runs them on every push |

## Design notes

Most of the design work came from using the app and fixing what felt off:

- **Phone and desktop have their own layouts.** One responsive page felt like the same design squeezed to fit, so the phone version got tabs, a month calendar and a log button within thumb reach.
- **Logging is a quick pop-up,** so you never leave the dashboard.
- **The loading state matches the page.** The first version was a rough outline and everything shifted when the data arrived. Now the placeholder uses the real layout.
- **Things stay put.** Opening a dialog doesn't push the page sideways, calendars keep the same height every month, and refreshing keeps your place.

## Accessibility and speed

Lighthouse scores for a production build run locally:

| Page | Accessibility | Speed, phone | Speed, desktop |
| --- | --- | --- | --- |
| Landing page | 100 | 99 to 100 | 100 |
| Guest demo | 100 | 94 to 96 | 100 |

Pop-ups, menus and the calendar work with a keyboard, and entrance animations are off if your system asks for reduced motion.

## Known limits

- The signed-in dashboard is slower than the demo because it waits for the database. On a simulated slow phone it takes about 4 seconds to show your data.
- Streaks and totals are worked out in the browser from all of your sessions, which could get slow after years of heavy use.
- Tests cover the calculations, the timer, saving and loading, the forms, and the database access rules. Nothing yet tests a whole visit in a real browser, such as signing up and logging a session.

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
| `npm test` | Runs the tests |
| `npm run lint` | Runs ESLint |
| `npm run typecheck` | Checks the types |
| `npm run build` | Type-checks and builds for production |

## Where things are

```text
src/app/         Pages: landing, sign-in, sign-up, password reset, dashboard, guest demo
src/components/  Dashboards, dialogs, heatmap, calendar, loading placeholder
src/lib/         Data access, guest demo, streaks, timer, trends, dates, durations
db/schema.sql    Tables, access rules and grants
starter/         Design tokens from the challenge
data/            Sample data from the challenge
```

## Credits

Built with [Claude](https://claude.com/claude-code), which wrote the code. Bruno directed the work, tested each version and gave the design feedback.

The brief, design tokens and sample data come from Frontend Mentor.
