"use client";

import { CheckIcon, CloseIcon } from "@working-cv/icon";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cn } from "../../cn";

export type SnackbarVariant = "critical" | "positive";

export interface SnackbarMessage {
  id: string;
  message: string;
  timeout: number;
  variant: SnackbarVariant;
}

interface SnackbarContextValue {
  close: (id?: string) => void;
  create: (options: CreateSnackbarOptions) => string;
}

export interface CreateSnackbarOptions {
  message: string;
  timeout?: number;
  variant?: SnackbarVariant;
}

export interface SnackbarProviderProps {
  children: ReactNode;
  closeLabel: string;
  timeout?: number;
}

export interface SnackbarProps extends Omit<ComponentProps<"div">, "children"> {
  closeLabel: string;
  message: string;
  onClose: () => void;
  variant?: SnackbarVariant;
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

export function useSnackbar() {
  const context = useContext(SnackbarContext);
  if (!context) {
    throw new Error("Snackbar components must be used within SnackbarProvider");
  }
  return context;
}

export function Snackbar({
  className,
  closeLabel,
  message,
  onClose,
  variant = "positive",
  ...props
}: SnackbarProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div
      {...props}
      aria-live={variant === "critical" ? "assertive" : "polite"}
      data-mounted={mounted}
      data-state="open"
      className={cn(
        "pointer-events-auto flex w-full max-w-[22.25rem] items-center gap-dimension-2 rounded-control bg-background-neutral-inverted px-dimension-3 py-dimension-2 text-body-small text-foreground-neutral-inverted shadow-elevation-overlay outline-none opacity-100 translate-y-0 scale-100 transition-[opacity,transform] duration-fast ease-easing-standard data-[mounted=false]:translate-y-[-0.5rem] data-[mounted=false]:scale-[0.98] data-[mounted=false]:opacity-0 motion-reduce:transition-none",
        className,
      )}
      role={variant === "critical" ? "alert" : "status"}
    >
      {variant === "positive" ? (
        <span
          aria-hidden="true"
          className="inline-flex size-component-icon-medium shrink-0 items-center justify-center [&>svg]:size-full"
        >
          <CheckIcon />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">{message}</span>
      <button
        aria-label={closeLabel}
        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-control-small border-0 bg-transparent p-2.5 text-current outline-none transition-colors hover:bg-background-neutral-inverted-pressed focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none [&>svg]:size-4"
        onClick={onClose}
        type="button"
      >
        <CloseIcon aria-hidden="true" />
      </button>
    </div>
  );
}

export function SnackbarProvider({
  children,
  closeLabel,
  timeout: defaultTimeout = 4000,
}: SnackbarProviderProps) {
  const [current, setCurrent] = useState<SnackbarMessage | null>(null);
  const [paused, setPaused] = useState(false);
  const nextId = useRef(0);
  const timer = useRef({
    id: "",
    remaining: 0,
    startedAt: 0,
  });

  const close = useCallback((id?: string) => {
    setCurrent((previous) => (id == null || previous?.id === id ? null : previous));
  }, []);

  const create = useCallback(
    ({ message, timeout = defaultTimeout, variant = "positive" }: CreateSnackbarOptions) => {
      const id = "snackbar-" + nextId.current++;
      setCurrent({ id, message, timeout, variant });
      return id;
    },
    [defaultTimeout],
  );

  useEffect(() => {
    if (!current || paused) {
      return;
    }
    if (timer.current.id !== current.id) {
      timer.current = { id: current.id, remaining: current.timeout, startedAt: 0 };
    }
    const startedAt = Date.now();
    timer.current.startedAt = startedAt;
    const timeoutId = window.setTimeout(() => {
      timer.current.remaining = 0;
      timer.current.startedAt = 0;
      close(current.id);
    }, timer.current.remaining);
    return () => {
      window.clearTimeout(timeoutId);
      if (timer.current.id === current.id && timer.current.startedAt === startedAt) {
        timer.current.remaining = Math.max(0, timer.current.remaining - (Date.now() - startedAt));
        timer.current.startedAt = 0;
      }
    };
  }, [close, current, paused]);
  const contextValue = useMemo(() => ({ close, create }), [close, create]);

  return (
    <SnackbarContext value={contextValue}>
      {children}
      <div
        data-testid="snackbar-region"
        className="pointer-events-none fixed inset-x-0 top-0 z-toast flex justify-center px-4 pt-[max(1rem,env(safe-area-inset-top))]"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
        }}
        onFocus={() => setPaused(true)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {current ? (
          <Snackbar
            key={current.id}
            closeLabel={closeLabel}
            message={current.message}
            onClose={() => close(current.id)}
            variant={current.variant}
          />
        ) : null}
      </div>
    </SnackbarContext>
  );
}
