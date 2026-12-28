import type { Metadata } from "next";
import Link from "next/link";
import { Logo, Main } from "@/components/parts";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "What works with a keyboard or screen reader, and how it is tested.",
};

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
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
          <h1 className="text-3xl font-semibold">Accessibility</h1>
          <p className="mt-2 text-text-secondary">
            SkillTrack is meant to work for everyone, including with a keyboard, a screen reader, bigger text, stronger colors or less movement. The aim is WCAG 2.2, level AA.
          </p>
        </div>

        <Part title="What works">
          <List
            items={[
              "Every action works from a keyboard. The first Tab on each page offers a link past the menus, and focus follows you between pages and dialogs.",
              "Single keys log a session, move between skills and jump to your history. They can be turned off. Up and Down move through a list of sessions.",
              "On the year calendar, arrow keys move by day and week.",
              "Screen readers hear when a session is logged or deleted, how it changed your streak, and when the timer starts, pauses or stops.",
              "Each calendar day reads out its date, time and skills. The calendar also has a summary, and the trend chart has a table.",
              "Settings for contrast, text size, motion and shortcuts are in the app's account menu, under Accessibility.",
              "High contrast raises text to at least 7 to 1 and gives fields, buttons and calendar days clear outlines.",
              "Reduced motion makes every change instant. It is also on when your system asks for it.",
              "Nothing depends on color alone. Goal rings have a percentage, and calendar days have dots for how much you practiced.",
            ]}
          />
        </Part>

        <Part title="How it is tested">
          <List
            items={[
              "Every change is checked in a real browser with axe, in light, dark and high contrast, on phone and desktop sizes.",
              "The same tests use the keyboard for logging, moving between skills, the calendar and dialogs, and check what is announced.",
              "Every page and the log form are checked for cut-off text at the largest size.",
            ]}
          />
        </Part>
      </Main>
    </div>
  );
}
