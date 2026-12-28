# Skills Learning Tracker, by [Bruno](https://github.com/bruncun)

A practice journal for any skill. Log a session in seconds, keep a streak going, and see a year of effort on one calendar.

**[Try the demo](https://skills-learning-tracker.vercel.app/guest)** (no account needed) · [Live site](https://skills-learning-tracker.vercel.app)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/desktop-dark.webp">
  <img src="docs/images/desktop-light.webp" alt="Desktop dashboard with an 8-day streak, what to practice next, the week in a chart, skills with goal rings, a year-long practice heatmap, and recent sessions">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/phone-dark.webp">
  <img src="docs/images/phone-light.webp" alt="Three phone screens: the Today tab with the streak, what to practice next and the week, the History tab with a month calendar, and the Log past session sheet">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/skill-dark.webp">
  <img src="docs/images/skill-light.webp" alt="A skill page for Spanish with total practice, streaks, a weekly trend chart, goal progress, and its own heatmap">
</picture>

<sub>Screenshots use sample data.</sub>

## Overview

### What it does

- **Fast logging.** Pick a skill, tap a preset or type `45`, `1h 30m` or `1.5`, and save. The note and date are optional.
- **Practice timer.** Start it for a skill and practice. It keeps going if you close the browser, and fills in the log when you finish.
- **Streaks.** One overall and one per skill, with an "at risk" state when you practiced yesterday but not yet today.
- **A year of practice.** A heatmap you can filter by skill on larger screens, and a tappable month calendar on phones.
- **Goals.** Weekly or total hours, shown as a progress ring. After a couple of weeks of practice, a skill without a goal suggests one based on how much you already do.
- **What to practice next.** One suggestion: a streak to keep, a weekly goal that's behind, or the skill that has waited longest.
- **AI practice insights.** A short summary of your week, a habit for each skill with something to try, a nudge when a streak is at risk, a question to answer in your notes, and a word when you reach an hours milestone.
- **A page for each skill.** Totals, streaks, a weekly or monthly trend, progress toward its goal, and its full history.
- **Sharing cards.** Turn your week, your month, a 30 or 100 day streak, or 50 or 100 hours of a skill into a picture to post, in three looks and two shapes.
- **Data export.** Download every session as CSV, or everything as JSON.
- **Guest demo.** The real dashboard with sample data, kept in your browser tab. If you sign up from there, any practice you logged comes with you.
- **Private accounts.** Email sign-up, sign-in and password reset. Each person can only read and change their own data.
- **Small celebrations.** Extending a streak sets off a few sparks, and totals count up to their new value. All of it is off if you or your device ask for reduced motion.
- **Light and dark themes.** Follow the system setting, or pick one.
- **Accessibility settings.** High contrast, larger text, less motion, and keyboard shortcuts you can turn off.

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

**The approach:** A grid of tiles, each about the size of what it holds. Today comes first: the overall streak and what to practice next. Then the week, as a chart and in words, then your skills, and the past year last. Skills scroll sideways and recent sessions scroll down inside their own tiles, so nothing makes the page longer. Skills with a goal get a progress ring.

**Why:** Claude suggested leading with the streak instead of one featured skill, and I agreed. My bigger push was on layout. The first redesign felt like one responsive page, not something designed for each device. Phones now have their own version with tabs and a month calendar. Later, with every feature in, each one had become another full-width row to scroll past, so I asked for a compact grid that uses the space at the top.

### Session logging

**The problem:** Sometimes I practice first and log it afterwards. Other times I want to time it as I go.

**The approach:** One "New session" button offers "Start timer" or "Log past session". Logging is a quick pop-up, so you never leave the dashboard.

**Why:** The timer first sat behind a "Time it instead" link inside the log form. That was a strange way in, because opening the form already meant I'd finished. There was also no way to discard a timer, so that was added too.

### Other design choices

- **Few lines.** Once everything fit on one screen, the outlines, shadows and dark headings made it feel busy. Tiles are now quiet shapes with no lines around them, lifted off the page by the lightest shadow. Darker surfaces and deeper shadows are kept for what you can press or what floats, so they mean something. I also tried filling them with bold color, but then everything competed. So the tiles stay calm and the data brings the energy: the flame, the goal rings, the week's bars and the calendar are in full color. Skills and sessions are the same kind of row, so they look and behave alike.
- **One set of buttons.** They had grown into many shapes and sizes. Now actions are rounded rectangles, choices are pills, and everything in the floating bars is round.
- **One place for a streak at risk.** "Your week" and "Practice next" both warned about it. Now only "Practice next" does, with the buttons to act on it.
- **Floating bars.** Safari on iOS 26 lets a page run behind its own glass controls, and bars stuck to the edges looked clipped there. The navigation, the main button and pop-ups now float inside the page, and the demo notice is part of the top bar instead of a banner.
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

**What it does:** AI writes a short summary of your week that says what the numbers next to it don't, such as how you compare with this point last week. On each skill's page, it points out a habit under the trend chart, with something to try. It encourages you when a streak is at risk, and asks a question above the note field when you log a session. Each skill keeps its question for a week, so you can think about it while you practice. Reaching 50 or 100 hours of a skill gets a message too, with something your history shows about how you got there.

**How it works:**

- The app sends AI your skills, goals, days and times ([`coach.ts`](src/lib/coach.ts)), and says what each insight is for, not how to word it ([`summary.ts`](src/lib/summary.ts)). AI decides what is worth pointing out. Your notes and name are never sent. The providers agree not to train on what they get.
- Text with a number that isn't in your data is dropped, and the app's own words take its place.
- The app also writes a plain version of everything. You see that one when AI fails or has reached its limit, and in the demo, which sends nothing. The hours in a milestone message are counted by the app. AI writes the insight after them ahead of time, once a skill is within 10 hours, so it is there the moment you log.
- I wanted the project to stay free, so it uses an open model on the credit Vercel includes each month. An answer is kept for a day and used again until your practice changes. The database counts requests: 3 a day for each person and 40 for everyone together.
- While AI writes, a placeholder holds its place. The tiles have room for the longest answer the app accepts, so nothing moves when it arrives. Until your practice changes, the same words come with the page for the rest of the day, without a wait.

**What came out of building it:** In an early test with two short notes, the model described a difficulty that wasn't in them. Now it gets days and times instead of notes, and its numbers are checked against them. It can still get something wrong. The sign-up page says that AI writes the insights and what it gets to see. A cache alone also didn't limit cost, because failed requests and requests at the same moment got around it. That is why the database does the counting.

### Accessibility-first

**What it does:** You can do everything from a keyboard, with single keys to log a session, move between skills and open your history. Screen readers hear when a session is logged or deleted, how it changed your streak, and what the timer is doing. The account menu has settings for contrast, text size, motion and shortcuts, and the [accessibility page](https://skills-learning-tracker.vercel.app/accessibility) says what works and how it is tested. The gaps still open are in [`docs/accessibility.md`](docs/accessibility.md).

**How it works:**

- High contrast brings text to 7 to 1 or better (WCAG AAA). High contrast and reduced motion are also on when the system asks for them.
- Sizes are in `rem` and the dashboards respond to their own width, so larger text changes the layout instead of breaking it.
- Color is never the only cue. Goal rings show a percentage, and calendar days have dots for how much you practiced.
- Each day on the calendar reads out its date, time and skills, and a sentence sums up the year. Arrow keys move between days.
- Focus moves to a skill's heading when you open it, and back to its card when you leave.
- Every push is checked with axe in a real browser, in light, dark and high contrast ([`accessibility.spec.ts`](e2e/accessibility.spec.ts)).

### Animations

**What it does:** Logging a session fills the goal ring from where it was, counts up the streak and totals, and lights today's flame. The confirmation draws a checkmark, and extending a streak shows a flame with sparks instead. When a page opens, the calendar lights up in a wave. A skill's or session's round picture grows a little under the pointer, and the row keeps its size, so nothing around it moves.

**How it works:** Mostly CSS, with a small component that counts numbers ([`motion.tsx`](src/components/motion.tsx)) and no animation library. Nothing else on the page shifts while they play, and nothing makes you wait. With reduced motion on, every change is instant.

### Sharing cards and data export

**What it does:** "Share" on the dashboard makes a picture of your latest week or month. Streaks get their own card at 30 and 100 days, and skills at 50 and 100 hours. You see the card first. Then you send it straight to another app, or download it. Browsers that can't share pictures only offer the download. The cards look like the dashboard's tiles. There are light, dark and bold looks, in a square for Instagram (1080 × 1080) and a wide shape for X and LinkedIn (1200 × 675). "Export your data" in the account menu saves a CSV or JSON file.

**How it works:** The browser draws each card on a canvas ([`card-canvas.ts`](src/lib/card-canvas.ts)). What a card says is worked out separately ([`cards.ts`](src/lib/cards.ts)), so that part can be tested without drawing. Nothing is uploaded and there are no public links. Session notes are never on a card.

## Self-assessment

| Category | Rating | Notes |
| --- | --- | --- |
| **Works for real users** | 5/5 | Live, with sign-up, sign-in and password reset all tried on real accounts |
| **Data visualization quality** | 4/5 | Heatmap, goal rings, streaks and trend charts |
| **Design-it-yourself features** | 4/5 | Both changed after real use, and the dashboard suggests what to practice next |
| **Design quality** | 4/5 | Redesigned once, then polished over many rounds |
| **Responsive design** | 4/5 | Separate phone and desktop layouts |
| **Performance** | 4/5 | Fast on desktop and on a simulated slow phone |
| **Accessibility** | 4/5 | 100 in Lighthouse, with settings for contrast, text size and motion. Not yet tried with a real screen reader |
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

The landing page was measured on the live site and the demo on a local production build. On a simulated phone, also on a local production build, the demo scores 97 to 99 for performance and the signed-in dashboard 100.

### Strengths

I'm most proud of how much more productive my AI collaboration workflow has become. I'm also happy with how the core features turned out and wouldn't change them.

### Areas for improvement

- Reach WCAG 2.2 level AA, starting with a pass through the app in VoiceOver. The open items are in [`docs/accessibility.md`](docs/accessibility.md).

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
| `npm run check` | Runs those three together. Also runs before every push |
| `npm run e2e` | Runs the browser tests |
| `npm run dev:fake` | Runs the app signed in, with made-up data and no account |
| `npm run build` | Type-checks and builds for production |

### Where things are

```text
src/app/         Pages: landing, accessibility, sign-in, sign-up, password reset, dashboard, guest demo. Also the routes that save practice
src/components/  Dashboards, dialogs, heatmap, calendar, loading placeholder
src/lib/         Data access, guest demo, streaks, suggestions, AI insights, timer, trends, dates, durations
db/schema.sql    Tables, access rules and grants
data/            Sample data from the challenge
```

## Acknowledgments

Built as a [Frontend Mentor Product Challenge](https://www.frontendmentor.io). The brief, design tokens and sample data come from Frontend Mentor.
