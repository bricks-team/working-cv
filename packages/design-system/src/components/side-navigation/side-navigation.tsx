import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { useRender } from "@base-ui/react/use-render";
import {
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
  type Ref,
  type UIEvent,
} from "react";
import { cn } from "../../cn";
import { Box, Flex, VStack } from "../../layout";

interface NavigationContextValue {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

const NavigationContext = createContext<NavigationContextValue | null>(null);

function useNavigation() {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error("SideNavigation components must be used within SideNavigation.Provider");
  }
  return context;
}

export interface SideNavigationProviderProps {
  children: ReactNode;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

function Provider({
  children,
  collapsed: controlled,
  defaultCollapsed = false,
  onCollapsedChange,
}: SideNavigationProviderProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultCollapsed);
  const collapsed = controlled ?? uncontrolled;
  const isControlled = controlled !== undefined;
  const setCollapsed = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolled(next);
      onCollapsedChange?.(next);
    },
    [isControlled, onCollapsedChange],
  );

  const onBreakpointChange = useRef(setCollapsed);
  useLayoutEffect(() => {
    onBreakpointChange.current = setCollapsed;
  }, [setCollapsed]);

  useEffect(() => {
    if (isControlled || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(min-width: 1024px)");
    const handleChange = (event: MediaQueryListEvent) => onBreakpointChange.current(!event.matches);
    if (!media.matches) onBreakpointChange.current(true);
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [isControlled]);

  const value = useMemo(() => ({ collapsed, setCollapsed }), [collapsed, setCollapsed]);

  return <NavigationContext value={value}>{children}</NavigationContext>;
}

type SideNavigationTone = "neutral" | "transparent";

interface SideNavigationRootProps extends ComponentProps<"nav"> {
  tone?: SideNavigationTone;
}

const Root = forwardRef<HTMLElement, SideNavigationRootProps>(
  ({ className, tone = "neutral", ...props }, ref) => {
    const { collapsed } = useNavigation();
    return (
      <nav
        className={cn(
          "group/side-navigation relative flex h-full shrink-0 flex-col overflow-x-hidden text-foreground-neutral transition-[width] duration-normal motion-reduce:transition-none",
          collapsed ? "w-side-navigation-width-collapsed" : "w-side-navigation-width-expanded",
          tone === "neutral" &&
            "bg-background-side-navigation shadow-[inset_-1px_0_0_0_var(--stroke-neutral-muted)]",
          className,
        )}
        data-side-navigation-state={collapsed ? "collapsed" : "expanded"}
        ref={ref}
        {...props}
      />
    );
  },
);
Root.displayName = "SideNavigation.Root";

const Header = forwardRef<HTMLDivElement, ComponentProps<"div">>(({ className, ...props }, ref) => (
  <Box
    className={cn("box-border min-h-dimension-13 shrink-0 p-2", className)}
    ref={ref}
    {...props}
  />
));
Header.displayName = "SideNavigation.Header";

const Trigger = forwardRef<HTMLButtonElement, ComponentProps<"button">>(
  ({ className, onClick, type = "button", ...props }, ref) => {
    const { collapsed, setCollapsed } = useNavigation();
    return (
      <button
        aria-expanded={!collapsed}
        className={cn(
          "absolute top-2 right-2 inline-flex aspect-square size-control-height-medium cursor-pointer items-center justify-center rounded-control-small border-0 bg-transparent p-0 text-foreground-placeholder outline-none transition-[color,right,transform] duration-normal [@media(hover:hover)]:hover:bg-background-transparent-hover active:bg-background-transparent-pressed focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:right-1/2 group-data-[side-navigation-state=collapsed]/side-navigation:translate-x-1/2 [&>svg]:size-4",
          className,
        )}
        data-side-navigation-state={collapsed ? "collapsed" : "expanded"}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) {
            setCollapsed(!collapsed);
          }
        }}
        ref={ref}
        type={type}
        {...props}
      />
    );
  },
);
Trigger.displayName = "SideNavigation.Trigger";

