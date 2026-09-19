import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
type ButtonSize = "standard" | "compact";

type ButtonProperties = Readonly<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    size?: ButtonSize;
    variant?: ButtonVariant;
  }
>;

const variantClasses: Record<ButtonVariant, string> = {
  destructive: "bg-[var(--color-error)] text-white hover:opacity-90",
  ghost: "bg-transparent text-[var(--color-text-primary)] hover:bg-[var(--color-bg-secondary)]",
  primary: "bg-[var(--color-accent)] text-[#001b13] hover:bg-[var(--color-accent-hover)]",
  secondary:
    "border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-secondary)]",
};

const sizeClasses: Record<ButtonSize, string> = {
  compact: "min-h-8 px-3 text-sm",
  standard: "min-h-11 px-4 text-base",
};

export function Button({
  className = "",
  size = "standard",
  type = "button",
  variant = "primary",
  ...properties
}: ButtonProperties) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-[var(--radius-md)] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      type={type}
      {...properties}
    />
  );
}
