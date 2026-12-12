import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import styles from "./date-picker.module.css";

const ITEM_SIZE = 44;
const VISIBLE_ITEMS = 7;
const SETTLE_DELAY = 120;

export interface WheelOption {
  label: string;
  value: number;
}

function scrollToIndex(column: HTMLDivElement | null, index: number, smooth: boolean) {
  if (!column) return;
  const top = index * ITEM_SIZE;
  if (typeof column.scrollTo === "function") {
    column.scrollTo({ behavior: smooth ? "smooth" : "auto", top });
  } else {
    column.scrollTop = top;
  }
}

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
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onSettled = useRef<(column: HTMLDivElement) => void>(null);
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const keyIndex = useRef(index);

  useLayoutEffect(() => {
    onSettled.current = (column) => {
      const nearest = Math.min(
        options.length - 1,
        Math.max(0, Math.round(column.scrollTop / ITEM_SIZE)),
      );
      const next = options[nearest];
      if (next && next.value !== value) onValueChange(next.value);
    };
  }, [onValueChange, options, value]);

  useLayoutEffect(() => {
    keyIndex.current = index;
    scrollToIndex(columnRef.current, index, false);
    return () => clearTimeout(settleTimer.current);
  }, [index]);

  const scheduleSettle = () => {
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      if (columnRef.current) onSettled.current?.(columnRef.current);
    }, SETTLE_DELAY);
  };

  const moveTo = (next: number, event: KeyboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const option = options[next];
    if (!option || next === keyIndex.current) {
      scrollToIndex(columnRef.current, keyIndex.current, false);
      return;
    }
    keyIndex.current = next;
    onValueChange(option.value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowUp") moveTo(keyIndex.current - 1, event);
    if (event.key === "ArrowDown") moveTo(keyIndex.current + 1, event);
    if (event.key === "Home") moveTo(0, event);
    if (event.key === "End") moveTo(options.length - 1, event);
  };

  return (
    <>
      <input
        type="number"
        className="sr-only"
        aria-label={`${label}: ${options[index]?.label ?? value}`}
        min={options.at(0)?.value}
        max={options.at(-1)?.value}
        value={value}
        onKeyDown={handleKeyDown}
        onChange={(event) => {
          const option = options.find((item) => item.value === event.currentTarget.valueAsNumber);
          if (option) onValueChange(option.value);
        }}
      />
      <div className={styles.wheelColumn} onScroll={scheduleSettle} ref={columnRef}>
        {options.map((option, optionIndex) => (
          <button
            aria-hidden="true"
            className={styles.wheelItem}
            data-wheel-selected={option.value === value ? "" : undefined}
            key={option.value}
            onClick={() => {
              scrollToIndex(
                columnRef.current,
                optionIndex,
                !globalThis.window?.matchMedia("(prefers-reduced-motion: reduce)").matches,
              );
              scheduleSettle();
            }}
            tabIndex={-1}
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
    </>
  );
}

interface WheelColumnSpec {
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
