import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { initialSignInState, signInCopy, type RequestMagicLink } from "./auth-contract";
import { SignInForm } from "./sign-in-form";
import { SignInFormView } from "./sign-in-form-view";
import { SignInScreen } from "./sign-in-screen";

const meta = { title: "Features/Auth/SignIn" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const next = "/dashboard";

function SignInStory({
  callbackError = false,
  children,
}: React.ComponentProps<typeof SignInScreen>) {
  return <SignInScreen callbackError={callbackError}>{children}</SignInScreen>;
}

const idleForm = {
  ...initialSignInState,
  next,
  pending: false,
};

const validationRequest: RequestMagicLink = async (_previousState, formData) => ({
  email: String(formData.get("email") ?? ""),
  fieldError: signInCopy.validationFailure,
  message: null,
  status: "error",
});

const sentRequest: RequestMagicLink = async (_previousState, formData) => ({
  email: String(formData.get("email") ?? ""),
  fieldError: null,
  message: signInCopy.sentConfirmation,
  status: "sent",
});

export const Idle: Story = {
  globals: { theme: "light" },
  render: () => (
    <SignInStory>
      <SignInFormView {...idleForm} />
    </SignInStory>
  ),
};

export const InvalidEmail: Story = {
  globals: { theme: "light" },
  render: () => (
    <SignInStory>
      <SignInFormView
        {...idleForm}
        email="not-an-email"
        fieldError={signInCopy.validationFailure}
        status="error"
      />
    </SignInStory>
  ),
};

export const ProviderFailure: Story = {
  globals: { theme: "dark" },
  render: () => (
    <SignInStory>
      <SignInFormView {...idleForm} message={signInCopy.providerFailure} status="error" />
    </SignInStory>
  ),
};

export const SentLinkConfirmation: Story = {
  globals: { theme: "light" },
  render: () => (
    <SignInStory>
      <SignInFormView {...idleForm} message={signInCopy.sentConfirmation} status="sent" />
    </SignInStory>
  ),
};

export const CallbackFailure: Story = {
  globals: { theme: "dark" },
  render: () => (
    <SignInStory callbackError>
      <SignInFormView {...idleForm} />
    </SignInStory>
  ),
};

export const PendingSubmission: Story = {
  globals: { theme: "light" },
  render: () => (
    <SignInStory>
      <SignInFormView {...idleForm} pending />
    </SignInStory>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Sending your link…" })).toBeDisabled();
  },
};

export const SubmitSentLink: Story = {
  globals: { theme: "light" },
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <SignInStory>
      <SignInForm next={next} requestMagicLink={sentRequest} />
    </SignInStory>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const email = canvas.getByRole("textbox", { name: /email address/i });
    await userEvent.type(email, "avery@example.com");
    await userEvent.click(canvas.getByRole("button", { name: "Continue with email" }));
    await expect(canvas.getByText(signInCopy.sentConfirmation)).toBeVisible();
  },
};

export const SubmitInvalidEmail: Story = {
  globals: { theme: "light" },
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <SignInStory>
      <SignInForm next={next} requestMagicLink={validationRequest} />
    </SignInStory>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const email = canvas.getByRole("textbox", { name: /email address/i });
    await userEvent.type(email, "not-an-email");
    await userEvent.click(canvas.getByRole("button", { name: "Continue with email" }));
    await expect(canvas.getByText(signInCopy.validationFailure)).toBeVisible();
    await expect(email).toHaveFocus();
  },
};
