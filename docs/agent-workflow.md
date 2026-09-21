# Agent Engineering Workflow

This document defines how people, Codex, GitHub, Vercel, and Storybook work on this project. It uses bounded feature work so an agent can prove product behavior before production integration.

## Core Rule

One implementation task uses one branch, one Codex task, one pull request, and the review surfaces required by its change.

GitHub is the source of truth for task status, review, and workflow measurements.

## Task Lifecycle

Create a GitHub issue, start one Codex task in a local worktree, and use one branch and pull request for the scoped work. The task must finish its lifecycle state before it moves to the next state.

| State | Owns | Required exit evidence |
| --- | --- | --- |
| Feature foundation | Domain rules, contracts, adapters, migrations, and focused behavior checks | Focused unit, adapter, migration, or contract evidence |
| Feature UI | Isolated feature views, named UI states, fixture adapters, and component interactions | Fixture-backed stories and interaction proofs |
| Product surface | Screen composition, layout, and client state that coordinates existing features | Fixture-backed screen stories, named screen states, and cross-feature interaction proofs |
| Integration | Authentication and route wiring, production adapters/actions, and complete flows | Real-browser end-to-end coverage for each changed journey |
| Review and merge | CI evidence, adversarial review, and owner review | Required CI passes and owner squash merge |

For product UI work, start Storybook from the task worktree on a verified, unused local port. Give the owner direct localhost links to the changed stories and wait for approval before opening the pull request. Resolve failing required CI checks. Do not manually repeat a successful commit hook or full CI suite by default.

## Base-Branch Preflight

Before an agent creates a task branch or worktree, it must:

1. Set a GitHub token in the local Codex environment. Never store it in the repository.
2. Run `gh auth status` in the worktree setup script. Stop initialization if GitHub authentication is unavailable.
3. Fetch the target base branch from `origin`.
4. Verify the fetched `origin/<base>` commit is the intended remote base.
5. Create the branch and worktree from that fetched remote ref.

For a pull request that uses a hosted preview build, also verify that the configured project root contains the expected `package.json` and framework dependency. This prevents a stale local ref or incorrect root directory from producing a preview that does not represent the intended application.

## Task Context Package

Every implementation issue must state:

- Problem
- Scope and exclusions
- Acceptance criteria
- Sensitivity: standard or sensitive
- Named feature boundary
- Input and output contract
- Feature states
- Screen states, when the work changes a product screen
- End-to-end journeys, when the work is integration
- Test plan

The task context package is the working context for the agent. It must be sufficient to implement and verify the task without loading unrelated feature code or starting the full application.

## Feature-Boundary Workflow

Each feature is a black box with independently testable rules and a clear contract.

- Keep domain rules pure and test them without UI, network, database, or authentication setup.
- Give UI code a feature contract. UI code must not call transport or database code directly.
- Use fixture-backed fakes of feature contracts in focused tests.
- Connect production adapters only in the application composition layer.
- Keep transport mechanics small and shared only when they are technical concerns, such as authenticated requests or retries.
- Do not create a shared business API module only because two features use one route. Share a business contract only when its meaning, permissions, errors, and owner are the same.

When a task changes a product screen or crosses feature boundaries, name one product-surface owner in the issue. When it requires production wiring, name one integration owner. Split independent work into separate issues when possible.

### Product-Surface Boundary

Product-surface work composes existing feature contracts and coordinates client UI state. It owns screen layout decisions and interactions that span features. It must use fixtures in Storybook and must not import route, Server Action, Supabase, or database code.

Integration consumes the completed product surface unchanged except for its production dependencies. It must not add presentation, layout, feature-local state, shared UI refactors, or screen stories.

## Agent Boundaries

- Use local Codex worktrees for normal implementation tasks.
- An agent must not merge a pull request, deploy to production, change secrets, or access production data.
- Every pull request needs human review before merge.

### Sensitive Tasks

Mark a task as **sensitive** when it changes authentication, database migrations, permissions, billing, deployment configuration, secrets, or production data.

