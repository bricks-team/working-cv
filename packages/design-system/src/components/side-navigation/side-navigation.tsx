"use client";

import {
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
  type Ref,
  type TransitionEvent,
} from "react";
import { cn } from "../../cn";

type CollapsedUpdater = boolean | ((previous: boolean) => boolean);

interface NavigationContextValue {
  collapsed: boolean;
  setCollapsed: (value: CollapsedUpdater) => void;
  setTransitioning: (transitioning: boolean) => void;
  transitioning: boolean;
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
  const [transitioning, setTransitioning] = useState(false);
  const collapsed = controlled ?? uncontrolled;
  const collapsedRef = useRef(collapsed);
  collapsedRef.current = collapsed;

  const setCollapsed = useCallback(
    (value: CollapsedUpdater) => {
      const next = typeof value === "function" ? value(collapsedRef.current) : value;
      if (controlled === undefined) {
        setUncontrolled(next);
      }
      onCollapsedChange?.(next);
    },
    [controlled, onCollapsedChange],
  );

  useEffect(() => {
    if (controlled !== undefined || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(min-width: 1024px)");
    const syncCollapsed = (matches: boolean) => setCollapsed(!matches);
    const handleChange = (event: MediaQueryListEvent) => syncCollapsed(event.matches);
    if (!media.matches) setCollapsed(true);
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [controlled, setCollapsed]);

  const previousCollapsed = useRef(collapsed);
  useEffect(() => {
    if (previousCollapsed.current !== collapsed) {
      previousCollapsed.current = collapsed;
      setTransitioning(true);
    }
  }, [collapsed]);

  const value = useMemo(
    () => ({ collapsed, setCollapsed, setTransitioning, transitioning }),
    [collapsed, setCollapsed, transitioning],
  );

  return <NavigationContext value={value}>{children}</NavigationContext>;
}

export type SideNavigationTone = "neutral" | "transparent";

export interface SideNavigationRootProps extends ComponentProps<"nav"> {
  tone?: SideNavigationTone;
}

const Root = forwardRef<HTMLElement, SideNavigationRootProps>(
  ({ className, onTransitionCancel, onTransitionEnd, tone = "neutral", ...props }, ref) => {
    const { collapsed, setTransitioning } = useNavigation();
    const settleTransition = (event: TransitionEvent<HTMLElement>) => {
      if (event.target === event.currentTarget) {
        setTransitioning(false);
      }
    };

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
        onTransitionCancel={(event) => {
          onTransitionCancel?.(event);
          settleTransition(event);
        }}
        onTransitionEnd={(event) => {
          onTransitionEnd?.(event);
          settleTransition(event);
        }}
        ref={ref}
        {...props}
      />
    );
  },
);
Root.displayName = "SideNavigation.Root";

const Header = forwardRef<HTMLDivElement, ComponentProps<"div">>(({ className, ...props }, ref) => (
  <div className={cn("box-border min-h-16 shrink-0 p-2", className)} ref={ref} {...props} />
));
Header.displayName = "SideNavigation.Header";

const Trigger = forwardRef<HTMLButtonElement, ComponentProps<"button">>(
  ({ className, onClick, type = "button", ...props }, ref) => {
    const { collapsed, setCollapsed } = useNavigation();
    return (
      <button
        className={cn(
          "absolute top-3 right-3 inline-flex aspect-square size-9 cursor-pointer items-center justify-center rounded-control-small border-0 bg-transparent p-0 text-foreground-placeholder outline-none transition-[right,background-color] duration-normal [@media(hover:hover)]:hover:bg-background-transparent-hover active:bg-background-transparent-pressed focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:right-2 [&>svg]:size-4",
          className,
        )}
        data-side-navigation-state={collapsed ? "collapsed" : "expanded"}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) {
            setCollapsed((previous) => !previous);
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

function assignRef<Value>(ref: Ref<Value> | undefined, value: Value | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref) {
    ref.current = value;
  }
}

const Content = forwardRef<HTMLDivElement, ComponentProps<"div">>(
  ({ className, onScroll, ...props }, forwardedRef) => {
    const localRef = useRef<HTMLDivElement>(null);
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
      const element = localRef.current;
      if (!element) return;
      const check = () => setScrolled(element.scrollTop > 0);
      check();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(check);
      observer.observe(element);
      return () => observer.disconnect();
    }, []);

    return (
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pt-2 pb-6 [mask-image:linear-gradient(to_top,transparent_0,black_24px)] [scrollbar-color:var(--background-side-navigation-scrollbar)_transparent] [scrollbar-width:thin] transition-[gap,box-shadow] duration-normal motion-reduce:transition-none data-[scrolled]:shadow-[inset_0_1px_0_0_var(--stroke-neutral-muted)] group-data-[side-navigation-state=collapsed]/side-navigation:gap-0 group-data-[side-navigation-state=collapsed]/side-navigation:[scrollbar-width:none]",
          className,
        )}
        data-scrolled={scrolled ? "" : undefined}
        onScroll={(event) => {
          setScrolled(event.currentTarget.scrollTop > 0);
          onScroll?.(event);
        }}
        ref={(node) => {
          localRef.current = node;
          assignRef(forwardedRef, node);
        }}
        {...props}
      />
    );
  },
);
Content.displayName = "SideNavigation.Content";

