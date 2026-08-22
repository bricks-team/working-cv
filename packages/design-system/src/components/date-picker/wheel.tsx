/* oxlint-disable jsx-a11y/prefer-tag-over-role -- A scroll-snapping wheel column cannot be an input element. */
import { useCallback, useEffect, useRef, type KeyboardEvent } from "react";
import styles from "./date-picker.module.css";

const ITEM_SIZE = 44;
const VISIBLE_ITEMS = 7;
const SETTLE_DELAY = 120;

export interface WheelOption {
  label: string;
  value: number;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * One scroll-snapping column of the year and month panel. The column is a plain
 * scroller so touch momentum stays native; the committed value is whatever row
 * the scroll settles on.
 */
function WheelColumn({
  label,
  onValueChange,
  options,
  value,
}: {
  label: string;
  onValueChange: (value: number) => void;
  options: readonly WheelOption[];
  value: number;
}) {
  const columnRef = useRef<HTMLDivElement>(null);
  const settleRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  const scrollToIndex = useCallback((next: number, smooth: boolean) => {
    const column = columnRef.current;
    if (!column) return;
    const top = next * ITEM_SIZE;
    // Not every runtime implements the scroll API, so fall back to the offset.
    if (typeof column.scrollTo === "function") {
      column.scrollTo({ behavior: smooth ? "smooth" : "auto", top });
      return;
    }
    column.scrollTop = top;
  }, []);

  // Opening the panel, or a value changed elsewhere, parks the column on its row.
  useEffect(() => {
    scrollToIndex(index, false);
  }, [index, scrollToIndex]);

  useEffect(() => () => clearTimeout(settleRef.current), []);

  const settle = () => {
    const column = columnRef.current;
    if (!column) return;
    const nearest = Math.min(
      options.length - 1,
      Math.max(0, Math.round(column.scrollTop / ITEM_SIZE)),
    );
    const next = options[nearest];
    if (next && next.value !== value) onValueChange(next.value);
  };

  const scheduleSettle = () => {
    clearTimeout(settleRef.current);
    settleRef.current = setTimeout(settle, SETTLE_DELAY);
  };

  const moveTo = (next: number, event: KeyboardEvent<HTMLDivElement>) => {
    const bounded = Math.min(options.length - 1, Math.max(0, next));
    event.preventDefault();
    scrollToIndex(bounded, !(prefersReducedMotion() || event.repeat));
    scheduleSettle();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowUp") moveTo(index - 1, event);
    if (event.key === "ArrowDown") moveTo(index + 1, event);
    if (event.key === "Home") moveTo(0, event);
    if (event.key === "End") moveTo(options.length - 1, event);
  };

  return (
    <div
      aria-label={label}
      aria-valuemax={options.length - 1}
      aria-valuemin={0}
      aria-valuenow={index}
      aria-valuetext={options[index]?.label}
      className={styles.wheelColumn}
      onKeyDown={handleKeyDown}
      onScroll={scheduleSettle}
      ref={columnRef}
      role="spinbutton"
      tabIndex={0}
    >
      {options.map((option, optionIndex) => (
        <button
          aria-hidden="true"
          className={styles.wheelItem}
          data-wheel-selected={option.value === value ? "" : undefined}
          key={option.value}
          onClick={() => {
            scrollToIndex(optionIndex, !prefersReducedMotion());
            scheduleSettle();
          }}
          tabIndex={-1}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export interface WheelColumnSpec {
  label: string;
  onChange: (value: number) => void;
  options: readonly WheelOption[];
  value: number;
}

export interface WheelPanelProps {
  id: string;
  label: string;
  month?: WheelColumnSpec;
  year: WheelColumnSpec;
}

/** The scrollable year, and optionally month, panel that replaces the grid. */
export function WheelPanel({ id, label, month, year }: WheelPanelProps) {
  return (
    <section aria-label={label} className={styles.wheel} id={id}>
      <div className={styles.wheelColumns} style={{ height: `${ITEM_SIZE * VISIBLE_ITEMS}px` }}>
        <div aria-hidden="true" className={styles.wheelIndicator} />
        <WheelColumn
          label={year.label}
          onValueChange={year.onChange}
          options={year.options}
          value={year.value}
        />
        {month ? (
          <WheelColumn
            label={month.label}
            onValueChange={month.onChange}
            options={month.options}
            value={month.value}
          />
        ) : null}
      </div>
    </section>
  );
}

export { ITEM_SIZE as WHEEL_ITEM_SIZE, VISIBLE_ITEMS as WHEEL_VISIBLE_ITEMS };