A sensitive task needs a human-approved plan before implementation and normal human pull-request approval before merge.

## Checks

The pre-commit hook is the static commit-time gate. It formats staged source files, runs Oxlint with warnings denied, and runs the TypeScript type check. Fix a hook failure before committing. After a successful commit, do not manually repeat formatting, lint, or type checks.

Run a focused behavior check during implementation when a change affects domain rules, a contract, a migration, an interaction, or a Storybook state. This can be one focused unit, integration, migration, or Storybook test.

GitHub Actions is the full-suite gate after the pull request opens. It is the default authority for the full formatter, tests, builds, and Storybook checks. Run a full suite locally only when a CI, dependency, build, or migration change needs local diagnosis, or when CI fails.

After the application stack is selected, GitHub Actions must run these required checks:

- Format or lint
- Type check
- Unit and integration tests
- Production build
- Storybook tests
- Storybook accessibility checks

Do not add a generic CI workflow before the application framework and package scripts exist.

## Review Surfaces

- Local Storybook is the primary human review surface for product UI, shared UI components, shared layouts, and feature views. Before starting it, check that the selected port has no listener. If it is in use, do not stop or reuse the process; select another port. Start it from the task worktree with `pnpm exec storybook dev --ci --port <available-port>`, retain its process ID, and verify that its story index includes each changed story ID before providing direct links such as `http://localhost:<available-port>/?path=/story/<story-id>`. Stop only the process started by the current task after review.
- Hosted Chromatic Storybook is automated visual evidence for relevant pull requests and `main` pushes.
- Passing automated end-to-end coverage is the approval evidence for integration-only work. A Vercel Preview is optional diagnostic evidence during this workflow trial; it is not a required manual application-review gate.
- Domain, state, transport, and migration work use focused contract, integration, or migration evidence instead of an application preview.
- Story fixtures must never contain production, personal, or secret data.

GitHub checks provide Chromatic and Vercel links. Do not copy those URLs into pull-request descriptions.

### Dependabot Visual-Test Policy

Dependabot dependency pull requests use normal CI before merge. Chromatic is skipped on Dependabot dependency branches because GitHub Actions does not provide repository secrets to those workflow runs. After a Dependabot pull request merges to `main`, Chromatic runs on the `main` push with TurboSnap enabled. This gives visual coverage without exposing the Chromatic token to Dependabot.

## Vercel Preview Review

Connect this GitHub repository to one Vercel project. Vercel must create a Preview deployment for each pushed task-branch commit. Only `main` deploys to production.

When a Vercel Preview is used to diagnose a pull request with server integration or a complete flow, the human reviewer can check:

- The target integrated route or flow
- Desktop layout
- Mobile layout

GitHub status checks and the Vercel integration show automated evidence. Do not copy those results or Preview URLs into the pull-request description.

## Storybook and Chromatic Contract

Storybook contains reusable UI components, shared layouts, feature views, and product surfaces. Store stories under `src/components/` or `src/features/`. Do not add route stories under `src/app/`.

- A story is a bounded development surface. Use its fixture state and feature contract to implement or verify UI without loading unrelated routes or features.
- Named UI-state stories must render the described state immediately for human review. Use a separate, clearly named interaction-proof story when a user action transitions to a named state. Interaction-proof stories start before the action, use a `play` function to prove the transition, and disable Chromatic snapshots only when their final visual state is already captured by a named UI-state story.
- Every changed product screen has fixture-backed stories for populated, empty or unavailable, pending, recovery or failure, and changed cross-feature states where applicable. It has `play` proofs for screen interactions and state handoffs.
- Unit tests own pure domain rules and feature-contract behavior. Static stories own visual and accessible UI states. Storybook interaction tests own component-level user behavior, including keyboard and focus behavior. End-to-end tests own route wiring, server integration, and complete user flows. Cover the same scenario in more than one layer only when each layer proves a different risk.
- A shared UI component has more than one real consumer, or is an established shared layout.
- Shared UI stories cover important states. Interactive shared UI has interaction tests. All shared stories pass accessibility checks.
- Chromatic runs only for relevant pull-request events and `main` pushes. It does not run on task-branch pushes before a pull request exists. TurboSnap stays enabled.
- Use local Storybook review for product feature UI. Use focused tests for feature contracts, state, and behavior.
- The owner reviews Chromatic results before merging a shared UI change. GitHub Free private repositories cannot enforce this as a merge requirement.

