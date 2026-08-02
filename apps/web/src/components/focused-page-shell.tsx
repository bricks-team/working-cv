import { cn } from "@working-cv/design-system";
import type { ComponentProps, PropsWithChildren } from "react";

type FocusedPageShellProps = PropsWithChildren<
  ComponentProps<"section"> & {
    contentSize?: "narrow" | "standard";
  }
>;

export function FocusedPageShell({
  children,
  className,
  contentSize = "standard",
  ...props
}: FocusedPageShellProps) {
  return (
    <section
      className={cn("flex min-h-dvh w-full items-center justify-center py-12 sm:py-16", className)}
      {...props}
    >
      <div className={cn("w-full", contentSize === "narrow" ? "max-w-90" : "max-w-xl")}>
        {children}
      </div>
    </section>
  );
}
