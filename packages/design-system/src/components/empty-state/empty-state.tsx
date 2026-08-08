import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../cn";
import { Box, VStack } from "../../layout";

export interface EmptyStateProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  action?: ReactNode;
  description?: ReactNode;
  title: ReactNode;
}

export function EmptyState({ action, className, description, title, ...props }: EmptyStateProps) {
  return (
    <VStack
      {...props}
      align="start"
      className={cn(
        "rounded-container border border-stroke-neutral border-dashed bg-background-layer px-4 py-4",
        className,
      )}
    >
      <h3 className="font-semibold text-body-small text-foreground-neutral">{title}</h3>
      {description ? (
        <p className="mt-1 text-pretty text-body-small text-foreground-muted">{description}</p>
      ) : null}
      {action ? <Box className="mt-3">{action}</Box> : null}
    </VStack>
  );
}
