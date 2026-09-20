---
name: start-next-ready-issue
description: Claim and complete the oldest eligible ready implementation issue. Use for one sequential issue at a time.
---

# Start next ready issue

When running in a sandbox, if a command involving host resources, including authentication, credentials, network, OS services, permissions, or paths outside the workspace, exits nonzero, immediately request escalation to rerun the exact command before responding.

Complete at most one issue per invocation. Use the current repository and its existing GitHub CLI authentication. This workflow uses the GitHub CLI authenticated account (`gh auth status`); it does not use a personal access token, repository secret, webhook, or GitHub Action.

## Select an eligible issue

1. Confirm GitHub access before local changes. If access is unavailable, report the reason and stop.
2. List open issues with `agent:ready`, ordered oldest first.
3. Read candidates in that order. Select the first implementation issue. Ignore workflow-review and other non-implementation issues; do not change their labels.

If no eligible issue exists, report that result and stop.

## Claim before implementation

Re-read the selected issue and validate its task-context package: Problem, Scope, Exclusions, Acceptance criteria, Sensitivity, Feature boundary, Input and output contract, Fixture scenarios or reusable UI states, and Test plan. Require an integration owner when the issue changes the application shell or crosses feature boundaries.

If context is incomplete, the issue needs owner input, sensitive work has no recorded human approval, or labels conflict, remove `agent:ready`, add `agent:blocked`, and comment with the reason. Then report the issue number and stop without implementation.

For a valid issue, atomically as GitHub permits:

1. Remove `agent:ready` and add `agent:running`.
2. Comment that the issue is claimed, including the planned branch name.
3. Rename the current Codex task to `#<issue-number> — <issue-title>`.
4. Report the issue number.

If task renaming is unavailable, continue with the issue workflow. Do not rename any other task.

If any claim action conflicts or fails, add `agent:blocked` when permitted, report the reason, and stop. If GitHub access is absent, report that the label could not be set. Never select a second issue as a fallback.

## Isolated delivery

Create one task branch for the claimed issue. Name the branch with the repository convention, `codex/issue-<number>-<short-slug>`. Implement only the issue scope.

Run focused behavior checks for changed domain rules, contracts, migrations, interactions, or shared UI states. Commit normally and do not bypass the pre-commit hook. After a successful commit, do not manually repeat formatting, lint, or type checks. Push commits when a Vercel Preview is useful. Open one pull request that closes the issue when the work is ready for review. GitHub Actions is the full-suite gate. Run its checks locally only to diagnose a failing CI check or when the change affects CI, dependencies, builds, or migrations. Use the repository pull-request template and state the verification evidence. Do not check any human-review, human-verification, approval, or attestation boxes in the pull-request template. Leave those boxes for a human, even when agent checks have passed.

For product UI work, before opening the pull request, start Storybook from the task worktree on an available local port. Before selecting a port, check that it has no listener. If a listener exists, do not stop or reuse it: select another port. Record the Storybook process ID that you start. Verify both that the selected port responds and that its story index contains the changed story ID; a responding localhost port can belong to another agent. Give the owner direct localhost links with the verified port and wait for approval. Stop only the Storybook process that you started after the review. Do not open the pull request before that approval.

Stop after the pull request is open. Do not merge, deploy, alter secrets, access production data, dispatch more work, or work on another issue. If implementation cannot proceed because of a conflict, missing access, failing required owner action, or other blocker, add `agent:blocked`, comment with the reason, report it, and stop.
