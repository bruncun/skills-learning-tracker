# Agent Engineering Workflow

This document defines how people, Codex, GitHub, Vercel, and Storybook work on this project. It uses bounded, black-box feature work so an agent can implement and prove one unit of behavior before application integration.

## Core Rule

One implementation task uses one branch, one Codex task, one pull request, and the review surfaces required by its change.

GitHub is the source of truth for task status, review, and workflow measurements.

## Task Lifecycle

1. Create a GitHub issue with its task context package.
2. Start one Codex task from the issue in a local Git worktree by default.
3. Implement only the scoped work. Run focused behavior checks when the change needs them. Commit normally and do not bypass the pre-commit hook.
4. Push the task branch and open a pull request that closes the issue. GitHub Actions and the applicable review services provide automated evidence and review links.
5. Resolve any failing required CI check. Do not manually repeat a successful commit hook or full CI suite by default.
6. A person reviews the pull request using the review surfaces named in the pull-request description.
7. Merge with squash merge after the required checks and human approval pass.
8. Add the issue-close record, then close the issue.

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
- Fixture scenarios or Storybook states
- Test plan

The task context package is the working context for the agent. It must be sufficient to implement and verify the task without loading unrelated feature code or starting the full application.

## Feature-Boundary Workflow

Each feature is a black box with independently testable rules and a clear contract.

- Keep domain rules pure and test them without UI, network, database, or authentication setup.
- Give UI code a feature contract. UI code must not call transport or database code directly.
- Use fixture-backed fakes of feature contracts in Storybook and focused tests.
- Connect production adapters only in the application composition layer.
- Keep transport mechanics small and shared only when they are technical concerns, such as authenticated requests or retries.
- Do not create a shared business API module only because two features use one route. Share a business contract only when its meaning, permissions, errors, and owner are the same.

When a task changes the application shell or crosses feature boundaries, name one integration owner in the issue. Split independent work into separate issues when possible.

## Agent Boundaries

- Use local Codex worktrees for normal implementation tasks.
- Use cloud Codex tasks only for small, independent tasks that do not need local services or direct product review.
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

- Hosted Chromatic Storybook is the primary human review surface for isolated UI components, feature views, and page states.
- Vercel Preview is required only for route, application-composition, server-integration, or complete-flow changes.
- Domain, state, transport, and migration work use focused contract, integration, or migration evidence instead of an application preview.
- Story fixtures must never contain production, personal, or secret data.

GitHub checks provide Chromatic and Vercel links. Do not copy those URLs into pull-request descriptions.

### Chromatic Bootstrap Exception

The pull request that first adds Chromatic cannot receive a normal UI Review: its base branch has no Chromatic build to compare. The owner reviews its published Storybook and UI Test result directly, then merges it. Chromatic must build `main` after that merge before later UI pull requests use UI Review.

### Dependabot Visual-Test Policy

Dependabot dependency pull requests use normal CI before merge. Chromatic is skipped on Dependabot dependency branches because GitHub Actions does not provide repository secrets to those workflow runs. After a Dependabot pull request merges to `main`, Chromatic runs on the `main` push with TurboSnap enabled. This gives visual coverage without exposing the Chromatic token to Dependabot.

## Vercel Preview Review

Connect this GitHub repository to one Vercel project. Vercel must create a Preview deployment for each pull request. Only `main` deploys to production.

For a pull request that changes a route, application composition, server integration, or a complete flow, the human reviewer must check the Preview deployment for:

- The target route
- The core user flow
- Desktop layout
- Mobile layout

GitHub status checks and the Vercel integration show automated evidence. Do not copy those results or Preview URLs into the pull-request description.

## Storybook Contract

Install Storybook after the application stack is selected.

- Every visible product change needs a focused Storybook development surface unless it affects only global tokens, infrastructure, or full-flow integration.
- A development surface can describe a primitive, reusable component, feature module, or page state.
- Stories use feature fixtures for their important states.
- Components and feature views with behavior need interaction tests.
- Stories must pass Storybook accessibility checks.
- Use Chromatic-hosted Storybook for isolated component, feature, and page-state review.
- Use Vercel Previews for routes, application composition, server integration, and full application flows.
- The owner reviews Chromatic results before merging UI work. GitHub Free private repositories cannot enforce this as a merge requirement.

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

## Fixture scenarios or Storybook states

- [ ]

## Test plan

## Integration owner

<!-- Required only when the task changes the app shell or crosses feature boundaries. -->

## Workflow record

- Task started:
- First PR opened:
- Merged:
- Rework count:
- Escaped defect: None / link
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

Complete the workflow record when the issue closes. Review the available records after every five merged pull requests.

## Workflow Review Checkpoint

The repository workflow at `.github/workflows/workflow-review.yml` runs after a pull request merges to `main`. After every fifth merged pull request, it creates one workflow-review issue.

GitHub Actions must allow the repository `GITHUB_TOKEN` to write issues for this workflow.

The review owner must inspect the five workflow records, decide whether to change the workflow, record any decision, and close the workflow-review issue. This workflow is a governance check. It is not an application CI check.

Track new automation, CI, Storybook, or agent capabilities in their own GitHub issues. Remove or replace a workflow rule when it no longer applies.
