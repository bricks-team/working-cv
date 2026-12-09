import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "@working-cv/icon";
import { IconButton } from "../button";
import { HStack } from "../../layout";
import styles from "./date-picker.module.css";

export interface CalendarHeaderProps {
  expanded: boolean;
  label: string;
  nextDisabled: boolean;
  nextLabel: string;
  onNext: () => void;
  onPrevious: () => void;
  onToggle: () => void;
  previousDisabled: boolean;
  previousLabel: string;
  toggleLabel: string;
  wheelId: string;
}

export function CalendarHeader({
  expanded,
  label,
  nextDisabled,
  nextLabel,
  onNext,
  onPrevious,
  onToggle,
  previousDisabled,
  previousLabel,
  toggleLabel,
  wheelId,
}: CalendarHeaderProps) {
  return (
    <HStack align="center" justify="between">
      <button
        aria-controls={wheelId}
        aria-expanded={expanded}
        aria-label={toggleLabel}
        className={`cursor-pointer select-none ${styles.headerButton}`}
        onClick={onToggle}
        type="button"
      >
        <span>{label}</span>
        <ChevronDownIcon className={styles.headerChevron} />
      </button>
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
    </HStack>
  );
}
