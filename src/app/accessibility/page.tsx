import type { Metadata } from "next";
import Link from "next/link";
import { DisplaySettings } from "@/components/display-settings";
import { Logo, Main } from "@/components/parts";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "Contrast and text size settings, what works with a keyboard or screen reader, and what doesn't yet.",
};

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

const List = ({ items }: { items: string[] }) => (
  <ul className="flex list-disc flex-col gap-2 pl-5 text-text-secondary">
    {items.map((item) => <li key={item}>{item}</li>)}
  </ul>
);

export default function AccessibilityPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 sm:px-8">
      <header className="py-4 sm:py-6">
        <Link href="/" className="inline-flex min-h-11 items-center"><Logo /></Link>
      </header>
      <Main className="flex flex-col gap-10 pt-4 pb-16">
        <div>
          <h1 className="text-3xl font-bold">Accessibility</h1>
          <p className="mt-2 text-text-secondary">
            SkillTrack is meant to work for everyone, including with a keyboard, a screen reader, bigger text or stronger colors. The aim is WCAG 2.2, level AA.
          </p>
        </div>

        <section aria-labelledby="display" className="card flex flex-col gap-5 p-5 sm:p-6">
          <div>
            <h2 id="display" className="text-xl font-bold">Display</h2>
            <p className="mt-1 text-sm text-text-secondary">These apply to every page in this browser. When you&apos;re in the app, they&apos;re also in the account menu.</p>
          </div>
          <DisplaySettings />
        </section>

        <Part title="What works">
          <List
            items={[
              "Every action works from a keyboard. The first Tab on each page offers a link past the menus.",
              "On the year calendar, arrow keys move by day and week, Page Up and Page Down by four weeks, and Home and End go to the first day and today.",
              "The calendar and the trend chart are also there as text for screen readers.",
              "High contrast raises text to at least 7 to 1 and gives fields, buttons and calendar days clear outlines.",
              "Animations stay off if your system asks for less motion.",
            ]}
          />
        </Part>

        <Part title="Known gaps">
          <List
            items={[
              "Days on the year calendar are smaller than 24 pixels unless the text size is Largest. The same sessions are listed below it.",
              "Outside high contrast, the outlines of form fields are faint.",
              "Exact numbers on the trend chart show when you point at a bar or use a screen reader, but not from the keyboard.",
              "Automated tests check every release, including keyboard use. It hasn't been tried with a real screen reader yet.",
            ]}
          />
        </Part>

        <Part title="Something in your way?">
          <p className="text-text-secondary">
            <a href="https://github.com/bruncun/skills-learning-tracker/issues" className="font-semibold text-accent underline">Report it on GitHub</a>, with the page you were on and what you use to browse.
          </p>
        </Part>
      </Main>
    </div>
  );
}
