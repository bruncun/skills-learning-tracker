# Runtime validation

## Decision

Use Zod for runtime validation at feature input and contract boundaries. Each
feature owns its schemas and maps validation failures to its contract result.

## Context

TypeScript types do not validate form input, server action input, or adapter
responses at runtime. The skills feature already uses Zod for its input contract.

## Contract owner and consumers

The feature that owns an input or contract owns its Zod schema. UI views, Server
Actions, and adapters consume the feature contract. Shared schemas need a separate
shared-contract decision.

## Alternatives considered

- Feature-specific custom validators: rejected because they duplicate schema,
  type, and error-mapping work.
- Global schema module: rejected because feature validation rules do not share one
  owner by default.

## Consequences

Add or change schemas with the owning feature. Keep database-generated types at
database and production-adapter boundaries. Test valid input, invalid input, and
the mapped contract failure for each changed schema.