### Integration End-to-End Contract

Each integration issue names every new or materially changed user journey. It adds a real-browser test for each journey. The test covers the main success path and its key recovery path when that behavior is user-visible or crosses the production boundary. Cypress remains the project end-to-end tool, and CI is the authority for its full suite.

### Shared UI Changes

Feature work composes shared UI but does not modify it by default. A shared UI change needs its own issue and pull request. The owner can approve an explicit exception when one feature change must include a shared UI fix. The issue and pull request must name the shared impact and include shared UI coverage.

## Adversarial Review

Run `$adversarial-review` in a separate, clean Codex task after required CI checks pass and before human review. It is read-only and advisory. It checks the pull request against its issue, relevant requirements, architecture, and review rules. It must not edit files, post GitHub comments, change labels, approve, merge, deploy, or access secrets.

## Pull-Request and Main Rules

This project has one human owner. Agents can act through the owner's GitHub account, so GitHub cannot distinguish an agent action from an owner action. A required approval count would not prove an independent review.

Every agent-created implementation change must use its task branch and pull request. The owner reviews the pull request, required checks, and Preview when applicable, completes the review checklist, and performs the squash merge in GitHub. Only the owner may merge.

Do not require an approval count while the owner is the only human collaborator. Reassess this rule when a second human reviewer joins the repository.

### GitHub Free Private Repository Limitation

GitHub Free does not enforce branch protection rules or rulesets for a private repository. Therefore, the task-branch and pull-request-only rule is a documented working rule for the current repository. A local pre-commit hook can reduce accidental direct commits, but it cannot enforce the rule on GitHub.

If the repository becomes public or its GitHub plan changes, protect `main` with pull requests, required checks, squash merge, no force pushes, and no bypass for administrators. Keep the owner review procedure above; do not add a required-approval count unless an independent human reviewer exists.

## Issue Template

Use this format for every implementation issue:

```md
## Problem

## Scope

## Exclusions

## Acceptance criteria

- [ ]

## Sensitivity

Standard / Sensitive

## Feature boundary

## Input and output contract

## Feature states

- [ ]

## Screen states

<!-- Required when the task changes a product screen. -->

- [ ]

## End-to-end journeys

<!-- Required for integration. Name each changed journey and its required recovery path. -->

- [ ]

## Test plan

## Product-surface owner

<!-- Required when the task changes a product screen or coordinates feature UI state. -->

## Integration owner

<!-- Required only when the task has production wiring or end-to-end responsibility. -->
```

## Shared-Contract Decision Record

Create this short record when a shared feature contract is created or changed:

```md
## Decision

## Context

## Contract owner and consumers

## Alternatives considered

## Consequences
```

Store only active decisions that affect more than one feature. Do not create records for local implementation details.

## Workflow Review Checkpoint

The repository workflow at `.github/workflows/workflow-review.yml` runs after a pull request merges to `main`. After every fifth merged pull request, it creates one workflow-review issue.

GitHub Actions must allow the repository `GITHUB_TOKEN` to write issues for this workflow.

The review owner must inspect the five merged pull requests, linked issues, CI results, adversarial-review findings, Storybook or Chromatic evidence, and follow-up defects. The owner records one short decision in the workflow-review issue: a workflow change, an observed pain point, or no change. Then the owner closes the issue. This workflow is a governance check. It is not an application CI check.

Track new automation, CI, Storybook, or agent capabilities in their own GitHub issues. Remove or replace a workflow rule when it no longer applies.
