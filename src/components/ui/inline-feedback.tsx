import type { HTMLAttributes } from "react";

type FeedbackSeverity = "error" | "info" | "success" | "warning";
type InlineFeedbackProperties = Readonly<
  HTMLAttributes<HTMLParagraphElement> & { severity?: FeedbackSeverity }
>;

const severityClasses: Record<FeedbackSeverity, string> = {
  error: "inline-feedback--error border-[var(--color-error)] text-[var(--color-text-primary)]",
  info: "inline-feedback--info border-[var(--color-accent)] text-[var(--color-text-primary)]",
  success:
    "inline-feedback--success border-[var(--color-success)] text-[var(--color-text-primary)]",
  warning:
    "inline-feedback--warning border-[var(--color-warning)] text-[var(--color-text-primary)]",
};

export function InlineFeedback({
  className = "",
  severity = "info",
  ...properties
}: InlineFeedbackProperties) {
  return (
    <p
      className={`border-l-4 px-3 py-2 text-sm ${severityClasses[severity]} ${className}`}
      role={severity === "error" ? "alert" : "status"}
      {...properties}
    />
  );
}
