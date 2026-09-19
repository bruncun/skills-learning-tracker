import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { SignInState } from "@/lib/auth/types";

import { SignInScreen } from "./sign-in-screen";
import { SignInFormView } from "./sign-in-form-view";

type SignInStoryProperties = SignInState & {
  callbackError?: boolean;
  next: string;
  pending: boolean;
};

function SignInStory({ callbackError, ...properties }: SignInStoryProperties) {
  return (
    <SignInScreen callbackError={callbackError}>
      <SignInFormView onSubmit={(event) => event.preventDefault()} {...properties} />
    </SignInScreen>
  );
}

const meta = {
  component: SignInStory,
  title: "Authentication/SignInForm",
} satisfies Meta<typeof SignInStory>;

export default meta;

type Story = StoryObj<typeof meta>;

const idle = {
  email: "",
  fieldError: null,
  message: null,
  next: "/dashboard",
  pending: false,
  status: "idle" as const,
};

export const IdleLight: Story = { args: idle, globals: { theme: "light" } };
export const IdleDark: Story = { args: idle, globals: { theme: "dark" } };
export const ValidationErrorLight: Story = {
  args: {
    ...idle,
    email: "not-an-email",
    fieldError: "Enter a valid email address.",
    status: "error",
  },
  globals: { theme: "light" },
};
export const ValidationErrorDark: Story = {
  ...ValidationErrorLight,
  globals: { theme: "dark" },
};
export const SendErrorLight: Story = {
  args: {
    ...idle,
    email: "name@example.com",
    message: "We couldn’t send your link just now. Try again.",
    status: "error",
  },
  globals: { theme: "light" },
};
export const SendErrorDark: Story = { ...SendErrorLight, globals: { theme: "dark" } };
export const SentLight: Story = {
  args: {
    ...idle,
    email: "name@example.com",
    message: "Your sign-in link is on its way. Check your inbox to keep going.",
    status: "sent",
  },
  globals: { theme: "light" },
};
export const SentDark: Story = { ...SentLight, globals: { theme: "dark" } };
export const CallbackErrorLight: Story = {
  args: { ...idle, callbackError: true },
  globals: { theme: "light" },
};
export const CallbackErrorDark: Story = { ...CallbackErrorLight, globals: { theme: "dark" } };
export const SendingLight: Story = {
  args: { ...idle, email: "name@example.com", pending: true },
  globals: { theme: "light" },
};
export const SendingDark: Story = { ...SendingLight, globals: { theme: "dark" } };
