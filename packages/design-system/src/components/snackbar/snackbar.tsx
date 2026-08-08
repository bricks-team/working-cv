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
import { Box, HStack, VStack } from "../../layout";
import styles from "./snackbar.module.css";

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
  open?: boolean;
  variant?: SnackbarVariant;
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);
const SNACKBAR_EXIT_DURATION_MS = 200;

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
  open = true,
  variant = "positive",
  ...props
}: SnackbarProps) {
  return (
    <HStack
      {...props}
      align="center"
      aria-hidden={open ? undefined : true}
      aria-live={open ? (variant === "critical" ? "assertive" : "polite") : undefined}
      data-snackbar=""
      data-state={open ? "open" : "closed"}
      className={cn(
        "pointer-events-auto relative w-full max-w-[22.25rem] -translate-y-dimension-2 rounded-control bg-background-neutral-inverted py-dimension-2 pr-dimension-2 pl-dimension-3 text-body-small text-foreground-neutral-inverted leading-5 opacity-0 shadow-elevation-overlay outline-none transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform data-[state=open]:translate-y-0 data-[state=open]:opacity-100 data-[state=closed]:duration-150 motion-reduce:transition-none",
        styles.root,
        className,
      )}
      gap="x2"
      role={open ? (variant === "critical" ? "alert" : "status") : undefined}
    >
      {variant === "positive" ? (
        <span
          aria-hidden="true"
          className="inline-flex size-4 shrink-0 items-center justify-center [&>svg]:size-full"
        >
          <CheckIcon />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">{message}</span>
      <button
        aria-label={closeLabel}
        className="relative inline-flex size-dimension-7 shrink-0 cursor-pointer items-center justify-center rounded-control-small border-0 bg-transparent text-current outline-none transition-colors before:absolute before:-inset-2 before:content-[''] [@media(hover:hover)]:hover:bg-background-neutral-inverted-pressed focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none [&>svg]:size-component-icon-small"
        onClick={onClose}
        type="button"
      >
        <CloseIcon aria-hidden="true" />
      </button>
    </HStack>
  );
}

export function SnackbarProvider({
  children,
  closeLabel,
  timeout: defaultTimeout = 4000,
}: SnackbarProviderProps) {
  const [messages, setMessages] = useState<Array<SnackbarMessage & { open: boolean }>>([]);
  const [paused, setPaused] = useState(false);
  const messagesRef = useRef<Array<SnackbarMessage & { open: boolean }>>([]);
  const nextId = useRef(0);
  const removalTimeouts = useRef(new Map<string, number>());

  const close = useCallback((id?: string) => {
    const target = id
      ? messagesRef.current.find((message) => message.id === id && message.open)
      : messagesRef.current.findLast((message) => message.open);
    if (!target) return;

    setMessages((previous) => {
      const next = previous.map((message) =>
        message.id === target.id ? { ...message, open: false } : message,
      );
      messagesRef.current = next;
      return next;
    });
    const existingTimeout = removalTimeouts.current.get(target.id);
    if (existingTimeout !== undefined) window.clearTimeout(existingTimeout);
    removalTimeouts.current.set(
      target.id,
      window.setTimeout(() => {
        setMessages((previous) => {
          const next = previous.filter((message) => message.id !== target.id);
          messagesRef.current = next;
          return next;
        });
        removalTimeouts.current.delete(target.id);
      }, SNACKBAR_EXIT_DURATION_MS),
    );
  }, []);

  const create = useCallback(
    ({ message, timeout = defaultTimeout, variant = "positive" }: CreateSnackbarOptions) => {
      const id = "snackbar-" + nextId.current++;
      const nextMessage = { id, message, open: true, timeout, variant };
      setMessages((previous) => {
        const next = [...previous, nextMessage];
        messagesRef.current = next;
        return next;
      });
      return id;
    },
    [defaultTimeout],
  );

  useEffect(
    () => () => {
      removalTimeouts.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
    },
    [],
  );
  const contextValue = useMemo(() => ({ close, create }), [close, create]);

  return (
    <SnackbarContext value={contextValue}>
      {children}
      <VStack
        align="center"
        data-testid="snackbar-region"
        className="pointer-events-none fixed inset-x-0 top-0 z-toast px-dimension-3 pt-[max(0.75rem,env(safe-area-inset-top))]"
        gap="x2"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
        }}
        onFocus={() => setPaused(true)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {messages.map((message) => (
          <SnackbarItem
            key={message.id}
            closeLabel={closeLabel}
            message={message}
            onClose={() => close(message.id)}
            paused={paused}
          />
        ))}
      </VStack>
    </SnackbarContext>
  );
}

interface SnackbarItemProps {
  closeLabel: string;
  message: SnackbarMessage & { open: boolean };
  onClose: () => void;
  paused: boolean;
}

function SnackbarItem({ closeLabel, message, onClose, paused }: SnackbarItemProps) {
  const timer = useRef({ remaining: message.timeout, startedAt: 0 });

  useEffect(() => {
    if (!message.open || paused) return;

    const activeTimer = timer.current;
    const startedAt = Date.now();
    activeTimer.startedAt = startedAt;
    const timeoutId = window.setTimeout(onClose, activeTimer.remaining);
    return () => {
      window.clearTimeout(timeoutId);
      if (activeTimer.startedAt === startedAt) {
        activeTimer.remaining = Math.max(0, activeTimer.remaining - (Date.now() - startedAt));
        activeTimer.startedAt = 0;
      }
    };
  }, [message.open, onClose, paused]);

  return (
    <Box
      className="grid w-full max-w-[22.25rem] grid-rows-[1fr] transition-[grid-template-rows] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] data-[state=closed]:grid-rows-[0fr] motion-reduce:transition-none"
      data-state={message.open ? "open" : "closed"}
    >
      <Box className="min-h-0 overflow-hidden">
        <Snackbar
          closeLabel={closeLabel}
          message={message.message}
          onClose={onClose}
          open={message.open}
          variant={message.variant}
        />
      </Box>
    </Box>
  );
}
