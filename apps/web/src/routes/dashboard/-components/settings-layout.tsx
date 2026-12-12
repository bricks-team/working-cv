import { Box, Flex, VStack } from "@working-cv/design-system";
import type { ReactNode } from "react";

export const settingsActionClassName =
  "h-auto min-h-control-height-medium py-dimension-1-5 whitespace-normal wrap-anywhere";

export function SettingsSection({ children, title }: { children: ReactNode; title: string }) {
  return (
    <Box as="section" className="@container">
      <h3 className="pb-dimension-2 font-medium text-label text-foreground-neutral wrap-anywhere">
        {title}
      </h3>
      <VStack className="gap-dimension-4 rounded-container border border-border bg-background-layer-elevated p-dimension-4 @min-[26rem]:gap-dimension-5 @min-[26rem]:p-dimension-5">
        {children}
      </VStack>
    </Box>
  );
}

export function SettingsRow({
  children,
  description,
  descriptionId,
  title,
}: {
  children: ReactNode;
  description: string;
  descriptionId?: string;
  title: string;
}) {
  return (
    <Flex align="center" data-dashboard-settings-row="" gap="x3" justify="between" wrap="wrap">
      <Box className="min-w-0 flex-1 basis-40 wrap-anywhere">
        <p className="text-label font-medium">{title}</p>
        <p className="mt-dimension-1 text-body-small text-foreground-muted" id={descriptionId}>
          {description}
        </p>
      </Box>
      <Flex
        className="ml-auto min-w-0 max-w-full @min-[26rem]:max-w-1/2 [&>button]:shrink"
        justify="end"
      >
        {children}
      </Flex>
    </Flex>
  );
}

export function SectionDivider() {
  return <Box className="border-border border-t" />;
}
