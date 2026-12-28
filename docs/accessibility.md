# Accessibility: open items

The goal is WCAG 2.2, level AA. These are still open, and will be worked through together in one accessibility pass.

## To do first

- [ ] Go through the app with VoiceOver by hand. So far, tests only check what a screen reader is given, not how it sounds.
- [ ] Put the challenge's original accessibility checklist back in the repo, and check the app against it.

## Known gaps

- [ ] **Small calendar days.** Days on the year calendar are under 24 by 24 pixels, except at the largest text size (WCAG 2.5.8).
- [ ] **Faint field outlines.** The outlines of form fields are below 3 to 1, except in high contrast (WCAG 1.4.11).
- [ ] **Trend chart numbers.** The exact number for a bar shows on hover or tap, and in a table for screen readers. Someone using a keyboard without a screen reader can't get to it (WCAG 2.1.1).

## What is checked already

`e2e/accessibility.spec.ts` runs before every release: axe in light, dark and high contrast, on phone and desktop sizes, plus the skip link, focus, shortcuts, announcements and the largest text size.
