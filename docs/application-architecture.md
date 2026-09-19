# Application Architecture Brief

## Purpose and source hierarchy

This brief defines application seams that later feature plans must respect. It is
not a product specification, implementation issue, or delivery-status record.

- `spec/` defines product requirements and the selected technology.
- `guidance/` defines visual and accessibility requirements.
- `docs/agent-workflow.md` defines delivery, testing, review, and shared-contract
  decision records.
- This brief defines the application-specific decisions that cross feature
  boundaries.

## Identity and guest boundary

- The active [passwordless authentication decision](./decisions/2026-09-19-passwordless-auth.md)
  defines the email magic-link flow. The application has no password signup,
  password sign-in, or password-reset flow.
- Authenticated users have real, private, persistent data.
- Guest mode uses supplied sample data through a browser-memory feature adapter.
  Guest data never reaches Supabase and ends with the browser session.
- Secrets, Supabase service-role keys, vendor project IDs, and personal data never
  enter source control.

## Ownership and route seams

`app/` owns routes, layouts, metadata, server composition, and Server Action entry
points. It does not own feature domain rules or reusable feature views.

Feature folders own domain rules, models, contracts, adapters, fixtures, tests, and
feature views. Shared UI owns tokens, primitives, layouts, and technical utilities
only after more than one real consumer needs them. UI views call feature contracts;
they do not import Supabase clients or perform database queries.

- Public routes own the landing page and public product information.
- Auth routes own the email form, sent-link state, and magic-link callback.
- Protected application routes own authenticated dashboard composition.
- Feature routes own detail pages, such as skill history.

Protected routes redirect unauthenticated people to the auth flow. Authenticated
people are redirected away from auth entry routes to the application.

## Data and contract boundaries

- Supabase Auth is the identity source.
- The active [Supabase data-boundary decision](./decisions/2026-09-18-supabase-data-boundary.md)
  defines the database ownership, timezone, generated-type, and cascade rules.
- The active [runtime validation decision](./decisions/2026-09-19-runtime-validation.md)
  defines feature-owned Zod schemas at input and contract boundaries.
- Skills, practice sessions, and user preferences belong to one authenticated user.
- Row Level Security is the permission boundary for every user-owned table.
- A skill deletion removes its associated practice sessions.
- Supabase generated types stay at database and production-adapter boundaries.
  Feature models map them to stable feature contracts when needed.
- Domain rules are pure. Feature contracts make success, validation, and recoverable
  failure states explicit. Fixture adapters implement those contracts for focused tests.

## Initial delivery dependency map

The first delivery batch has three waves:

1. Supabase foundation and lean UI foundation may run in parallel.
2. Passwordless auth and fixture-backed skills UI/domain work start after both
   foundation contracts merge.
3. Dashboard integration starts after auth and skills contracts merge. It owns the
   production skills adapter, Server Actions, and dashboard composition.

This map is a temporary dependency guide, not an issue tracker. Remove or replace it
when the first batch no longer needs it.

## Changes to this brief

When a shared application decision changes, add the decision record required by
`docs/agent-workflow.md`, link it from the affected section, and update this brief
to the active decision. Keep feature-local behavior in the owning feature plan.
