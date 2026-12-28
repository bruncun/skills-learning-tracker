// Where the keyboard and screen readers go when what they were on has left the page.

const main = () => document.querySelector<HTMLElement>("main:not([inert] *)"); // not the placeholder's

/** Past the bars at the top, to the page itself. */
export function focusMain() {
  main()?.focus();
}

/** To the new page's heading, so a screen reader says where you are. The scroll position is set elsewhere. */
export function focusHeading() {
  const heading = main()?.querySelector<HTMLElement>("h1");
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

/** What to go back to when a dialog closes. A menu is gone by then, so its button stands in. */
export function findOpener(): Element | null {
  const menu = document.activeElement?.closest('[role="menu"]');
  return menu ? document.getElementById(menu.getAttribute("aria-labelledby") ?? "") : document.activeElement;
}

/** Back to where a dialog was opened from, or to the page when that was deleted in it. */
export function focusOpener(opener: Element | null) {
  if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body) opener.focus();
  else main()?.focus({ preventScroll: true });
}

/** Up and Down between the rows of a list marked `data-rows`. */
export function moveInRows(event: Pick<KeyboardEvent, "key" | "preventDefault">) {
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  const list = step && document.activeElement?.closest("[data-rows]");
  if (!list) return;
  const rows = [...list.querySelectorAll("button")];
  const next = rows[rows.indexOf(document.activeElement as HTMLButtonElement) + step];
  event.preventDefault();
  next?.focus();
}
