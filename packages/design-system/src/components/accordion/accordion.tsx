import { Accordion as BaseAccordion, type AccordionRoot } from "@base-ui/react/accordion";
import { ChevronDownIcon } from "@working-cv/icon";
import type { ComponentProps } from "react";
import { cn } from "../../cn";
import styles from "./accordion.module.css";

function Root<Value = string>({ className, ...props }: AccordionRoot.Props<Value>) {
  return <BaseAccordion.Root className={cn("w-full", className)} {...props} />;
}

function Item({ className, ...props }: ComponentProps<typeof BaseAccordion.Item>) {
  return (
    <BaseAccordion.Item
      className={cn("border-stroke-neutral border-b first:border-t", className)}
      {...props}
    />
  );
}

function Header({ className, ...props }: ComponentProps<typeof BaseAccordion.Header>) {
  return <BaseAccordion.Header className={cn("m-0", className)} {...props} />;
}

function Trigger({ className, ...props }: ComponentProps<typeof BaseAccordion.Trigger>) {
  return (
    <BaseAccordion.Trigger
      className={cn(
        "group/accordion-trigger flex min-h-control-height-xxlarge w-full cursor-pointer touch-manipulation items-center justify-between gap-dimension-4 bg-transparent py-dimension-3 text-left text-body font-medium text-foreground-neutral wrap-anywhere outline-[length:var(--focus-ring-width)] outline-offset-[var(--focus-ring-width)] outline-transparent transition-[outline-color] duration-[var(--motion-duration-fast)] ease-easing-standard focus-visible:outline-focus-ring-color motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}

function Chevron({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-component-icon-small shrink-0 items-center justify-center text-foreground-muted transition-[color,transform] duration-[var(--motion-duration-normal)] ease-easing-standard group-hover/accordion-trigger:text-foreground-neutral -rotate-90 group-data-[panel-open]/accordion-trigger:rotate-0 group-data-[panel-open]/accordion-trigger:text-foreground-neutral motion-reduce:transition-none [&>svg]:size-full",
        className,
      )}
      {...props}
    >
      <ChevronDownIcon />
    </span>
  );
}

function Panel({ children, className, ...props }: ComponentProps<typeof BaseAccordion.Panel>) {
  return (
    <BaseAccordion.Panel data-accordion-panel="" className={cn(styles.panel, className)} {...props}>
      <div className="min-h-0 overflow-hidden" data-accordion-panel-content="">
        {children}
      </div>
    </BaseAccordion.Panel>
  );
}

export const Accordion = {
  Chevron,
  Header,
  Item,
  Panel,
  Root,
  Trigger,
};
