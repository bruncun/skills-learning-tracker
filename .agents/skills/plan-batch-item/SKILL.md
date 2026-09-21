---
name: plan-batch-item
description: Refine one approved feature-batch item into an issue-ready implementation plan. Use after plan-feature-batch and before publish-approved-plan.
---

# Plan batch item

Use this skill with Plan Mode after a feature batch is approved. Refine one selected item into the complete plan for one implementation issue. Do not create a GitHub issue, branch, or worktree.

## Required context

Require an approved batch plan and a selected item ID. If either is absent, ask for it before planning. Read the selected item, its shared decisions, and its dependency wave. Preserve locked batch decisions. Reopen a batch decision only when new evidence shows that the selected item cannot meet its acceptance criteria.

Inspect the implementation and project guidance for the selected item. Ask only questions that materially affect its behavior, contract, user experience, or delivery checks.

## Issue-ready plan

Produce exactly one feature-bound plan. Include all of these non-empty fields:

- Problem
- Scope
- Exclusions
- Acceptance criteria
- Sensitivity (`Standard` or `Sensitive`)
- Feature boundary
- Input and output contract
- Fixture scenarios or Storybook states
- Test plan
- Implementation dependencies (`None` or GitHub issue references after publication)
- Issue readiness (`Ready` or `Planned`)

Retain the selected batch item ID and title. Keep the plan inside its batch boundary. Do not redesign adjacent items or merge independent items into this issue.

For an item without implementation dependencies, set readiness to `Ready`. For an item that needs earlier implementation work, set readiness to `Planned` and name every required issue after it exists. Planning may finish before those issues merge.

If the item changes the application shell or crosses feature boundaries, name an integration owner. If the item is sensitive, record the required human approval or approval reference.

## Approval and publication

Use the normal Plan Mode approval conversation. When the item plan is decision complete, produce one `<proposed_plan>` block with the full task-context package.

After the user approves that item plan, use `$publish-approved-plan` in the same planning chat. Then return to this skill for the next batch item. The publisher verifies dependencies again and applies `agent:ready` or `agent:planned`; do not change issue labels from this skill.
