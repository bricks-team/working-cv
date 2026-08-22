import { Box, Flex, HStack, Skeleton, VStack } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";

function CvEntrySkeleton() {
  return (
    <VStack gap="x2">
      <Skeleton
        className="h-[calc(var(--font-size-base)*var(--line-height-snug))] max-w-64 w-full"
        radius="8"
      />
      <Skeleton
        className="h-[calc(var(--font-size-sm)*var(--line-height-normal))] max-w-40 w-full"
        radius="8"
      />
      <Skeleton
        className="h-[calc(var(--font-size-sm)*var(--line-height-relaxed)*2)] w-full"
        radius="8"
      />
    </VStack>
  );
}

function CvSectionSkeleton({ entryCount }: { readonly entryCount: number }) {
  return (
    <VStack gap="x5">
      <Skeleton
        className="h-[calc(var(--font-size-sm)*var(--line-height-normal))] w-24"
        radius="8"
      />
      {Array.from({ length: entryCount }, (_, index) => index).map((entry) => (
        <CvEntrySkeleton key={entry} />
      ))}
    </VStack>
  );
}

export function CvViewSkeleton() {
  return (
    <Box className="min-h-dvh w-full">
      <output aria-busy="true" aria-label={m.cv_loading()} className="sr-only">
        {m.cv_loading()}
      </output>
      <Flex
        className="mx-auto w-full max-w-4xl min-w-0 gap-10 px-global-gutter py-dimension-10 sm:gap-14 sm:px-dimension-8 sm:py-20 lg:px-0 lg:py-24"
        direction="column"
      >
        <VStack gap="x5">
          <HStack align="center" gap="x3">
            <Skeleton className="size-14 shrink-0" radius="full" />
            <VStack className="min-w-0 flex-1" gap="x2">
              <Skeleton className="h-[calc(var(--font-size-2xl)*1.2)] max-w-56 w-full" radius="8" />
              <Skeleton
                className="h-[calc(var(--font-size-sm)*var(--line-height-snug))] max-w-72 w-full"
                radius="8"
              />
            </VStack>
          </HStack>
          <Skeleton
            className="h-[calc(var(--font-size-sm)*var(--line-height-relaxed)*3)] w-full"
            radius="8"
          />
        </VStack>
        <CvSectionSkeleton entryCount={2} />
        <CvSectionSkeleton entryCount={1} />
      </Flex>
    </Box>
  );
}
