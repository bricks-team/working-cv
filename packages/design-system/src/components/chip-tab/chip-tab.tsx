import { Tabs } from "@base-ui/react/tabs";
import { createContext, use, type ComponentProps } from "react";
import { cn } from "../../cn";

export type ChipTabSize = "medium" | "large";

const SizeContext = createContext<ChipTabSize>("medium");

const triggerClasses =
  "inline-flex max-w-full cursor-pointer select-none items-center justify-center wrap-anywhere rounded-pill bg-background-neutral-weak font-medium text-foreground-neutral outline-[length:var(--focus-ring-width)] outline-offset-[var(--focus-ring-width)] outline-transparent transition-[background-color,color] duration-fast ease-easing-standard motion-reduce:transition-none focus-visible:outline-focus-ring-color active:bg-background-neutral-weak-pressed aria-selected:bg-background-neutral-inverted aria-selected:text-foreground-neutral-inverted aria-selected:active:bg-background-neutral-inverted-pressed aria-disabled:cursor-not-allowed aria-disabled:opacity-50 [@media(hover:hover)]:hover:bg-background-neutral-weak-hover [@media(hover:hover)]:aria-selected:hover:bg-background-neutral-inverted-pressed";

const triggerSizeClasses: Record<ChipTabSize, string> = {
  large:
    "min-h-control-height-large min-w-dimension-13 px-dimension-4 py-dimension-2-5 text-body-small leading-5",
  medium:
    "min-h-control-height-medium min-w-dimension-12 px-dimension-3-5 py-dimension-2 text-body-small leading-5",
};

interface ChipTabRootProps extends ComponentProps<typeof Tabs.Root> {
  readonly size?: ChipTabSize;
}

function Root({ size = "medium", ...props }: ChipTabRootProps) {
  return (
    <SizeContext value={size}>
      <Tabs.Root {...props} />
    </SizeContext>
  );
}

function List({ className, ...props }: ComponentProps<typeof Tabs.List>) {
  return (
    <Tabs.List
      className={cn("inline-flex max-w-full flex-wrap gap-between-chips", className)}
      {...props}
    />
  );
}

function Trigger({ className, ...props }: ComponentProps<typeof Tabs.Tab>) {
  return (
    <Tabs.Tab
      className={cn(triggerClasses, triggerSizeClasses[use(SizeContext)], className)}
      {...props}
    />
  );
}

function Panel({ className, ...props }: ComponentProps<typeof Tabs.Panel>) {
  return (
    <Tabs.Panel
      className={cn(
        "outline-[length:var(--focus-ring-width)] outline-offset-[var(--focus-ring-width)] outline-transparent focus-visible:outline-focus-ring-color [&[inert]]:hidden",
        className,
      )}
      {...props}
    />
  );
}

export const ChipTab = {
  List,
  Panel,
  Root,
  Trigger,
};
