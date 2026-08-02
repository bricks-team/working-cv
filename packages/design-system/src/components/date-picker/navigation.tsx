import type { Locale } from "date-fns";
import { ChevronLeftIcon, ChevronRightIcon } from "@working-cv/icon";
import { IconButton } from "../button";
import { HStack } from "../../layout";

function NavigationButtons({
  nextLabel,
  nextDisabled,
  onNext,
  onPrevious,
  previousLabel,
  previousDisabled,
}: {
  nextLabel: string;
  nextDisabled: boolean;
  onNext: () => void;
  onPrevious: () => void;
  previousLabel: string;
  previousDisabled: boolean;
}) {
  return (
    <HStack gap="x1">
      <IconButton
        aria-label={previousLabel}
        disabled={previousDisabled}
        icon={<ChevronLeftIcon />}
        onClick={onPrevious}
        size="small"
      />
      <IconButton
        aria-label={nextLabel}
        disabled={nextDisabled}
        icon={<ChevronRightIcon />}
        onClick={onNext}
        size="small"
      />
    </HStack>
  );
}

export function CalendarHeader({
  date,
  decreaseMonth,
  decreaseYear,
  increaseMonth,
  increaseYear,
  locale,
  mode = "month",
  nextMonthButtonDisabled,
  nextYearButtonDisabled,
  nextLabel,
  prevMonthButtonDisabled,
  previousLabel,
  prevYearButtonDisabled,
}: {
  date: Date;
  decreaseMonth: () => void;
  decreaseYear: () => void;
  increaseMonth: () => void;
  increaseYear: () => void;
  locale: Locale;
  mode?: "month" | "year";
  nextLabel?: string;
  nextMonthButtonDisabled: boolean;
  nextYearButtonDisabled: boolean;
  previousLabel?: string;
  prevMonthButtonDisabled: boolean;
  prevYearButtonDisabled: boolean;
}) {
  const yearMode = mode === "year";
  const koreanLocale = locale.code?.startsWith("ko");
  return (
    <HStack align="center" justify="between">
      <span className="text-body-small font-semibold">
        {date.toLocaleDateString(locale.code ?? "ko-KR", {
          year: "numeric",
          ...(yearMode ? {} : { month: "long" }),
        })}
      </span>
      <NavigationButtons
        nextLabel={nextLabel ?? (koreanLocale ? "다음" : "Next")}
        nextDisabled={yearMode ? nextYearButtonDisabled : nextMonthButtonDisabled}
        onNext={yearMode ? increaseYear : increaseMonth}
        onPrevious={yearMode ? decreaseYear : decreaseMonth}
        previousLabel={previousLabel ?? (koreanLocale ? "이전" : "Previous")}
        previousDisabled={yearMode ? prevYearButtonDisabled : prevMonthButtonDisabled}
      />
    </HStack>
  );
}
