import { Link } from "@tanstack/react-router";
import { Box, Button, Flex } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import type { ReactNode } from "react";

export function SiteHeader({ children, homeLabel }: { children: ReactNode; homeLabel: string }) {
  return (
    <Box as="header" className="border-b border-stroke-neutral bg-background-layer">
      <Flex
        align="center"
        className="mx-auto min-h-14 w-full max-w-4xl gap-2 px-global-gutter py-2"
        justify="between"
        wrap="wrap"
      >
        <Button.Link
          className="-ml-dimension-3-5"
          render={<Link aria-label={homeLabel} to="/" />}
          size="large"
          variant="ghost"
        >
          <WorkingCvWordmark className="h-3 w-auto" />
        </Button.Link>
        {children}
      </Flex>
    </Box>
  );
}
