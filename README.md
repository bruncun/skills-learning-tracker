# Skills Learning Tracker, by [Bruno](https://github.com/bruncun)

A practice journal for any skill. Log a session in seconds, keep a streak going, and see a year of effort on one calendar.

**[Try the demo](https://skills-learning-tracker.vercel.app/guest)** (no account needed) · [Live site](https://skills-learning-tracker.vercel.app)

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

## Overview

### What it does

- **Fast logging.** Pick a skill, tap a preset or type `45`, `1h 30m` or `1.5`, and save. Date and notes are there when you need them.
- **Practice timer.** Start it for a skill and practice. It keeps going if you close the browser, and fills in the log when you finish.
- **Streaks.** One overall and one per skill, with an "at risk" state when you practiced yesterday but not yet today.
- **A year of practice.** A heatmap you can filter by skill on larger screens, and a tappable month calendar on phones.
- **Goals.** Weekly or total hours, shown as a progress ring.
- **What to practice next.** One suggestion: a streak to keep, a weekly goal that's behind, or the skill that has waited longest.
- **Practice insights.** A few sentences about your week: how often you practiced, what got the most time, and which streak is at risk. Below that, one habit from the last four weeks with something to try. AI can write them from your notes too, if you turn it on.
- **A coach along the way.** After you log a session, the app asks a question about it, such as "What's one thing you learned in this Spanish session?" It also suggests what to practice next, says when you are one session from your longest streak, and celebrates milestones such as 50 hours of a skill.
- **A page for each skill.** Totals, streaks, a weekly or monthly trend, progress toward its goal, and its full history.
- **Sharing cards.** Turn a week, a month, a streak or an hours milestone into a picture to post, in three looks and two shapes.
- **Data export.** Download every session as CSV, or everything as JSON.
- **Guest demo.** The real dashboard with sample data, kept in your browser tab. If you sign up from there, any practice you logged comes with you.
- **Private accounts.** Email sign-up, sign-in and password reset. Each person can only read and change their own data.
- **Small celebrations.** Extending a streak or reaching a goal sets off a few sparks, and totals count up to their new value. All of it is off if your device asks for reduced motion.
- **Light and dark themes.** Follow the system setting, or pick one.

### Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| Rendering | Pages come from the server. The dashboard and the demo arrive already filled in |
| Database | Neon Postgres through its Data API, with [row-level security](db/schema.sql) |
| Authentication | Neon Auth |
| AI summaries | GPT-OSS 120B through Vercel AI Gateway |
| Hosting | Vercel |
| Styling | Tailwind CSS 4 on top of the challenge's design tokens |
| Other | Radix UI, React DayPicker, Vitest, Testing Library, PGlite for testing the access rules, Playwright, GitHub Actions, Sentry for error reports |

## Design decisions

Claude wrote the code and suggested many of the starting points. These are the calls I made or agreed to while using the app.

### Dashboard and progress visualization

**The problem:** Show at a glance whether I'm keeping up, without digging through skills one by one.

**The approach:** The overall streak and a year-long heatmap sit at the top, with skill cards and recent sessions below. Skills with a goal get a progress ring.

**Why:** Claude suggested leading with the streak instead of one featured skill, and I agreed. My bigger push was on layout. The first redesign felt like one responsive page, not something designed for each device. Phones now have their own version with tabs and a month calendar.

### Session logging

**The problem:** Sometimes I practice first and log it afterwards. Other times I want to time it as I go.

**The approach:** One "New session" button offers "Start timer" or "Log past session". Logging is a quick pop-up, so you never leave the dashboard.

**Why:** The timer first sat behind a "Time it instead" link inside the log form. That was a strange way in, because opening the form already meant I'd finished. There was also no way to discard a timer, so that was added too.

### Other design choices

- **The loading state matches the page.** The first version was a rough outline and everything shifted when the data arrived. Now the placeholder uses the real layout, including the tab you were on.
- **Things stay put.** Opening a dialog doesn't push the page sideways, calendars keep the same height every month, and refreshing keeps your place.
- **Nothing waits on the database.** Every change shows right away. If one doesn't save, it's taken back and you can try again. An earlier version held the form open with "Saving…", and that felt worse.
- **Quiet empty days.** Days without practice are plain numbers on the phone calendar, so the days you practiced stand out.
- **Plain words.** The first landing page copy sounded generic, so it was rewritten to sound like a person.

## Development journey

### Initial approach vs. final

The plan had four steps: accounts and a first deploy, core tracking, the demo and landing page, then finishing touches. That order held, but design took far more rounds than planned. The first working version did everything it should and didn't look good, so the whole interface was redesigned.

This also replaced an earlier version of the app, which is kept on the [`archive/v1`](https://github.com/bruncun/skills-learning-tracker/tree/archive/v1) branch.

### Decisions reconsidered

- **Database:** The plan was Supabase, but my free projects there were used up, so the app runs on Neon. I considered paying for Supabase and stayed with Neon.
- **One responsive layout:** Replaced by separate phone and desktop layouts.
- **"Log session" as the main button:** Replaced by "New session" once the timer existed.

### What surprised me

How fast it went, and that the codebase still came out clean. I was also surprised by how little testing it took to keep iterating when only agents were writing the code.

### Session breakdown

The initial app took about 4 hours, with several pieces going at the same time towards the end.

| Stage | Focus | What got done |
| --- | --- | --- |
| 1 | Foundation | Database, accounts and the first live version |
| 2 | Core tracking | Skills, goals, logging, streaks and the heatmap |
| 3 | Redesign | New look, phone layout, loading states and many small fixes |
| 4 | Demo and landing page | Guest demo with sample data, and a landing page that links to it |
| 5 | Extras | Practice timer, skill pages and a theme switch |
| 6 | Quality | Accessibility, speed, wider tests, automatic checks and error monitoring |

## AI collaboration reflection

### How I used AI

This project was a chance to try out Claude projects, where one Claude coordinates the work and hands pieces to others that run at the same time. It made multitasking dramatically easier and improved my productivity immensely.

I took an outside-in approach and stayed out of the loop as much as possible. Claude wrote all of the code. I worked with the coordinating agent on what to build, then verified and QAed the app in the browser before anything went live.

### What worked well

- **Working in parallel.** Once the basics were live, the demo, extras and accessibility work ran side by side on separate branches.
- **Trying a real preview every time.** My notes came from using the app, not from reading code.
- **Screenshots with a few words.** "Touching" or "widows" next to a picture was enough to get a fix.

### What I learned

To be more trusting of the implementation.

### Where I pushed back

- The first interface worked, but I said it left a lot to be desired.
- The loading placeholder took several rounds of naming exactly what still moved.
- The landing page copy and the first draft of this README both sounded like AI.
- The timer was in the wrong place.
- A form that waits while it saves was a step backwards.

## Differentiators

### AI insights

**What it does:** AI writes about your week, points out a habit with something to try, and prepares a question about each skill for after your next session.

**How it works:**

- The app works out every number, streak and milestone itself ([`coach.ts`](src/lib/coach.ts)). AI gets those facts with your recent notes, and is told not to add numbers of its own ([`summary.ts`](src/lib/summary.ts)). It can still get something wrong, and the page says so.
- The app also writes a plain version of everything. You see that one when AI is off, fails or has reached its limit, so the page never has a hole in it.
- It is off until you turn it on. After that it writes when you open the dashboard, and again when you ask. Your notes go only to providers that agree not to train on them. The demo shows a ready-made example and sends nothing.
- I wanted the project to stay free, so it uses an open model on the credit Vercel includes each month. An answer is kept for a day and used again until your practice changes. The database counts requests: 3 a day for each person and 40 for everyone together.
- While AI writes, the panel holds its place, so little moves when the text arrives.

**What came out of building it:** In a test with two short notes, the model described a difficulty that wasn't in them. Now it may only name one you wrote about. A cache alone also didn't limit cost, because failed requests and requests at the same moment got around it. That is why the database does the counting.

### Animations

Movement answers something you did. Logging a session fills the goal ring, counts up the totals and lights today's flame, and a streak or goal gets sparks and a message. Rings and trend bars fill once when a page opens. None of it moves the layout or makes you wait, and it adds no animation library.

### Sharing cards and data export

**What it does:** "Share" on the dashboard makes a picture of a week, a month, a streak or a milestone such as 50 hours of one skill. You see it before you download it. There are light, dark and bold looks, in a square for Instagram (1080 × 1080) and a wide shape for X and LinkedIn (1200 × 675). "Export your data" in the account menu saves a CSV or JSON file.

**How it works:** The browser draws each card on a canvas ([`card-canvas.ts`](src/lib/card-canvas.ts)). What a card says is worked out separately ([`cards.ts`](src/lib/cards.ts)), so that part can be tested without drawing. Nothing is uploaded and there are no public links. A picture leaves the device only when you share it, and session notes are never on it.

## Self-assessment

| Category | Rating | Notes |
| --- | --- | --- |
| **Works for real users** | 5/5 | Live, with sign-up, sign-in and password reset all tried on real accounts |
| **Data visualization quality** | 4/5 | Heatmap, goal rings, streaks and trend charts |
| **Design-it-yourself features** | 4/5 | Both changed after real use, and the dashboard suggests what to practice next |
| **Design quality** | 4/5 | Redesigned once, then polished over many rounds |
| **Responsive design** | 4/5 | Separate phone and desktop layouts |
| **Performance** | 4/5 | Fast on desktop and on a simulated slow phone |
| **Accessibility** | 4/5 | 100 in Lighthouse, but no skip link, and the desktop heatmap squares are small |
| **Edge case handling** | 4/5 | Empty, loading and error states, and failed saves can be tried again. Unsaved changes survive a reload, but not closing the tab |
| **Code quality** | 4/5 | Checked and tested on every push, including full visits in a browser |
| **Landing page** | 4/5 | Shows the app and links straight to the demo |
| **Guest experience** | 5/5 | The real dashboard with sample data, one click away |

### Lighthouse scores

Desktop scores, measured on December 27, 2026:

| Category | Landing page | Guest demo |
| --- | --- | --- |
| Performance | 100 | 100 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |

The landing page was measured on the live site and the demo on a local production build. On a simulated phone, the demo scores 94 to 96 for performance.

### Strengths

I'm most proud of how much more productive my AI collaboration workflow has become. I'm also happy with how the core features turned out and wouldn't change them.

### Areas for improvement

- Add a skip link, a text summary of the heatmap, and bigger heatmap squares on desktop.

## Known limitations

- Changes that haven't saved yet survive a reload or signing in again, but not closing the tab. The browser warns you first.
- The dashboard loads all of your sessions, not a summary. On a simulated slow phone, a local build showed 3,000 of them in about a second and could be used after two.
- Everyone together can ask for 40 AI summaries a day, and they stop until the next month if the free credit runs out. The rest of the app keeps working.
- The browser tests use a stand-in for Neon, so signing in against the real service is checked by hand.

## Running locally

You need Node.js 22.13 or later in the 22 line, or Node.js 24.

```bash
git clone https://github.com/bruncun/skills-learning-tracker
cd skills-learning-tracker
npm install
npm run dev
```

Then open <http://localhost:3000>. With no configuration, the app uses this project's hosted backend.

To use your own backend:

1. Create a [Neon](https://neon.com) project, then enable Neon Auth and the Data API.
2. Run [`db/schema.sql`](db/schema.sql) once in the Neon SQL editor, then refresh the Data API schema cache.
3. Put both URLs from the table below in `.env.local`.
4. When you deploy, add your site's domain to the trusted domains in Neon Auth.

### Environment variables

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_NEON_AUTH_URL` | Your Neon Auth address. Optional: defaults to this project's. |
| `NEXT_PUBLIC_NEON_DATA_API_URL` | Your Neon Data API address. Optional: defaults to this project's. |
| `NEXT_PUBLIC_SENTRY_DSN` | Where error reports go. Only used on Vercel. Optional: defaults to this project's. |
| `AI_GATEWAY_API_KEY` | A key for Vercel's AI Gateway, for summaries. Not needed on Vercel. Without it, everything else works. |

Only the AI Gateway key is a secret. The database's own rules protect the data.

### Commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run lint` | Runs ESLint |
| `npm run typecheck` | Checks the types |
| `npm run check` | Runs those three together |
| `npm run e2e` | Runs the browser tests |
| `npm run dev:fake` | Runs the app signed in, with made-up data and no account |
| `npm run build` | Type-checks and builds for production |

### Where things are

```text
src/app/         Pages: landing, sign-in, sign-up, password reset, dashboard, guest demo. Also the routes that save practice
src/components/  Dashboards, dialogs, heatmap, calendar, loading placeholder
src/lib/         Data access, guest demo, streaks, suggestions, insights, timer, trends, dates, durations
db/schema.sql    Tables, access rules and grants
data/            Sample data from the challenge
```

## Acknowledgments

Built as a [Frontend Mentor Product Challenge](https://www.frontendmentor.io). The brief, design tokens and sample data come from Frontend Mentor.
