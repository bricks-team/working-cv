import { CheckIcon, CloseIcon } from "@working-cv/icon";
import { Toast } from "@base-ui/react/toast";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cn } from "../../cn";
import { HStack } from "../../layout";
import styles from "./snackbar.module.css";

export type SnackbarVariant = "danger" | "positive";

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

interface SnackbarProps extends Omit<ComponentProps<"div">, "children"> {
  closeLabel: string;
  message: string;
  onClose: () => void;
  open?: boolean;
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

function Snackbar({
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
      aria-live={open ? ({ danger: "assertive", positive: "polite" } as const)[variant] : undefined}
      data-snackbar-content=""
      data-state={open ? "open" : "closed"}
      className={cn(
        "pointer-events-auto relative w-full rounded-control py-dimension-2 pr-dimension-2 pl-dimension-3 text-body-small leading-5 shadow-elevation-overlay outline-none",
        variant === "danger"
          ? "bg-background-critical text-foreground-on-critical"
          : "bg-background-neutral-inverted text-foreground-neutral-inverted",
        className,
      )}
      gap="x2"
      role={open ? { danger: "alert", positive: "status" }[variant] : undefined}
    >
      {variant === "positive" ? (
        <span
          aria-hidden="true"
          className="inline-flex size-component-icon-small shrink-0 items-center justify-center [&>svg]:size-full"
        >
          <CheckIcon />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">{message}</span>
      <button
        aria-label={closeLabel}
        className={cn(
          "select-none relative inline-flex size-dimension-7 shrink-0 cursor-pointer items-center justify-center rounded-control-small border-0 bg-transparent text-current outline-none transition-colors before:absolute before:-inset-dimension-2 before:content-[''] focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none [&>svg]:size-component-icon-small",
          variant === "danger"
            ? "[@media(hover:hover)]:hover:bg-white/15"
            : "[@media(hover:hover)]:hover:bg-background-neutral-inverted-pressed",
        )}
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
  return (
    <Toast.Provider limit={3} timeout={defaultTimeout}>
      <SnackbarManager closeLabel={closeLabel}>{children}</SnackbarManager>
    </Toast.Provider>
  );
}

interface SnackbarData {
  variant: SnackbarVariant;
}

interface SnackbarManagerProps {
  children: ReactNode;
  closeLabel: string;
}

function SnackbarManager({ children, closeLabel }: SnackbarManagerProps) {
  const { add, close, toasts } = Toast.useToastManager<SnackbarData>();
  const create = useCallback(
    ({ message, timeout, variant = "positive" }: CreateSnackbarOptions) =>
      add({
        data: { variant },
        description: message,
        priority: variant === "danger" ? "high" : "low",
        timeout,
        type: variant,
      }),
    [add],
  );
  const contextValue = useMemo(() => ({ close, create }), [close, create]);

  return (
    <SnackbarContext value={contextValue}>
      {children}
      <Toast.Portal>
        <Toast.Viewport
          className="pointer-events-none fixed inset-x-0 top-0 z-toast h-0 outline-none"
          data-testid="snackbar-region"
        >
          {toasts.map((toast) => {
            const variant = toast.data?.variant ?? "positive";
            const open = toast.transitionStatus !== "ending";
            const message = typeof toast.description === "string" ? toast.description : "";
            return (
              <Toast.Root
                className={styles.root}
                data-snackbar=""
                data-state={open ? "open" : "closed"}
                key={toast.id}
                swipeDirection={["up", "right"]}
                toast={toast}
              >
                <Snackbar
                  closeLabel={closeLabel}
                  message={message}
                  onClose={() => close(toast.id)}
                  open={open}
                  variant={variant}
                />
              </Toast.Root>
            );
          })}
        </Toast.Viewport>
      </Toast.Portal>
    </SnackbarContext>
  );
}
