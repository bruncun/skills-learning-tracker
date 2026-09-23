type BrandLockupProperties = Readonly<{
  className?: string;
  compactOnMobile?: boolean;
  label?: string;
}>;

export function BrandLockup({
  className = "",
  compactOnMobile = false,
  label = "SkillTrack",
}: BrandLockupProperties) {
  return (
    <span className={`inline-flex items-center gap-2 text-lg font-bold ${className}`}>
      <svg
        aria-hidden="true"
        className={`${compactOnMobile ? "size-11" : "size-8"} rounded-[var(--radius-md)] bg-[var(--color-accent)] p-1.5 text-[#001b13]`}
        fill="none"
        viewBox="0 0 24 24"
      >
        <path
          d="m12 3 7 4v8l-7 4-7-4V7l7-4Z"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
      </svg>
      {compactOnMobile ? (
        <>
          <span aria-hidden="true" className="hidden min-[540px]:inline">
            {label}
          </span>
          <span className="sr-only">{label}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </span>
  );
}
