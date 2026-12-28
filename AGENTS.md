# Skills Learning Tracker

A practice journal: Next.js 16 on Vercel, with Neon for the database and accounts. Live at https://skills-learning-tracker.vercel.app. `README.md` describes the app and where things are. Next.js changed a lot in this version: read the guide in `node_modules/next/dist/docs/` before using one of its APIs.

## Commands

Start by merging `origin/main` if it has moved, then run `npm ci`. That also turns on the check that runs before every push.

| Command | Use it to |
| --- | --- |
| `npm run check` | Lint, check types and run unit tests, in about 10 seconds. Prints only what fails. |
| `npm run check -- --all` | The same, plus the build and the browser tests, in about two minutes. |
| `npm run dev:fake` | Run the app signed in, on http://localhost:3100, with made-up data. Sign in as `demo@example.com` / `practice`. |
| `npm run shots -- /dashboard` | Save pictures of a page on phone and desktop, light and dark, to `shots/`. Look at all four after a visual change. |
| `npm run release` | Merge main in and run every check. `-- --go` also publishes. |

Browser commands need Chromium once: `npx playwright install chromium`.

## Rules

Lint and the tests check many more, and their messages say what to do instead. When a new rule can be checked, add it there (`eslint.config.mjs`, `e2e/`), not here.

- **Pushing to `main` updates the live site.** Work on a branch, and publish only when the owner has said yes to that release. Ask first about the live database (`db/schema.sql` doesn't change it by itself) and security settings, such as Neon's trusted domains (a new preview can't sign in until its domain is there; `dev:fake` can).
- **Every change shows at once.** Forms close immediately and nothing waits for the database; a failed change is taken back and offered for another try. Add new kinds of change through `src/lib/edits.ts` and `src/lib/changes.ts`: a change is plain data, because it is kept in the tab until it is saved and has to survive a reload. Only signing in, signing up and passwords wait for the server.
- **Pages render on the server.** Add `"use client"` only where something needs the browser; `parts.tsx` is for pieces that don't. What the server can't know (time zone, phone or not, open tab, what was on screen last time) comes from cookies (`src/lib/cookies.ts`, read in `visitor.ts`).
- **The loading placeholder is the real layout with masked data.** It shows only when the database takes over 300 ms. To see it, sign up in `dev:fake` with an address that starts with `slow`. Mask only what the person entered.
- **The browser never talks to Neon.** It saves through `src/lib/save.ts` and signs in through `src/lib/auth-actions.ts`. `scripts/fake-neon.mjs` imitates Neon: extend it when the app makes a new kind of request, and try sign-in changes against the real service too.
- **Signing in and out use a full page load.** Next.js keeps pages you leave in memory, and one person's practice must not stay there for the next.
- **The guest demo and the signed-in app share the `Tracker` type.** A change to one needs the other (`src/lib/guest.ts`).
- **Phone and desktop are separate designs** (`mobile-dashboard.tsx`, `desktop-dashboard.tsx`), not one page that shrinks.
- **Before a visual change, read the comment at the top of `src/app/globals.css`.** It says what each color, shadow, tile and button is for.
- **A practice date is the person's own calendar day**, a `YYYY-MM-DD` string. Use `src/lib/dates.ts`.
- **When you catch an error,** call `report(cause, "what the person was doing")`, or `reportOnServer` in server code. Never include what they typed.
- **Changes that are only seen need words** in `src/lib/announce.ts`, and color never carries meaning alone. Add new dialogs to `e2e/accessibility.spec.ts`.
- **A change to an access rule** in `db/schema.sql` needs a case in `db/schema.test.ts`.
- **Copy is plain and short.** No slogans.
- **Keep `README.md` true.** When a change affects a feature, a limitation or a command, update it on the same branch, in short plain words. It is written as the owner, so never present a choice they didn't make as theirs.
