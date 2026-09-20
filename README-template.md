# Skills Learning Tracker — [Your Name]

A personal practice tracker where you log sessions, track streaks, and visualize your learning consistency through heatmaps and progress rings.

**Live URL:** [your-deployed-url.com]

![Screenshot of your solution](./screenshot.png)

---

## Overview

<!-- Brief description of your implementation. What did you build? What's the experience like? -->

## Development Workflow

This project uses a sequential, issue-based workflow. One approved feature plan becomes one ready implementation issue, one task branch, one pull request, and one human-reviewed merge.

1. Plan one feature in a planning chat with the relevant planning skill.
2. Review and approve the plan.
3. In that planning chat, use `$publish-approved-plan` to validate the task context and create one `agent:ready` issue.
4. Use `$start-next-ready-issue` to claim the oldest eligible ready issue, create its isolated worktree, implement it, run its checks, and open one pull request. For product UI work, review the changed stories locally in Storybook and get owner approval before opening the pull request.
5. Review the pull request and its required evidence. A human merges only after approval and passing checks.

Before worktree initialization, configure a GitHub token in the local Codex environment. The setup script must verify access with `gh auth status` and stop if authentication fails. Never store the token in the repository.

<!-- Record project-specific workflow changes below. Keep this section about the repeatable delivery process, not individual model or reasoning settings. -->

### Tech Stack

<!-- List your technology choices -->

| Layer | Technology |
|-------|-----------|
| Framework | Next.js with React and TypeScript |
| Package manager | pnpm |
| Database | Supabase Postgres |
| Authentication | Supabase Auth |
| Auth email | Resend SMTP |
| Database workflow | Supabase CLI migrations, seeds, and generated types |
| Hosting | Vercel |
| Styling | Tailwind CSS |
| Component development | Storybook and component-driven development |
| Headless UI | Base UI |
| Icons | Lucide React |
| Testing | Vitest Node and Browser Mode, vitest-browser-react, Playwright, Cypress, axe-core, and Chromatic |
| Code quality | Oxfmt, Oxlint, TypeScript 7, and CI |
| Data fetching and mutation | React Server Components, Server Actions, and Next.js cache revalidation |
| Project structure | Bulletproof React principles, adapted for Next.js App Router |
| Observability | Vercel Web Analytics, Vercel Speed Insights, and Sentry |
| Dependency updates | Dependabot |
| Security | Basic HTTP security headers |

### Architecture and Engineering Decisions

- Use React Server Components by default, generated Supabase types at data boundaries, Storybook for component-driven development, and a feature-based Bulletproof React structure.
- Use Base UI for complex interactive primitives. Wrap primitives in project UI components and use native HTML controls where sufficient.
- Use Lucide React for interface icons.
- Use Supabase CLI migrations and a reproducible local seed. Test migrations against a fresh local database before release. Use Resend for production authentication email.
- Use Vitest Node and Browser Mode, vitest-browser-react, and Vitest locators and user events for unit and integration tests. Use Cypress and axe-core for end-to-end and accessibility tests; and Chromatic for visual testing.
- Use Vercel Web Analytics and Speed Insights for traffic and performance, and Sentry for application errors. Do not send personal data or session notes to Sentry.
- Use Oxfmt, Oxlint, TypeScript 7, Husky, lint-staged, GitHub Actions, and Dependabot. Configure Content Security Policy, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`. Protect `main` with required checks and review.

---

## Design Decisions

These are the product and design choices I made where the spec left room for interpretation.

### Dashboard & Progress Visualization

<!-- How did you design the dashboard layout? What gets the most visual real estate? How do you represent progress for each skill? -->

**The problem I was solving:**

**My approach:**

**Why I chose this approach:**

**What I'd do differently:**

### Session Logging UX

<!-- How do users log a session? What's the entry point, the input method, and the confirmation? How does it feel? -->

**The problem I was solving:**

**My approach:**

**Why I chose this approach:**

**What I'd do differently:**

### Other Design Choices

<!-- Document any other significant design decisions: navigation structure, heatmap design, streak display, landing page approach, etc. -->

---

## Development Journey

### Initial Approach vs. Final

<!-- What was your initial plan? What changed as you built? Were there any pivots? -->

### Decisions Reconsidered

<!-- What seemed right at first but needed rethinking? Why did you change course? -->

### What Surprised Me

<!-- What was harder than expected? Easier? What didn't you anticipate? -->

### Session Breakdown

<!-- How did you structure your working sessions? What did you accomplish in each? Add rows for however many sessions you worked across. -->

| Session | Focus | What I Accomplished |
|---------|-------|-------------------|
| 1 | | |
| 2 | | |
| 3 | | |

---

## AI Collaboration Reflection

<!-- This section documents how you worked with AI throughout the project. -->

### How I Used AI

<!-- What was AI most helpful for? Where did you rely on your own judgment? -->

### What Worked Well

<!-- Which prompting strategies or collaboration patterns produced the best results? -->

### What I Learned

<!-- How did your approach to AI collaboration evolve across sessions? What would you do differently next time? -->

### Where I Pushed Back

<!-- Were there moments where AI suggestions weren't right? How did you identify and correct course? -->

---

## Differentiators

### Chosen Differentiator(s)

<!-- Which differentiator(s) did you pick from the spec? -->

**1. [Differentiator Name]**

**Why I chose this:**

**How it enhances the product:**

**Implementation highlights:**

**What I learned:**

<!-- Repeat for second differentiator if applicable -->

---

## Self-Assessment

Rate your implementation honestly. This self-awareness is part of the portfolio artifact.

| Category | Rating | Notes |
|----------|--------|-------|
| **Works for real users** — Deployed, functional end-to-end | /5 | |
| **Data visualization quality** — Progress rings, heatmap, streak indicators, aggregate stats | /5 | |
| **Design-it-yourself features** — Quality and thoughtfulness of dashboard layout and session logging UX | /5 | |
| **Design quality** — Typography, spacing, visual hierarchy, bento grid polish | /5 | |
| **Responsive design** — Fully functional and well-designed across devices | /5 | |
| **Performance** — Fast load, smooth animations, efficient data queries | /5 | |
| **Accessibility** — Keyboard nav, screen reader support, contrast, heatmap alternatives | /5 | |
| **Edge case handling** — Empty states, errors, loading, broken streaks, timezone handling | /5 | |
| **Code quality** — Clean, maintainable, well-structured | /5 | |
| **Landing page** — Compelling, communicates value, visually polished | /5 | |
| **Guest experience** — Immediately impressive, real data, full features | /5 | |

### Lighthouse Scores

<!-- Run Lighthouse on your deployed site and record the scores -->

| Category | Score |
|----------|-------|
| Performance | |
| Accessibility | |
| Best Practices | |
| SEO | |

### Strengths

<!-- What are you most proud of in this project? -->

### Areas for Improvement

<!-- What would you improve with more time? Be specific. -->

---

## Known Limitations

<!-- What doesn't work perfectly? What's missing? What would you add in a v2? -->

---

## Running Locally

```bash
# Clone the repo
git clone [your-repo-url]
cd skills-learning-tracker

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Fill in your database and auth credentials

# Run the development server
npm run dev
```

### Environment Variables

| Variable | Description |
|----------|------------|
| | |

---

## Acknowledgments

Built as a [Frontend Mentor Product Challenge](https://www.frontendmentor.io).
