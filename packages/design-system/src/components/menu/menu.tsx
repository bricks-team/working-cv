import { Menu as BaseMenu } from "@base-ui/react/menu";
import { CheckIcon } from "@working-cv/icon";
import { type ComponentProps, type ReactNode } from "react";
import { cn } from "../../cn";
import {
  anchoredFloatingSurfaceMotionClassName,
  floatingSurfaceBaseClassName,
} from "../../recipes/floating-surface";
import { Spinner } from "../spinner";

type PositioningProps = Pick<
  ComponentProps<typeof BaseMenu.Positioner>,
  "align" | "alignOffset" | "anchor" | "arrowPadding" | "side" | "sideOffset"
>;

export interface MenuContentProps extends ComponentProps<typeof BaseMenu.Popup>, PositioningProps {
  matchReferenceWidth?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  positionerClassName?: string;
}

function Content({
  align,
  alignOffset,
  anchor,
  arrowPadding,
  className,
  loading = false,
  loadingLabel = "Loading",
  matchReferenceWidth = false,
  positionerClassName,
  side,
  sideOffset = 8,
  ...props
}: MenuContentProps) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner
        className={cn("z-dropdown", positionerClassName)}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        arrowPadding={arrowPadding}
        side={side}
        sideOffset={sideOffset}
      >
        <BaseMenu.Popup
          className={cn(
            floatingSurfaceBaseClassName,
            "z-dropdown w-60 max-h-[min(var(--available-height),30rem)] overflow-y-auto rounded-overlay scroll-py-dimension-2 p-dimension-2 text-body-small font-normal shadow-elevation-overlay",
            anchoredFloatingSurfaceMotionClassName,
            matchReferenceWidth && "min-w-[var(--anchor-width)]",
            className,
          )}
          {...props}
          aria-busy={loading || undefined}
          aria-label={loading ? loadingLabel : props["aria-label"]}
        >
          {loading ? (
            <span className="flex min-h-control-height-medium items-center justify-center p-dimension-2">
              <Spinner aria-hidden="true" label="" size="small" variant="secondary" />
            </span>
          ) : (
            props.children
          )}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

type ItemProps = Omit<ComponentProps<typeof BaseMenu.Item>, "prefix"> & {
  prefix?: ReactNode;
  suffix?: ReactNode;
};

function Item({ children, className, prefix, suffix, ...props }: ItemProps) {
  return (
    <BaseMenu.Item
      className={cn(
        "flex min-h-control-height-medium cursor-default items-center gap-dimension-2 rounded-item px-dimension-3 py-dimension-2 text-body-small font-normal outline-none transition-colors duration-fast ease-easing-standard data-[disabled]:text-foreground-disabled data-[highlighted]:bg-background-transparent-pressed motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      {prefix ? (
        <span aria-hidden="true" className="inline-flex shrink-0 text-foreground-neutral">
          {prefix}
        </span>
      ) : null}
      {children}
      {suffix ? (
        <span className="ml-auto inline-flex shrink-0 text-foreground-muted">{suffix}</span>
      ) : null}
    </BaseMenu.Item>
  );
}

const selectableItemClassName =
  "grid min-h-control-height-medium min-w-0 cursor-default grid-cols-[minmax(0,1fr)_auto] items-center gap-dimension-2 rounded-item px-dimension-3 py-dimension-2 text-body-small font-normal outline-none transition-colors duration-fast ease-easing-standard data-[disabled]:text-foreground-disabled data-[highlighted]:bg-background-transparent-pressed motion-reduce:transition-none";

type CheckboxItemProps = ComponentProps<typeof BaseMenu.CheckboxItem> & {
  prefix?: ReactNode;
};

function CheckboxItem({ children, className, prefix, ...props }: CheckboxItemProps) {
  return (
    <BaseMenu.CheckboxItem className={cn(selectableItemClassName, className)} {...props}>
      <span className="flex min-w-0 items-center gap-dimension-2">
        {prefix ? (
          <span className="inline-flex shrink-0 text-foreground-neutral">{prefix}</span>
        ) : null}
        {children}
      </span>
      <BaseMenu.CheckboxItemIndicator
        aria-hidden="true"
        className="inline-flex size-component-icon-small items-center justify-center"
        data-menu-indicator=""
      >
        <CheckIcon size={14} />
      </BaseMenu.CheckboxItemIndicator>
    </BaseMenu.CheckboxItem>
  );
}

type RadioItemProps = ComponentProps<typeof BaseMenu.RadioItem> & {
  prefix?: ReactNode;
};

function RadioItem({ children, className, prefix, ...props }: RadioItemProps) {
  return (
    <BaseMenu.RadioItem className={cn(selectableItemClassName, className)} {...props}>
      <span className="flex min-w-0 items-center gap-dimension-2">
        {prefix ? (
          <span className="inline-flex shrink-0 text-foreground-neutral">{prefix}</span>
        ) : null}
        {children}
      </span>
      <BaseMenu.RadioItemIndicator
        aria-hidden="true"
        className="inline-flex size-component-icon-small items-center justify-center"
        data-menu-indicator=""
      >
        <span className="size-dimension-2 rounded-pill bg-foreground-neutral" />
      </BaseMenu.RadioItemIndicator>
    </BaseMenu.RadioItem>
  );
}

function GroupLabel({ className, ...props }: ComponentProps<typeof BaseMenu.GroupLabel>) {
  return (
    <BaseMenu.GroupLabel
      className={cn(
        "px-dimension-3 py-dimension-2 text-body-small font-normal text-foreground-muted",
        className,
      )}
      {...props}
    />
  );
}

function Separator({ className, ...props }: ComponentProps<typeof BaseMenu.Separator>) {
  return (
    <BaseMenu.Separator
      className={cn("my-dimension-1 h-px bg-stroke-neutral", className)}
      {...props}
    />
  );
}

export const Menu = Object.assign(BaseMenu.Root, {
  Arrow: BaseMenu.Arrow,
  CheckboxItem,
  Content,
  Group: BaseMenu.Group,
  GroupLabel,
  Item,
  RadioGroup: BaseMenu.RadioGroup,
  RadioItem,
  Root: BaseMenu.Root,
  Separator,
  Trigger: BaseMenu.Trigger,
});
