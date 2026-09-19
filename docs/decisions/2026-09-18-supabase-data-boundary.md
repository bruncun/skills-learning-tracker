# Supabase data boundary

## Decision

Supabase Auth is the identity source. The public `user_preferences`, `skills`,
and `practice_sessions` tables are private, user-owned data behind Row Level
Security. The database exposes generated types only to database and production
adapter boundaries.

## Context

The application needs a persistent foundation before authentication and feature
work can safely create or read personal learning data. Sessions use an owner
local calendar date. The database therefore validates dates in the timezone
stored in the owner preferences, with UTC used only before preferences exist.

## Contract owner and consumers

The Supabase data foundation owns this contract. Passwordless authentication,
skills, and dashboard integration consume it. The dashboard integration owns
application composition and maps generated rows to feature contracts.

## Alternatives considered

- Application-only ownership and date checks: rejected because they can be
  bypassed by direct database API calls.
- A session foreign key to only `skills.id`: rejected because it cannot prove
  the referenced skill has the same owner.
- Cached streaks and aggregates: deferred because they are feature concerns.

## Consequences

Skill and session writes include the authenticated owner ID. A composite
foreign key prevents cross-user session writes. Skill and account deletion
cascade to sessions. Guest fixtures stay outside this database boundary.
