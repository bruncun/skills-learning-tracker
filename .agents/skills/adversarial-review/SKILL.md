---
name: adversarial-review
description: Perform a read-only independent review of a review-ready pull request before human approval.
---

# Adversarial review

Use this skill in a separate, clean Codex task after required CI checks pass and before human review. Require the pull request number or URL. If it is absent, ask for it and stop.

Read the pull request, linked issue, changed files, required CI status, and only the relevant product requirements, architecture decisions, and visual guidance. Check for:

- Behavior that does not meet the issue acceptance criteria
- Scope expansion, missing exclusions, or a changed shared UI boundary
- Data, authentication, permission, validation, migration, or contract regressions
- Missing focused tests or incorrect review evidence
- UI, accessibility, responsive, or Vercel-review gaps when the change needs them

Report only evidence-based findings. For each finding, give a severity, affected file or behavior, impact, and a concise recommendation. If there are no findings, state that clearly.

This skill is read-only and advisory. Do not edit files, create commits, post GitHub comments, change labels, approve, merge, deploy, change secrets, or access production data.