const Footer = forwardRef<HTMLDivElement, ComponentProps<"div">>(({ className, ...props }, ref) => (
  <div className={cn("shrink-0 p-2 empty:hidden", className)} ref={ref} {...props} />
));
Footer.displayName = "SideNavigation.Footer";

const Group = forwardRef<HTMLDivElement, ComponentProps<"div">>(({ className, ...props }, ref) => (
  <div className={cn("flex flex-col", className)} ref={ref} {...props} />
));
Group.displayName = "SideNavigation.Group";

const GroupLabel = forwardRef<HTMLDivElement, ComponentProps<"div">>(
  ({ className, ...props }, ref) => (
    <div
      className={cn(
        "pointer-events-none truncate p-1.5 text-body-small font-semibold text-foreground-muted opacity-100 transition-[margin,opacity] duration-normal motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:-mt-8 group-data-[side-navigation-state=collapsed]/side-navigation:opacity-0",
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

export interface SideNavigationItemProps extends Omit<
  ComponentProps<"button">,
  "children" | "onClick" | "ref"
> {
  children?: ReactNode;
  current?: boolean;
  onClick?: MouseEventHandler<HTMLElement>;
  render?: ItemRenderElement;
}

const itemClassName =
  "group/side-navigation-item relative flex h-10 w-full items-center gap-3 overflow-hidden rounded-navigation-item border-0 bg-transparent px-2 text-left outline-none transition-[padding,background-color,width,height] duration-normal [scroll-margin-block:8px_24px] motion-reduce:transition-none before:absolute before:inset-0 before:rounded-navigation-item before:transition-[background-color,box-shadow] before:duration-normal [@media(hover:hover)]:hover:not-disabled:before:bg-background-transparent-hover active:not-disabled:before:bg-background-transparent-pressed focus-visible:before:ring-[length:var(--focus-ring-width)] focus-visible:before:ring-inset focus-visible:before:ring-focus-ring-color disabled:cursor-not-allowed data-[disabled]:cursor-not-allowed group-data-[side-navigation-state=collapsed]/side-navigation:mx-auto group-data-[side-navigation-state=collapsed]/side-navigation:aspect-square group-data-[side-navigation-state=collapsed]/side-navigation:h-10 group-data-[side-navigation-state=collapsed]/side-navigation:w-10 group-data-[side-navigation-state=collapsed]/side-navigation:justify-center group-data-[side-navigation-state=collapsed]/side-navigation:gap-0 group-data-[side-navigation-state=collapsed]/side-navigation:px-0 data-[current]:before:bg-background-transparent-selected data-[current]:active:not-disabled:before:bg-background-transparent-selected-pressed";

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
      className: cn(itemClassName, className, render?.props.className),
      onClick: handleClick,
    };

    const element =
      render && isValidElement(render) ? (
        cloneElement(render, {
          ...sharedProps,
          "aria-disabled": disabled || undefined,
          ref,
          tabIndex: disabled ? -1 : render.props.tabIndex,
        })
      ) : (
        <button
          {...sharedProps}
          disabled={disabled}
          onClick={handleClick as MouseEventHandler<HTMLButtonElement>}
          ref={ref as Ref<HTMLButtonElement>}
          type="button"
        />
      );

    return <ItemContext value={state}>{cloneElement(element, { children })}</ItemContext>;
  },
);
Item.displayName = "SideNavigation.Item";

const ItemLabel = forwardRef<HTMLSpanElement, ComponentProps<"span">>(
  ({ className, ...props }, ref) => {
    const { current, disabled } = useContext(ItemContext);
    return (
      <span
        className={cn(
          "relative min-w-0 flex-1 truncate p-1.5 pl-8 text-body-small font-medium text-foreground-muted transition-[color,opacity] duration-normal motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:opacity-0",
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

export interface SideNavigationItemIconProps extends Omit<ComponentProps<"span">, "children"> {
  svg: ReactNode;
}

const ItemPrefixIcon = forwardRef<HTMLSpanElement, SideNavigationItemIconProps>(
  ({ className, svg, ...props }, ref) => {
    const { current, disabled } = useContext(ItemContext);
    return (
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1/2 left-2 z-10 inline-flex size-5 -translate-y-1/2 shrink-0 text-foreground-placeholder transition-[color,left,transform] duration-normal motion-reduce:transition-none group-data-[side-navigation-state=collapsed]/side-navigation:left-1/2 group-data-[side-navigation-state=collapsed]/side-navigation:-translate-x-1/2 [&>svg]:size-full",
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
        "relative z-10 inline-flex size-4 shrink-0 rotate-180 text-foreground-placeholder transition-[transform,opacity] duration-normal motion-reduce:transition-none group-data-[open]/side-navigation-item:rotate-0 group-data-[side-navigation-state=collapsed]/side-navigation:opacity-0 [&>svg]:size-full",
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

export interface SideNavigationItemCollapsibleRootProps extends ComponentProps<"div"> {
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
    const { collapsed, transitioning } = useNavigation();
    const [uncontrolled, setUncontrolled] = useState(defaultOpen);
    const [mountReady, setMountReady] = useState(!collapsed && !transitioning);
    const userOpen = controlled ?? uncontrolled;

    useEffect(() => {
      setMountReady(!collapsed);
    }, [collapsed]);

    const effectiveOpen = collapsed ? false : mountReady ? userOpen : false;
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
        <div
          data-disabled={disabled ? "" : undefined}
          data-open={effectiveOpen ? "" : undefined}
          ref={ref}
          {...props}
        >
          {children}
        </div>
      </CollapsibleContext>
    );
  },
);
ItemCollapsibleRoot.displayName = "SideNavigation.ItemCollapsibleRoot";

export interface SideNavigationItemCollapsibleTriggerProps extends Omit<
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
>(({ className, style, ...props }, forwardedRef) => {
  const { open } = useCollapsible();
  const localRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const element = localRef.current;
    if (!element) return;
    const measure = () => setHeight(element.scrollHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      {...props}
      className={cn(
        "overflow-hidden opacity-0 transition-[height,opacity] duration-normal motion-reduce:transition-none data-[open]:opacity-100",
        className,
      )}
      aria-hidden={!open}
      data-collapsible=""
      data-open={open ? "" : undefined}
      inert={!open}
      ref={(node) => {
        localRef.current = node;
        assignRef(forwardedRef, node);
      }}
      style={
        {
          height: open ? `${height}px` : 0,
          ...style,
        } as CSSProperties
      }
    />
  );
});
ItemCollapsibleContent.displayName = "SideNavigation.ItemCollapsibleContent";

const Inset = forwardRef<HTMLDivElement, ComponentProps<"div">>(({ className, ...props }, ref) => (
  <div className={cn("min-w-0 flex-1 grow overflow-y-auto", className)} ref={ref} {...props} />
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
