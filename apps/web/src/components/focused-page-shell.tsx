import { Box, cn, Flex } from "@working-cv/design-system";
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
    <Flex
      align="center"
      as="section"
      className={cn(
        "min-h-dvh w-full px-global-gutter py-dimension-12 sm:py-dimension-16",
        className,
      )}
      justify="center"
      {...props}
    >
      <Box
        className={cn("w-full wrap-anywhere", contentSize === "narrow" ? "max-w-90" : "max-w-xl")}
      >
        {children}
      </Box>
    </Flex>
  );
}