const Content = forwardRef<HTMLDivElement, ComponentProps<"div">>(
  ({ className, onScroll, ...props }, forwardedRef) => {
    const [scrolled, setScrolled] = useState(false);

    const observeScroll = useCallback((element: HTMLDivElement | null) => {
      if (!element) return;
      const check = () => setScrolled(element.scrollTop > 0);
      check();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(check);
      observer.observe(element);
      return () => observer.disconnect();
    }, []);

    return useRender({
      ref: [observeScroll, forwardedRef],
      props: {
        className: cn(
          "flex min-h-0 flex-1 flex-col gap-dimension-2 overflow-y-auto px-dimension-2 pt-dimension-2 pb-dimension-6 [scrollbar-color:var(--background-side-navigation-scrollbar)_transparent] [scrollbar-width:thin] transition-[gap,box-shadow,padding] duration-normal motion-reduce:transition-none data-[scrolled]:shadow-[inset_0_1px_0_0_var(--stroke-neutral-muted)] group-data-[side-navigation-state=collapsed]/side-navigation:gap-0 group-data-[side-navigation-state=collapsed]/side-navigation:px-dimension-2-5 group-data-[side-navigation-state=collapsed]/side-navigation:[scrollbar-width:none]",
          className,
        ),
        "data-scrolled": scrolled ? "" : undefined,
        onScroll(event: UIEvent<HTMLDivElement>) {
          setScrolled(event.currentTarget.scrollTop > 0);
          onScroll?.(event);
        },
        ...props,
      },
    });
  },
);
Content.displayName = "SideNavigation.Content";

const Footer = forwardRef<HTMLDivElement, ComponentProps<"div">>(({ className, ...props }, ref) => (
  <Box
    className={cn(
      "flex shrink-0 flex-col gap-dimension-1 p-dimension-2 empty:hidden transition-[padding] duration-normal motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:px-dimension-2-5",
      className,
    )}
    ref={ref}
    {...props}
  />
));
Footer.displayName = "SideNavigation.Footer";

const Group = forwardRef<HTMLDivElement, ComponentProps<"div">>(({ className, ...props }, ref) => (
  <VStack className={className} gap="x1" ref={ref} {...props} />
));
Group.displayName = "SideNavigation.Group";

