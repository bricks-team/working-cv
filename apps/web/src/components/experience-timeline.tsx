import type { CvPosition } from "@working-cv/cv-document";
import { Box, cn, Flex, VStack } from "@working-cv/design-system";
import { formatCvDateRange } from "~/lib/cv-date";
import { createExperienceTimeline } from "~/lib/experience-timeline";
import { m } from "~/paraglide/messages";
import { formatCvDuration } from "~/lib/i18n/cv-duration";

const timelineToneClassNames = [
  "bg-foreground-neutral",
  "bg-foreground-muted",
  "bg-stroke-strong",
] as const;

export function ExperienceTimeline({ positions }: { readonly positions: CvPosition[] }) {
  const timeline = createExperienceTimeline(positions);
  if (!timeline) return null;
  const { entries, ticks } = timeline;

  return (
    <VStack
      aria-label={m.cv_experience_timeline()}
      as="figure"
      className="min-w-0"
      data-experience-timeline=""
      gap="x4"
    >
      <Box className="relative mx-dimension-3 h-6 border-x border-transparent text-caption text-text-tertiary tabular-nums">
        {ticks.map(({ year, offset }) => (
          <span
            className="absolute bottom-0"
            key={year}
            style={{ left: `min(${offset}%, calc(100% - 4ch))` }}
          >
            {year}
          </span>
        ))}
      </Box>
      <VStack
        className="relative rounded-control border border-stroke-neutral bg-background-layer px-dimension-3 py-dimension-3"
        gap="x2"
      >
        <Box
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-dimension-3 inset-y-2"
        >
          {ticks.slice(1).map(({ year, offset }) => (
            <span
              className="absolute inset-y-0 border-stroke-neutral border-l"
              key={year}
              style={{ left: `${offset}%` }}
            />
          ))}
        </Box>
        {entries.map(({ position, left, width }, index) => {
          const toneClassName = timelineToneClassNames[index % timelineToneClassNames.length];
          return (
            <Box className="relative h-2" key={position.id}>
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-full rounded-pill bg-background-neutral-weak/60"
              />
              <span
                aria-hidden="true"
                data-experience-timeline-bar=""
                className={cn("absolute inset-y-0 rounded-pill", toneClassName)}
                style={{ left: `${left}%`, width: `${width}%` }}
              />
            </Box>
          );
        })}
      </VStack>
      <VStack as="figcaption" gap="x2.5">
        {entries.map(({ position }, index) => {
          const toneClassName = timelineToneClassNames[index % timelineToneClassNames.length];
          return (
            <Flex align="baseline" className="min-w-0" gap="x2" key={position.id} wrap="wrap">
              <span
                aria-hidden="true"
                className={cn("size-2 shrink-0 rounded-pill", toneClassName)}
              />
              <span className="min-w-0 flex-1 break-words text-sm text-text-primary">
                <span className="font-medium">{position.company}</span>
                <span aria-hidden="true" className="mx-dimension-1-5 text-text-tertiary">
                  ·
                </span>
                <span className="text-text-secondary">{position.role}</span>
              </span>
              <span className="ml-dimension-3-5 w-full text-caption text-text-tertiary tabular-nums sm:ml-0 sm:w-auto">
                {formatCvDateRange(position, m.cv_present(), {
                  durationLabel: formatCvDuration,
                })}
              </span>
            </Flex>
          );
        })}
      </VStack>
    </VStack>
  );
}
