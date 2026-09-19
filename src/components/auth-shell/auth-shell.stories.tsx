import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { BrandLockup } from "@/components/brand-lockup/brand-lockup";

import { AuthShell } from "./auth-shell";

const meta = { component: AuthShell, title: "Application/AuthShell" } satisfies Meta<
  typeof AuthShell
>;
export default meta;
type Story = StoryObj<typeof meta>;

const args = {
  brand: <BrandLockup />,
  children: (
    <form className="grid gap-4">
      <TextField id="email" label="Email address" required type="email" />
      <Button type="submit">Email me a sign-in link</Button>
    </form>
  ),
  description: "Use your email address to receive a secure sign-in link.",
  footer: <a href="#support">Need support?</a>,
  title: "Sign in to continue",
};
export const WithFooter: Story = { args, globals: { theme: "light" } };
export const WithoutFooter: Story = {
  args: { ...args, footer: undefined },
  globals: { theme: "dark" },
};
