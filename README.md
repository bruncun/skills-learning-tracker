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
| Backend | Neon: Postgres, Auth and Data API |
| Hosting | Vercel |
| Tests | Vitest |

## Design decisions

### Phone and desktop are two layouts

The first version was one responsive page, and it felt like a desktop dashboard squeezed onto a phone. The two now have separate components that share the same data and actions.

- **Phone** answers "did I practice today?". It has Today, Skills and History tabs, a log button within thumb reach, and a form that slides up from the bottom. Tapping a skill logs it.
- **Desktop** answers "how am I doing?". The streak, the year, every skill and recent sessions are on one page.

The cost is two views to maintain. Sharing the smaller parts and one [props type](src/components/views.ts) keeps them in step.

### Logging is a pop-up

Logging is what people do most, so it should not cost a page change. The dialog opens on the last skill you practiced, and only the duration has to be filled in. The new session appears on the dashboard immediately. The app then reloads from the database, which confirms the session or removes it and shows an error.

### The streak and the year come first

The dashboard leads with consistency and puts individual skills below it. Someone opening the app mostly wants to know whether the run is still alive, and the heatmap shows that a missed day is small against a whole year.

### The loading state is the real layout

A hand-drawn skeleton kept drifting from the page it stood in for, so content jumped when it arrived. The [placeholder](src/components/skeleton.tsx) now renders the actual dashboard with stand-in data and masks only the parts that depend on yours. It also remembers how many skills you had last time, so its shape is close from the first frame.

### A practice day is a date, not a timestamp

Sessions are stored as calendar days such as `2026-03-19`. "Did I practice on Tuesday?" should not change because you flew somewhere or the clocks went back. [Date arithmetic](src/lib/dates.ts) runs in UTC for the same reason, so daylight saving can't skip a day.

### Access rules live in the database

There is no custom API server. The browser talks to Neon's Data API, and [row-level security](db/schema.sql) limits every query to the signed-in user's rows. A composite foreign key also stops a session from pointing at someone else's skill. Only public URLs are in the client, and there is no secret key to leak.

The plan was Supabase, but its free project limit was already used up. Neon offered the same shape: Postgres, auth, and an API over row-level security.

### Accessibility is part of the components

- The heatmap is a single tab stop. Arrow keys move between days, and each day has a full spoken label with its date, time and skills.
- Color is never the only signal for a day: the same details appear in a tooltip and in the label.
- Radix handles focus trapping and return in dialogs and menus. Deleting asks for confirmation first.
- Entrance and loading animations are off when the system asks for reduced motion.

<!-- GAP (accessibility and speed): add measured results, such as Lighthouse scores, once that pass is done. -->
<!-- GAP (stretch goals): add a decision here only if one involved a real trade-off. -->

## Known limits

- The dashboard loads all of your sessions and works out streaks and totals in the browser. That is simple and quick for a personal journal, but years of heavy use would call for doing the sums in the database.
- Automated tests cover streaks, dates and durations. The screens and the database access rules have no automated tests yet.
- The Neon client libraries are still in beta.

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

The brief, design tokens and sample data come from Frontend Mentor.
