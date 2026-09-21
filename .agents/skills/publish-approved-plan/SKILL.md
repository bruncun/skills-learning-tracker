---
name: publish-approved-plan
description: Publish an approved implementation plan from the current planning chat as one GitHub issue with dependency-aware readiness. Use only after the plan is approved.
---

# Publish approved plan

When running in a sandbox, if a command involving host resources, including authentication, credentials, network, OS services, permissions, or paths outside the workspace, exits nonzero, immediately request escalation to rerun the exact command before responding.

Use this skill only in the planning chat that contains the user's approved plan. Do not infer approval from a draft, discussion, or an implementation request.

## Validate before mutation

Extract the proposed task context and confirm that it contains all of these non-empty fields:

- Problem
- Scope
- Exclusions
- Acceptance criteria
- Sensitivity (`Standard` or `Sensitive`)
- Feature boundary
- Input and output contract
- Fixture scenarios or Storybook states
- Test plan
- Implementation dependencies (`None` or GitHub issue references)
- Issue readiness (`Ready` or `Planned`)

If the work changes the application shell or crosses feature boundaries, it must also name an integration owner. For sensitive work, the approved plan must state the human-approved plan or approval reference.

If any required context is absent, return a compact missing-context report. Do not create or modify an issue.

## Verify dependencies and publish one issue

1. Confirm GitHub CLI access with `gh auth status`. Use its existing authenticated account only. Do not create, request, store, or expose a personal access token, repository secret, webhook, or GitHub Action.
2. Read every declared implementation dependency. Treat a dependency as complete only when its issue is closed by a merged pull request. If a dependency cannot be read or its completion cannot be verified, report the reason and stop without mutation.
3. Determine the label from the current dependency state. Use `agent:ready` only when there are no dependencies or all dependencies are complete. Otherwise use `agent:planned`. The plan's Issue readiness field is planning context; the verified dependency state controls the label.
4. Ensure the required label exists before creating the issue. Create `agent:ready` with a short ready-for-agent description or `agent:planned` with a short waiting-for-dependencies description when needed.
5. Create exactly one issue in the current repository. Use the repository issue template headings and populate them with the approved task context, including dependency references and the verified readiness state.
6. Add the selected label. Return the issue URL, number, and label, then stop. Do not claim the issue, create a worktree, start implementation, or process another plan.

If GitHub access, dependency verification, or label creation fails, report the failure and make no further mutation. Do not create a partial issue.

## Safety boundaries

Keep the issue scope equal to the approved plan. Do not publish secrets, access production data, merge code, deploy, or make any additional repository changes. A sensitive issue is ready for a later agent only when its required human approval is recorded in the issue. Do not add `agent:ready` to an issue with unmet implementation dependencies.
