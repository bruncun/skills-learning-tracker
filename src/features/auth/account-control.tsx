import { SignOutButton } from "./sign-out-button";

type SignOutAction = () => void | Promise<void>;

type AccountControlProperties = Readonly<{
  authenticatedEmail: string;
  pending?: boolean;
  signOutAction: SignOutAction;
}>;

export function AccountControl({
  authenticatedEmail,
  pending,
  signOutAction,
}: AccountControlProperties) {
  return (
    <>
      <form action={signOutAction}>
        <SignOutButton compact pending={pending} />
      </form>
      <span
        aria-label={`Signed in as ${authenticatedEmail}`}
        className="grid size-11 place-items-center rounded-full bg-[var(--color-accent)] font-semibold text-[#001b13]"
      >
        {authenticatedEmail.slice(0, 1).toUpperCase()}
      </span>
    </>
  );
}
