import {
  Children,
  createContext,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from "react";
import { cn } from "../../cn";

export type AvatarSize = "24" | "28" | "32" | "36" | "40" | "56";

const sizeValues: Record<AvatarSize, string> = {
  "24": "var(--dimension-6)",
  "28": "var(--dimension-7)",
  "32": "var(--dimension-8)",
  "36": "var(--dimension-9)",
  "40": "var(--dimension-10)",
  "56": "var(--dimension-14)",
};

const ImageStatusContext = createContext<{
  failed: boolean;
  hideFallback: boolean;
  setFailed: (failed: boolean) => void;
} | null>(null);

interface AvatarProps extends ComponentProps<"span"> {
  size?: AvatarSize;
}

function AvatarRoot({ children, className, size = "36", style, ...props }: AvatarProps) {
  const images = Children.toArray(children).filter(
    (child): child is ReactElement<ComponentProps<"img">> =>
      isValidElement(child) && child.type === AvatarImage,
  );
  const imageSource = images[0]?.props.src;
  const initiallyFailed = !imageSource;
  const [result, setResult] = useState<{ source?: string; failed: boolean } | null>(null);
  if (result && result.source !== imageSource) setResult(null);
  const failed = result?.failed ?? initiallyFailed;
  const hideFallback =
    !failed && images.some((image) => Boolean(image.props.src && image.props.alt));
  const imageStatusContext = useMemo(
    () => ({
      failed,
      hideFallback,
      setFailed: (next: boolean) =>
        setResult(next === initiallyFailed ? null : { source: imageSource, failed: next }),
    }),
    [failed, hideFallback, imageSource, initiallyFailed],
  );

  return (
    <ImageStatusContext value={imageStatusContext}>
      <span
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-pill bg-background-neutral text-caption font-medium text-foreground-muted",
          className,
        )}
        style={{ height: sizeValues[size], width: sizeValues[size], ...style }}
        {...props}
      >
        {children}
      </span>
    </ImageStatusContext>
  );
}

type AvatarImageProps = ComponentProps<"img">;

function AvatarImage({ alt = "", className, onError, onLoad, ...props }: AvatarImageProps) {
  const imageStatus = useContext(ImageStatusContext);
  return (
    <img
      alt={alt}
      className={cn(
        "absolute inset-0 h-full w-full object-cover",
        imageStatus?.failed && "hidden",
        className,
      )}
      onError={(event) => {
        imageStatus?.setFailed(true);
        onError?.(event);
      }}
      onLoad={(event) => {
        imageStatus?.setFailed(false);
        onLoad?.(event);
      }}
      {...props}
    />
  );
}

function AvatarFallback({ className, ...props }: SlotProps) {
  const imageStatus = useContext(ImageStatusContext);

  return (
    <span
      {...props}
      aria-hidden={imageStatus?.hideFallback || undefined}
      className={cn("inline-flex h-full w-full items-center justify-center", className)}
    />
  );
}

interface SlotProps extends Omit<ComponentProps<"span">, "aria-hidden"> {
  children: ReactNode;
}

export const Avatar = Object.assign(AvatarRoot, {
  Fallback: AvatarFallback,
  Image: AvatarImage,
});
