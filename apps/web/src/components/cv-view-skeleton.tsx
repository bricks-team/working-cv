import { Box, Flex, Grid, HStack, Skeleton, VStack } from "@working-cv/design-system";
import { m } from "~/paraglide/messages";

function CvEntrySkeleton() {
  return (
    <Grid
      className="gap-y-dimension-2 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-dimension-8"
      data-cv-skeleton-entry=""
    >
      <VStack className="gap-0">
        <Skeleton className="h-5 w-32" />
      </VStack>
      <Box>
        <Skeleton className="block h-[1lh] text-base leading-snug w-full max-w-64" />
        <Skeleton className="mt-dimension-0-5 block h-[1lh] text-sm leading-relaxed w-full max-w-40" />
        <Skeleton className="mt-2 block h-[2lh] text-sm leading-relaxed w-full" />
      </Box>
    </Grid>
  );
}

function CvSectionSkeleton({ entryCount }: { readonly entryCount: number }) {
  return (
    <Box data-cv-skeleton-section="">
      <HStack className="mb-dimension-5 border-stroke-neutral-muted border-b pb-dimension-3">
        <Skeleton className="h-[1lh] text-sm w-24" />
      </HStack>
      <VStack className="gap-7 sm:gap-8">
        {Array.from({ length: entryCount }, (_, index) => (
          <CvEntrySkeleton key={index} />
        ))}
      </VStack>
    </Box>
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
        data-cv-skeleton=""
        direction="column"
      >
        <Box>
          <HStack align="center" gap="x3" data-cv-skeleton-identity="">
            <Skeleton className="size-14 shrink-0" radius="full" />
            <Box className="min-w-0 flex-1">
              <Skeleton className="block h-[1lh] text-2xl leading-[1.2] w-full max-w-56 sm:text-3xl" />
              <Skeleton className="block h-[1lh] text-sm leading-snug w-full max-w-72 sm:text-base" />
            </Box>
          </HStack>
          <Skeleton className="mt-dimension-4 block h-[3lh] text-sm leading-relaxed w-full sm:mt-dimension-5 sm:text-base" />
        </Box>
        <VStack className="gap-12 sm:gap-16">
          <CvSectionSkeleton entryCount={2} />
          <CvSectionSkeleton entryCount={1} />
        </VStack>
      </Flex>
    </Box>
  );
}
