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
  destructive:
    "bg-[var(--color-error)] text-[var(--color-surface)] shadow-[var(--shadow-sm)] hover:opacity-90 hover:shadow-[var(--shadow-md)]",
  ghost:
    "bg-transparent text-[var(--color-text-primary)] shadow-none hover:bg-[var(--color-bg-secondary)] hover:shadow-none",
  primary:
    "bg-[var(--color-accent)] text-[#001b13] shadow-[var(--shadow-sm)] hover:bg-[var(--color-accent-hover)] hover:shadow-[var(--shadow-md)]",
  secondary:
    "border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-none hover:border-[var(--color-text-secondary)] hover:bg-[var(--color-bg-secondary)] hover:shadow-none",
};

const sizeClasses: Record<ButtonSize, string> = {
  compact: "min-h-11 px-3 text-sm sm:min-h-8",
  standard: "min-h-11 px-5 text-base",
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
      className={`inline-flex items-center justify-center rounded-[var(--radius-md)] font-semibold transition-[background-color,border-color,box-shadow,transform] disabled:cursor-not-allowed disabled:opacity-50 ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      type={type}
      {...properties}
    />
  );
}