const GroupLabel = forwardRef<HTMLDivElement, ComponentProps<"div">>(
  ({ className, ...props }, ref) => (
    <Flex
      align="center"
      className={cn(
        "pointer-events-none h-dimension-8 shrink-0 truncate px-dimension-2 text-body-small font-semibold text-foreground-muted opacity-100 transition-[margin,opacity] duration-normal motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:-mt-dimension-8 group-data-[side-navigation-state=collapsed]/side-navigation:opacity-0",
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
GroupLabel.displayName = "SideNavigation.GroupLabel";

interface ItemContextValue {
  current: boolean;
  disabled: boolean;
}

const ItemContext = createContext<ItemContextValue>({ current: false, disabled: false });

type ItemRenderElement = ReactElement<{
  "aria-disabled"?: boolean;
  "aria-current"?: "page";
  "data-current"?: string;
  "data-disabled"?: string;
  disabled?: boolean;
  className?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  ref?: Ref<HTMLElement>;
  tabIndex?: number;
}>;

interface SideNavigationItemProps extends Omit<
  ComponentProps<"button">,
  "children" | "onClick" | "ref"
> {
  children?: ReactNode;
  current?: boolean;
  onClick?: MouseEventHandler<HTMLElement>;
  render?: ItemRenderElement;
}

const itemClassName =
  "group/side-navigation-item relative flex h-control-height-medium w-full shrink-0 items-center gap-dimension-2 overflow-hidden rounded-navigation-item border-0 bg-transparent px-dimension-2 text-left outline-none transition-[background-color,transform] duration-fast ease-easing-standard [scroll-margin-block:var(--dimension-2)_var(--dimension-6)] motion-reduce:transition-none before:absolute before:inset-0 before:rounded-navigation-item before:transition-[background-color,box-shadow] before:duration-fast [@media(hover:hover)]:hover:not-disabled:before:bg-background-transparent-hover motion-safe:active:not-disabled:scale-[0.99] active:not-disabled:before:bg-background-transparent-pressed focus-visible:before:ring-[length:var(--focus-ring-width)] focus-visible:before:ring-inset focus-visible:before:ring-focus-ring-color disabled:cursor-not-allowed data-[disabled]:cursor-not-allowed data-[current]:before:bg-background-transparent-selected data-[current]:active:not-disabled:before:bg-background-transparent-selected-pressed";

const Item = forwardRef<HTMLElement, SideNavigationItemProps>(
  ({ children, className, current = false, disabled = false, onClick, render, ...props }, ref) => {
    const state = useMemo(() => ({ current, disabled }), [current, disabled]);
    const handleClick: MouseEventHandler<HTMLElement> = (event) => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      render?.props.onClick?.(event);
      if (!event.defaultPrevented) onClick?.(event);
    };
    const sharedProps = {
      ...props,
      "aria-current": current ? ("page" as const) : undefined,
      "data-current": current ? "" : undefined,
      "data-disabled": disabled ? "" : undefined,
      "data-side-navigation-item": "",
      className: cn(itemClassName, className, render?.props.className),
      onClick: handleClick,
    };

    const element =
      render && isValidElement(render) ? (
        cloneElement(
          render,
          {
            ...sharedProps,
            "aria-disabled": disabled || undefined,
            tabIndex: disabled ? -1 : (render.props.tabIndex ?? props.tabIndex),
          },
          children,
        )
      ) : (
        <button
          {...sharedProps}
          disabled={disabled}
          onClick={handleClick as MouseEventHandler<HTMLButtonElement>}
          type="button"
        >
          {children}
        </button>
      );

    const item = useRender({ render: element, ref });
    return <ItemContext value={state}>{item}</ItemContext>;
  },
);
Item.displayName = "SideNavigation.Item";

const ItemLabel = forwardRef<HTMLSpanElement, ComponentProps<"span">>(
  ({ className, ...props }, ref) => {
    const { current, disabled } = useContext(ItemContext);
    return (
      <span
        className={cn(
          "relative min-w-0 flex-1 truncate pl-dimension-9 text-body-small font-medium text-foreground-muted transition-[color,opacity] duration-normal motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:opacity-0",
          current && "text-foreground-neutral",
          disabled && "text-foreground-disabled",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
ItemLabel.displayName = "SideNavigation.ItemLabel";

interface SideNavigationItemIconProps extends Omit<ComponentProps<"span">, "children"> {
  svg: ReactNode;
}

const ItemPrefixIcon = forwardRef<HTMLSpanElement, SideNavigationItemIconProps>(
  ({ className, svg, ...props }, ref) => {
    const { current, disabled } = useContext(ItemContext);
    return (
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1/2 left-dimension-2 z-10 inline-flex size-component-icon-medium -translate-y-1/2 shrink-0 text-foreground-placeholder transition-colors duration-normal motion-reduce:transition-none [&>svg]:size-full",
          current && "text-foreground-neutral",
          disabled && "text-foreground-disabled",
          className,
        )}
        ref={ref}
        {...props}
      >
        {svg}
      </span>
    );
  },
);
ItemPrefixIcon.displayName = "SideNavigation.ItemPrefixIcon";

const ItemSuffixIcon = forwardRef<HTMLSpanElement, SideNavigationItemIconProps>(
  ({ className, svg, ...props }, ref) => (
    <span
      aria-hidden="true"
      className={cn(
        "relative z-10 inline-flex size-component-icon-small shrink-0 rotate-180 text-foreground-placeholder transition-[transform,opacity] duration-normal motion-reduce:transition-none group-data-[open]/side-navigation-item:rotate-0 group-data-[side-navigation-state=collapsed]/side-navigation:opacity-0 [&>svg]:size-full",
        className,
      )}
      ref={ref}
      {...props}
    >
      {svg}
    </span>
  ),
);
ItemSuffixIcon.displayName = "SideNavigation.ItemSuffixIcon";

interface CollapsibleContextValue {
  disabled: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
}

const CollapsibleContext = createContext<CollapsibleContextValue | null>(null);

function useCollapsible() {
  const context = useContext(CollapsibleContext);
  if (!context) {
    throw new Error(
      "SideNavigation collapsible components must be used within ItemCollapsibleRoot",
    );
  }
  return context;
}

interface SideNavigationItemCollapsibleRootProps extends ComponentProps<"div"> {
  defaultOpen?: boolean;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
}

const ItemCollapsibleRoot = forwardRef<HTMLDivElement, SideNavigationItemCollapsibleRootProps>(
  (
    { children, defaultOpen = false, disabled = false, onOpenChange, open: controlled, ...props },
    ref,
  ) => {
    const { collapsed } = useNavigation();
    const [uncontrolled, setUncontrolled] = useState(defaultOpen);
    const effectiveOpen = !collapsed && (controlled ?? uncontrolled);
    const setOpen = useCallback(
      (next: boolean) => {
        if (controlled === undefined) setUncontrolled(next);
        onOpenChange?.(next);
      },
      [controlled, onOpenChange],
    );
    const value = useMemo(
      () => ({ disabled, open: effectiveOpen, setOpen }),
      [disabled, effectiveOpen, setOpen],
    );

    return (
      <CollapsibleContext value={value}>
        <BaseCollapsible.Root disabled={disabled} open={effectiveOpen} ref={ref} {...props}>
          {children}
        </BaseCollapsible.Root>
      </CollapsibleContext>
    );
  },
);
ItemCollapsibleRoot.displayName = "SideNavigation.ItemCollapsibleRoot";

interface SideNavigationItemCollapsibleTriggerProps extends Omit<
  ComponentProps<"button">,
  "disabled"
> {
  current?: boolean;
  disabled?: boolean;
}

const ItemCollapsibleTrigger = forwardRef<
  HTMLButtonElement,
  SideNavigationItemCollapsibleTriggerProps
>(({ children, className, current = false, disabled: disabledProp, onClick, ...props }, ref) => {
  const collapsible = useCollapsible();
  const disabled = disabledProp ?? collapsible.disabled;
  const itemState = useMemo(() => ({ current, disabled }), [current, disabled]);
  return (
    <ItemContext value={itemState}>
      <button
        {...props}
        aria-current={current ? "page" : undefined}
        aria-expanded={collapsible.open}
        className={cn(itemClassName, className)}
        data-current={current ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        data-open={collapsible.open ? "" : undefined}
        disabled={disabled}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) collapsible.setOpen(!collapsible.open);
        }}
        ref={ref}
        type="button"
      >
        {children}
      </button>
    </ItemContext>
  );
});
ItemCollapsibleTrigger.displayName = "SideNavigation.ItemCollapsibleTrigger";

type SideNavigationItemCollapsibleContentProps = Omit<
  ComponentProps<"div">,
  "aria-hidden" | "inert"
>;

const ItemCollapsibleContent = forwardRef<
  HTMLDivElement,
  SideNavigationItemCollapsibleContentProps
>(({ className, ...props }, ref) => {
  const { open } = useCollapsible();

  return (
    <BaseCollapsible.Panel
      {...props}
      className={cn(
        "h-[var(--collapsible-panel-height)] overflow-hidden transition-[height,opacity] duration-normal data-starting-style:h-0 data-starting-style:opacity-0 data-ending-style:h-0 data-ending-style:opacity-0 motion-reduce:transition-none",
        className,
      )}
      aria-hidden={!open}
      data-collapsible=""
      inert={!open}
      keepMounted
      ref={ref}
    />
  );
});
ItemCollapsibleContent.displayName = "SideNavigation.ItemCollapsibleContent";

const Inset = forwardRef<HTMLDivElement, ComponentProps<"div">>(({ className, ...props }, ref) => (
  <Box className={cn("min-w-0 flex-1 grow", className)} ref={ref} {...props} />
));
Inset.displayName = "SideNavigation.Inset";

export const SideNavigation = {
  Content,
  Footer,
  Group,
  GroupLabel,
  Header,
  Inset,
  Item,
  ItemCollapsibleContent,
  ItemCollapsibleRoot,
  ItemCollapsibleTrigger,
  ItemLabel,
  ItemPrefixIcon,
  ItemSuffixIcon,
  Provider,
  Root,
  Trigger,
};
