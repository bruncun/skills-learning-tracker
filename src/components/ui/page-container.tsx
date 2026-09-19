import type { HTMLAttributes } from "react";

type PageContainerWidth = "content" | "detail" | "page";
type PageContainerProperties = Readonly<
  HTMLAttributes<HTMLDivElement> & { width?: PageContainerWidth }
>;

const widthClasses: Record<PageContainerWidth, string> = {
  content: "max-w-[var(--content-max-width)]",
  detail: "max-w-[var(--detail-max-width)]",
  page: "max-w-[var(--page-max-width)]",
};

export function PageContainer({
  className = "",
  width = "content",
  ...properties
}: PageContainerProperties) {
  return (
    <div
      className={`mx-auto w-full px-4 sm:px-6 ${widthClasses[width]} ${className}`}
      {...properties}
    />
  );
}
