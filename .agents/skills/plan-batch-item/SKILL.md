---
name: plan-batch-item
description: Refine one approved feature-batch item into an issue-ready implementation plan. Use after plan-feature-batch and before publish-approved-plan.
---

# Plan batch item

Use this skill with Plan Mode after a feature batch is approved. Refine the next batch item into the complete plan for one implementation issue. Do not create a GitHub issue, branch, or worktree.

## Required context

Require an approved batch plan. Read its ordered item list and the planning-chat history. Unless the user explicitly identifies a different item to re-plan or target, select the earliest item that has not been refined and published in this planning-chat workflow. Do not require the user to specify the next item ID.

If the earliest unfinished item already has an approved but unpublished item plan, direct the user to `$publish-approved-plan` instead of producing a duplicate plan. If no usable approved batch plan or prior-item record is available, ask for the missing context or the item ID. Read the selected item and its shared decisions. Preserve locked batch decisions. Reopen a batch decision only when new evidence shows that the selected item cannot meet its acceptance criteria.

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
