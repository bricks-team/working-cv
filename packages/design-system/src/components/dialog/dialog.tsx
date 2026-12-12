import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { CloseIcon } from "@working-cv/icon";
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  type UIEventHandler,
} from "react";
import { cn } from "../../cn";
import {
  floatingSurfaceBaseClassName,
  floatingSurfaceMotionClassName,
} from "../../recipes/floating-surface";
import { Box, HStack } from "../../layout";
import styles from "./dialog.module.css";

export type DialogSize = "large" | "medium" | "small";

const sizeClassNames: Record<DialogSize, string> = {
  large: "max-w-2xl max-sm:max-h-[calc(100dvh-var(--dimension-8))]",
  medium: "max-w-lg",
  small: "max-w-sm",
};

const DialogLayerContext = createContext(0);
type DialogBodyScrollContextValue = {
  bodyScrolled: boolean;
  setBodyScrolled: (bodyScrolled: boolean) => void;
};
const DialogBodyScrollContext = createContext<DialogBodyScrollContextValue>({
  bodyScrolled: false,
  setBodyScrolled: () => undefined,
});
type RootProps = ComponentProps<typeof BaseDialog.Root>;

function resetHorizontalViewportOffset() {
  if (typeof document !== "undefined") {
    document.documentElement.scrollLeft = 0;
  }
}

function Root({ onOpenChange, onOpenChangeComplete, ...props }: RootProps) {
  const handleOpenChange: NonNullable<RootProps["onOpenChange"]> = (open, eventDetails) => {
    if (!open) resetHorizontalViewportOffset();
    onOpenChange?.(open, eventDetails);
  };
  const handleOpenChangeComplete: NonNullable<RootProps["onOpenChangeComplete"]> = (open) => {
    if (!open) resetHorizontalViewportOffset();
    onOpenChangeComplete?.(open);
  };

  return (
    <BaseDialog.Root
      onOpenChange={handleOpenChange}
      onOpenChangeComplete={handleOpenChangeComplete}
      {...props}
    />
  );
}

function layerZIndex(base: "modal" | "overlay", layer: number) {
  return `calc(var(--z-${base}) + ${layer} * var(--z-index-dialog-layer-step))`;
}

function BodyScrollProvider({ children }: { children: ReactNode }) {
  const [bodyScrolled, setBodyScrolled] = useState(false);
  const value = useMemo(() => ({ bodyScrolled, setBodyScrolled }), [bodyScrolled]);
  return <DialogBodyScrollContext value={value}>{children}</DialogBodyScrollContext>;
}

function Content({
  children,
  className,
  size = "medium",
  style,
  ...props
}: ComponentProps<typeof BaseDialog.Popup> & { size?: DialogSize }) {
  const layer = useContext(DialogLayerContext);
  const backdropZIndex = layerZIndex("overlay", layer);
  const popupZIndex = layerZIndex("modal", layer);
  const floatingZIndex = `calc(${popupZIndex} + 1)`;
  const floatingLayerStyle = {
    "--z-index-dropdown": floatingZIndex,
    "--z-index-overlay": floatingZIndex,
  } as CSSProperties;

  return (
    <DialogLayerContext value={layer + 1}>
      <BaseDialog.Portal style={floatingLayerStyle}>
        <BaseDialog.Backdrop
          className="fixed inset-0 z-overlay bg-background-overlay transition-opacity duration-normal ease-easing-standard data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
          data-dialog-backdrop=""
          style={{ zIndex: backdropZIndex }}
        />
        <BaseDialog.Popup
          className={cn(
            floatingSurfaceBaseClassName,
            "fixed top-1/2 left-1/2 z-modal flex max-h-[85dvh] w-[calc(100vw-var(--dimension-8))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-overlay shadow-elevation-modal",
            floatingSurfaceMotionClassName,
            "duration-normal",
            sizeClassNames[size],
            className,
          )}
          style={
            typeof style === "function"
              ? (state) => ({ ...style(state), zIndex: popupZIndex })
              : { ...style, zIndex: popupZIndex }
          }
          {...props}
        >
          <BodyScrollProvider>{children}</BodyScrollProvider>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </DialogLayerContext>
  );
}

