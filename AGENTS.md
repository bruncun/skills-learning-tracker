# Skills Learning Tracker

A practice journal: Next.js on Vercel, with Neon for the database and accounts. Live at https://skills-learning-tracker.vercel.app. `README.md` describes the app and where things are.

## Commands

| Command | Use it to |
| --- | --- |
| `npm run check` | Lint, check types and run unit tests together. Prints only what fails. |
| `npm run check -- --all` | The same, plus the build and the browser tests. |
| `npx vitest related --run <files>` | Run only the tests your change touches. |
| `npm run dev:fake` | Run the app signed in, on http://localhost:3100, with made-up data. Sign in as `demo@example.com` / `practice`. |
| `npm run shots -- /dashboard` | Save pictures of a page on phone and desktop, light and dark, to `shots/`. Look at all four after a visual change. |
| `npm run e2e` | Browser tests against the made-up data. |
| `npm run release` | Merge main in and run every check. `-- --go` also publishes. |

Browser commands need Chromium once: `npx playwright install chromium`.

## Rules

- **Pushing to `main` updates the live site.** Work on a branch, and publish only when the owner has said yes to that release. Ask first about security settings too, such as Neon's trusted domains.
- **Every change shows at once.** Forms close immediately and nothing waits for the database; a failed change is taken back and offered for another try. Add new kinds of change through `src/lib/edits.ts` and `src/lib/changes.ts`: a change is plain data, because it is kept in the tab until it is saved and has to survive a reload. Only signing in, signing up and passwords wait for the server.
- **Pages render on the server.** `/dashboard` waits up to 300 ms for the practice and goes out complete. Only when the database is slower does a placeholder go first. To see it, sign up in `dev:fake` with an address that starts with `slow`. `/guest` sends the sample data, or the placeholder once someone has changed it. Add `"use client"` only where something needs the browser; `parts.tsx` is for pieces that don't. What the server can't know (time zone, phone or not, open tab, what was on screen last time) comes from cookies (`src/lib/cookies.ts`, read in `visitor.ts`).
- **Only the server talks to Neon** (`src/lib/neon-server.ts`). The browser saves through `src/lib/save.ts`, and signs in through `src/lib/auth-actions.ts`.
- **Signing in and out use a full page load.** Next.js keeps pages you leave in memory, and one person's practice must not stay there for the next.
- **Don't lazy-load parts of the dashboard.** While one loads, React replaces the whole page with the nearest fallback.
- **The guest demo and the signed-in app share the `Tracker` type.** A change to one needs the other (`src/lib/guest.ts`).
- **The loading placeholder is the real layout with masked data.** After a layout change, check that nothing moves when the data arrives. Mask only what the user entered.
- **Phone and desktop are separate designs** (`mobile-dashboard.tsx`, `desktop-dashboard.tsx`), not one page that shrinks.
- **Dashboards are a grid of tiles.** Size a tile to its usual content, and don't add full-width rows. The order is today, this week, then the year, and it fits a 1440 by 800 window. Nothing grows the page: skills scroll sideways in `SkillScroller`, other long lists go in `ScrollTile`. Tiles have no outline or dividers. Tiles are calm and the data has the energy: full color is for what shows practice (rings, bars, days, the calendar, flames), and for the one main button. Only the first three are `tinted`, the tiles about now: the streak in amber, the next skill in its own color, the week in the calendar's green. The rest are plain. What stands behind data, like last week's bars, is a pale shade of its tile. A list item is a `ROW`, the same for skills and sessions: the tile's color, a soft fill when pointed at, and it never changes size.
- **Each design token has one job.** Surfaces: `bg-primary` is the page, `surface` a tile, `rest` something to press (and a row under the pointer), `pointed` a button under the pointer, `accent-subtle` what is chosen. Shadows are height: `sm` for tiles, `md` for menus, bars and raised buttons, `lg` for dialogs and messages. Colors: `accent` acts, `streak`, `success`, `warning` and `error` only mean what they say, and a skill's color is for its data and its letter (`initial`). Tile headings are `text-lg font-medium` and key numbers are bold, so the numbers lead. Buttons and fields use `rounded-md`. Only fields and chosen options have an outline. Line a button up by its edge, not its text: give it a fill rather than a negative margin.
- **Buttons come from one set** (`btn` in `globals.css`); don't restyle one where it is used. `btn-primary` is the one main action, `btn-quiet` every other, `btn-bare` for icons that repeat on tiles, `btn-delete` to ask about a delete and `btn-danger` to confirm it. Add `btn-sm` inside tiles, `btn-lg` for a form's last step, `btn-icon` for an icon alone. The shape says what it is: actions are rounded rectangles, choices (`chip`) are pills, and everything in the floating bars is round (`btn-pill`).
- **Keep room for what arrives later.** AI's words are cut to `ROOM` (`summary.ts`), and their tiles are as tall as that needs. Change both together.
- **Nothing fixed touches a screen edge.** iOS 26 Safari clips it and colors its own bars from it. Use `dock` and `glass` (`globals.css`), and keep the top of a phone page plain.
- **A practice date is the person's own calendar day**, a `YYYY-MM-DD` string. Use `src/lib/dates.ts`.
- **When you catch an error,** call `report(cause, "what the person was doing")`, or `reportOnServer` in server code. Never include what they typed.
- **Access rules live in `db/schema.sql`.** Changing the file does not change the live database: that needs its own step and the owner's yes. Add a case to `db/schema.test.ts`.
- **`scripts/fake-neon.mjs` imitates Neon.** Extend it when the app makes a new kind of request, and try sign-in changes against the real service as well.
- **Every page uses `Main`** from `parts.tsx`, so the skip link has somewhere to go. Size in rem and lay out dashboards with container widths (`@min-[60rem]:`), so larger text fits. Colors need a high contrast value too (`globals.css`), and never carry meaning alone. Gate movement on `motion-safe:`, `:root[data-motion="full"]` or `isStill()`, not the media query, because people can choose. Changes that are only seen need words in `src/lib/announce.ts`. `e2e/accessibility.spec.ts` checks all of this; add new pages and dialogs to it.
- **Copy is plain and short.** No slogans.
- **Keep `README.md` true.** When a change affects a feature, a limitation or a command, update it on the same branch, in short plain words. It is written as the owner, so never present a choice they didn't make as theirs.

## Branches

Keep branch names to 14 characters, or Vercel's preview address gets cut off. Sign-in fails on a new preview until its domain is trusted in Neon; use `npm run dev:fake` instead.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
