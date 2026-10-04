import type { CvPosition } from "@working-cv/cv-document";
import { Box, cn, Flex, VStack } from "@working-cv/design-system";
import type { CSSProperties } from "react";
import { formatCvDateRange } from "~/lib/cv-date";
import { m } from "~/paraglide/messages";
import { formatCvDuration } from "~/lib/i18n/cv-duration";

const timelineToneClassNames = [
  "bg-foreground-neutral",
  "bg-foreground-muted",
  "bg-stroke-strong",
] as const;

const monthsPerYear = 12;

interface TimelinePosition extends CvPosition {
  readonly endMonth: number;
  readonly startMonth: number;
}

export function ExperienceTimeline({ positions }: { readonly positions: CvPosition[] }) {
  const currentDate = new Date();
  const currentMonth = currentDate.getUTCFullYear() * monthsPerYear + currentDate.getUTCMonth();
  const timelinePositions = positions.flatMap((position) => {
    const startMonth = parseTimelineMonth(position.startDate);
    if (startMonth === null) return [];
    return [
      {
        ...position,
        endMonth: parseTimelineMonth(position.endDate) ?? currentMonth,
        startMonth,
      },
    ];
  });

  if (timelinePositions.length === 0) return null;

  const firstMonth = Math.min(...timelinePositions.map(({ startMonth }) => startMonth));
  const lastMonth = Math.max(...timelinePositions.map(({ endMonth }) => endMonth));
  const firstYear = Math.floor(firstMonth / monthsPerYear);
  const lastYear = Math.floor(lastMonth / monthsPerYear);
  const rangeStart = firstYear * monthsPerYear;
  const rangeEnd = (lastYear + 1) * monthsPerYear;
  const monthCount = rangeEnd - rangeStart;
  const ticks = createTimelineTicks(firstYear, lastYear);

  return (
    <VStack
      aria-label={m.cv_experience_timeline()}
      as="figure"
      className="min-w-0"
      data-experience-timeline=""
      gap="x4"
    >
      <Box className="relative h-6 text-caption text-text-tertiary tabular-nums">
        {ticks.map((year) => (
          <span
            className="absolute bottom-0"
            key={year}
            style={{ left: `${timelineTickOffset(year, firstYear, lastYear)}%` }}
          >
            {year}
          </span>
        ))}
      </Box>
      <VStack
        className="relative rounded-control border border-stroke-neutral bg-background-layer px-dimension-3 py-dimension-3"
        gap="x2"
      >
        {ticks.slice(1).map((year) => (
          <span
            aria-hidden="true"
            className="absolute inset-y-2 border-stroke-neutral border-l"
            key={year}
            style={{ left: `${timelineTickOffset(year, firstYear, lastYear)}%` }}
          />
        ))}
        {timelinePositions.map((position, index) => {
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
                style={timelineBarStyle(position, rangeStart, monthCount)}
              />
            </Box>
          );
        })}
      </VStack>
      <VStack as="figcaption" gap="x2.5">
        {timelinePositions.map((position, index) => {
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

function parseTimelineMonth(value?: string | null) {
  if (!value) return null;
  const match = /^(\d{4})(?:-(\d{2}))?$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2] ?? "1");
  if (!Number.isInteger(year) || month < 1 || month > 12) return null;
  return year * monthsPerYear + month - 1;
}

function createTimelineTicks(firstYear: number, lastYear: number) {
  if (firstYear === lastYear) return [firstYear];
  const step = Math.max(1, Math.ceil((lastYear - firstYear) / 4));
  const ticks = Array.from(
    { length: Math.floor((lastYear - firstYear) / step) + 1 },
    (_, index) => firstYear + index * step,
  );
  if (ticks.at(-1) !== lastYear) ticks.push(lastYear);
  return ticks;
}

function timelineTickOffset(year: number, firstYear: number, lastYear: number) {
  if (firstYear === lastYear) return 0;
  return ((year - firstYear) / (lastYear + 1 - firstYear)) * 100;
}

function timelineOffset(month: number, rangeStart: number, monthCount: number) {
  return ((month - rangeStart) / monthCount) * 100;
}

function timelineBarStyle(
  position: TimelinePosition,
  rangeStart: number,
  monthCount: number,
): CSSProperties {
  const start = Math.max(position.startMonth, rangeStart);
  const end = Math.max(start, position.endMonth + (position.endDate ? 0 : 1));
  return {
    left: `${timelineOffset(start, rangeStart, monthCount)}%`,
    width: `${((end - start) / monthCount) * 100}%`,
  };
}
