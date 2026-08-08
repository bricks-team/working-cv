import { Box } from "@working-cv/design-system";
import type { PropsWithChildren } from "react";

export function DocumentPage({ children }: PropsWithChildren) {
  return (
    <Box className="mx-auto w-full max-w-2xl py-16 sm:py-20">
      <article className="prose-article">{children}</article>
    </Box>
  );
}