const Header = forwardRef<HTMLDivElement, ComponentProps<"div">>(({ className, ...props }, ref) => {
  const { bodyScrolled } = useContext(DialogBodyScrollContext);

  return (
    <Box
      data-dialog-header=""
      data-scrolled={bodyScrolled ? "" : undefined}
      className={cn(
        "shrink-0 border-b border-transparent px-dimension-5 pt-dimension-5 pr-dimension-16 pb-dimension-4 data-[scrolled]:border-stroke-neutral",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Header.displayName = "Dialog.Header";

const Body = forwardRef<HTMLDivElement, ComponentProps<"div">>(
  ({ children, className, onScroll, ...props }, ref) => {
    const { setBodyScrolled } = useContext(DialogBodyScrollContext);
    const [hasMoreBelow, setHasMoreBelow] = useState(false);
    const observeEnd = useCallback((end: HTMLDivElement | null) => {
      if (!end) return;
      const observer = new IntersectionObserver(
        (entries) => setHasMoreBelow(!entries.at(-1)?.isIntersecting),
        { root: end.parentElement },
      );
      observer.observe(end);
      return () => observer.disconnect();
    }, []);
    const handleScroll: UIEventHandler<HTMLDivElement> = (event) => {
      setBodyScrolled(event.currentTarget.scrollTop > 0);
      onScroll?.(event);
    };

    return (
      <Box
        data-dialog-body=""
        className={cn(
          hasMoreBelow && styles.scrollHint,
          "min-h-0 flex-1 overflow-y-auto overscroll-contain px-dimension-5 pb-[max(var(--dimension-5),env(safe-area-inset-bottom))]",
          className,
        )}
        onScroll={handleScroll}
        ref={ref}
        {...props}
      >
        {children}
        <div aria-hidden="true" ref={observeEnd} />
      </Box>
    );
  },
);
Body.displayName = "Dialog.Body";

const Footer = forwardRef<HTMLDivElement, ComponentProps<"div">>(({ className, ...props }, ref) => (
  <HStack
    align="center"
    data-dialog-footer=""
    className={cn(
      "shrink-0 flex-wrap border-stroke-neutral border-t bg-background-neutral px-dimension-5 py-dimension-4",
      className,
    )}
    gap="x3"
    justify="end"
    ref={ref}
    {...props}
  />
));
Footer.displayName = "Dialog.Footer";

function Close({
  "aria-label": ariaLabel,
  children,
  className,
  style,
  ...props
}: ComponentProps<typeof BaseDialog.Close>) {
  const iconOnly = children == null;
  let closeStyle = style;
  if (iconOnly && typeof style === "function") {
    closeStyle = (state) => ({
      minHeight: "var(--control-height-large)",
      minWidth: "var(--control-height-large)",
      ...style(state),
    });
  } else if (iconOnly && typeof style !== "function") {
    closeStyle = {
      minHeight: "var(--control-height-large)",
      minWidth: "var(--control-height-large)",
      ...style,
    };
  }
  return (
    <BaseDialog.Close
      {...props}
      aria-label={ariaLabel ?? (children ? undefined : "Close")}
      className={cn(
        "rounded-control-small text-foreground-muted outline-none hover:bg-background-transparent-hover data-[pressed]:bg-background-transparent-pressed focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color",
        iconOnly &&
          "absolute top-dimension-3 right-dimension-3 inline-flex items-center justify-center",
        className,
      )}
      style={closeStyle}
    >
      {children ?? <CloseIcon aria-hidden="true" size={16} />}
    </BaseDialog.Close>
  );
}

function Title({ className, ...props }: ComponentProps<typeof BaseDialog.Title>) {
  return (
    <BaseDialog.Title
      className={cn("text-heading font-semibold wrap-anywhere", className)}
      {...props}
    />
  );
}

function Description({ className, ...props }: ComponentProps<typeof BaseDialog.Description>) {
  return (
    <BaseDialog.Description
      className={cn("mt-dimension-1 text-body-small text-foreground-muted", className)}
      {...props}
    />
  );
}

export const Dialog = Object.assign(Root, {
  Body,
  Close,
  Content,
  Description,
  Footer,
  Header,
  Root,
  Title,
  Trigger: BaseDialog.Trigger,
});
