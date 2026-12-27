import { report } from "@/lib/report";

// Errors nothing else caught. Ones without an error object come from other sites' scripts.
window.addEventListener("error", (event) => {
  if (event.error) report(event.error, "run the page", false);
});
window.addEventListener("unhandledrejection", (event) => report(event.reason, "finish a task", false));
