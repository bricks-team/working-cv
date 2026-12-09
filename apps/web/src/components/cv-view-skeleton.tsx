import { Box, Flex, Grid, HStack, Skeleton, VStack } from "@working-cv/design-system";
import { cvMarkdownTypography } from "~/lib/cv-markdown-typography";
import { m } from "~/paraglide/messages";

const { fontSize, lineHeight } = cvMarkdownTypography.body;
const markdownLineStyle = { lineHeight: `calc(1em + ${(lineHeight - fontSize) / 16}rem)` };

function CvEntrySkeleton({ inlineSummary }: { readonly inlineSummary: boolean }) {
  return (
    <Grid
      className="gap-y-dimension-2 sm:grid-cols-[var(--cv-entry-metadata-width)_minmax(0,1fr)] sm:gap-x-dimension-8"
      data-cv-skeleton-entry=""
    >
      <VStack className="gap-0">
        <Skeleton className="h-5 w-32" />
      </VStack>
      <Box>
        <Box
          className={inlineSummary ? "h-[1lh] sm:h-auto" : undefined}
          data-cv-skeleton-entry-summary=""
        >
          <Skeleton
            className={
              inlineSummary
                ? "inline-block h-[1em] w-1/3 align-middle text-base leading-snug sm:block sm:h-[1lh] sm:w-full sm:max-w-64"
                : "block h-[1lh] w-full max-w-64 text-base leading-snug"
            }
          />
          <Skeleton
            className={
              inlineSummary
                ? "ml-2 inline-block h-[1em] w-1/4 align-middle text-sm leading-relaxed sm:mt-dimension-0-5 sm:ml-0 sm:block sm:h-[1lh] sm:w-full sm:max-w-40"
                : "mt-dimension-0-5 block h-[1lh] w-full max-w-40 text-sm leading-relaxed"
            }
          />
        </Box>
        <Skeleton className="mt-2 block h-[2lh] w-full text-sm" style={markdownLineStyle} />
      </Box>
    </Grid>
  );
}

function CvSectionSkeleton({
  entryCount,
  inlineSummary = false,
}: {
  readonly entryCount: number;
  readonly inlineSummary?: boolean;
}) {
  return (
    <Box data-cv-skeleton-section="">
      <HStack className="mb-dimension-5 border-stroke-neutral-muted border-b pb-dimension-3">
        <Skeleton className="h-[1lh] text-sm w-24" />
      </HStack>
      <VStack className="gap-7 sm:gap-8">
        {Array.from({ length: entryCount }, (_, index) => (
          <CvEntrySkeleton inlineSummary={inlineSummary} key={index} />
        ))}
      </VStack>
    </Box>
  );
}

export function CvViewSkeleton() {
  return (
    <Box className="min-h-svh w-full">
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
          <Skeleton
            className="mt-dimension-4 block h-[3lh] w-full text-sm sm:mt-dimension-5 sm:text-base"
            style={markdownLineStyle}
          />
        </Box>
        <VStack className="gap-12 sm:gap-16">
          <CvSectionSkeleton entryCount={2} inlineSummary />
          <CvSectionSkeleton entryCount={1} />
        </VStack>
      </Flex>
    </Box>
  );
}
