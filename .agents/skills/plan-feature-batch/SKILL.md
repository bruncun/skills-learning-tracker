---
name: plan-feature-batch
description: Plan an approved, dependency-aware batch of product features into feature-bound implementation items. Use for milestone or core-requirement planning, not for publishing issues.
---

# Plan feature batch

Use this skill with Plan Mode to make an approved roadmap for a selected set of product features. Do not create GitHub issues, parent issues, branches, or worktrees.

## Ground the batch

Read the selected product requirements and the related technical, design, accessibility, and workflow guidance. Inspect existing implementation when it can answer a question. Ask for product decisions only when they cannot be found in the project materials.

Resolve required design decisions before an item that depends on them is approved. Keep the project requirements as the source of truth. Do not create a new specification format or add work that is outside the selected batch.

## Define implementation items

Create feature-bound vertical slices. Keep coupled work in one item. Split a numbered feature only when the slices have separate inputs, outputs, acceptance checks, and implementation paths that can proceed independently.

Order items from first to last. Use the order to support sequential planning and publication. Consider independent implementation paths when deciding where to split a feature, but do not create dependency waves or organize the batch for parallel planning.

Name every implementation dependency for an item. Dependencies affect issue readiness, not whether the item can be planned and approved now.

Every item must include these non-empty fields. Use `None` where a field has no applicable value.

- Item ID and title
- Summary
- Problem
- Scope
- Exclusions
- Acceptance criteria
- Sensitivity (`Standard` or `Sensitive`)
- Feature boundary
- Input and output contract
- Fixture scenarios or Storybook states
- Test plan
- Implementation dependencies (`None` or item IDs)
- Issue readiness (`Ready` or `Planned`)

Set readiness to `Ready` when the item has no unmet implementation dependencies. Set it to `Planned` when another item must be implemented first. Name an integration owner when work changes the application shell or crosses feature boundaries.

## Produce the approved batch plan

Use the normal Plan Mode approval conversation. When the batch is decision complete, produce one `<proposed_plan>` block that contains:

1. The selected feature set and the decisions shared by its items.
2. One ordered list of item IDs from first to last, with the required task-context package for each item.
3. A short publication order. State that no parent milestone issue is created.

After approval, use `$plan-batch-item` to refine one item at a time. An approved batch plan is planning context only; it is not a GitHub artifact.
