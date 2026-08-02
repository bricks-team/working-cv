"use client";

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { createContext, type ComponentProps, useContext, useId } from "react";
import { cn } from "../../cn";
import { shouldValidate } from "../../primitives/validation";

const DescriptionContext = createContext<string | null>(null);

function Root(props: ComponentProps<typeof BaseTooltip.Root>) {
  const descriptionId = useId();
  return (
    <DescriptionContext value={descriptionId}>
      <BaseTooltip.Root {...props} />
    </DescriptionContext>
  );
}

function Trigger({
  "aria-describedby": callerDescribedBy,
  ...props
}: ComponentProps<typeof BaseTooltip.Trigger>) {
  const descriptionId = useContext(DescriptionContext);
  if (shouldValidate() && !descriptionId) {
    throw new Error("Tooltip.Trigger must be used within Tooltip.Root.");
  }
  const describedBy = [callerDescribedBy, descriptionId].filter(Boolean).join(" ") || undefined;
  return <BaseTooltip.Trigger {...props} aria-describedby={describedBy} />;
}

type PositioningProps = Pick<
  ComponentProps<typeof BaseTooltip.Positioner>,
  "align" | "alignOffset" | "anchor" | "arrowPadding" | "side" | "sideOffset"
>;

function Content({
  align,
  alignOffset,
  anchor,
  arrowPadding,
  className,
  side,
  sideOffset = 8,
  ...props
}: ComponentProps<typeof BaseTooltip.Popup> & PositioningProps) {
  const descriptionId = useContext(DescriptionContext);
  if (shouldValidate() && !descriptionId) {
    throw new Error("Tooltip.Content must be used within Tooltip.Root.");
  }
  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner
        className="z-overlay"
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        arrowPadding={arrowPadding}
        side={side}
        sideOffset={sideOffset}
      >
        <BaseTooltip.Popup
          {...props}
          id={descriptionId ?? undefined}
          role="tooltip"
          className={cn(
            "z-overlay rounded-control-small bg-background-brand px-dimension-2 py-dimension-1 text-caption text-foreground-on-brand shadow-elevation-raised transition-[scale,opacity] duration-fast ease-easing-standard data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
        />
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}

export const Tooltip = Object.assign(Root, {
  Arrow: BaseTooltip.Arrow,
  Content,
  Provider: BaseTooltip.Provider,
  Root,
  Trigger,
});
