# Passwordless authentication

## Decision

Use Supabase Auth email magic links. Do not implement password signup, password
sign-in, or password reset.

## Context

The product needs real, persistent user authentication. Email magic links reduce
password handling and provide the selected sign-in experience.

## Contract owner and consumers

The auth feature owns the sign-in form, sent-link state, callback, session
handling, and redirects. Protected routes consume the authenticated session.

## Alternatives considered

- Email and password flows: rejected for this product because they add password
  handling and reset work without improving the selected user experience.

## Consequences

Production email delivery uses Resend SMTP. The product requirements intentionally
deviate from the starter password-flow requirement. Authentication work remains
sensitive and needs plan approval and human pull-request review.
