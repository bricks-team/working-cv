import {
  Children,
  createContext,
  isValidElement,
  type ComponentProps,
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

const MeaningfulImageContext = createContext(false);
const ImageStatusContext = createContext<{
  status: "error" | "loaded" | "loading";
  setStatus: (status: "error" | "loaded") => void;
} | null>(null);

interface AvatarProps extends ComponentProps<"span"> {
  size?: AvatarSize;
}

function hasMeaningfulImage(children: ReactNode) {
  return Children.toArray(children).some(
    (child) =>
      isValidElement<ComponentProps<"img">>(child) &&
      child.type === AvatarImage &&
      Boolean(child.props.src && child.props.alt),
  );
}

function getImageSource(children: ReactNode) {
  const image = Children.toArray(children).find(
    (child) => isValidElement<ComponentProps<"img">>(child) && child.type === AvatarImage,
  );
  return isValidElement<ComponentProps<"img">>(image) ? image.props.src : undefined;
}

function AvatarRoot({ children, className, size = "36", style, ...props }: AvatarProps) {
  const meaningfulImage = hasMeaningfulImage(children);
  const imageSource = getImageSource(children);
  const [imageStatus, setImageStatus] = useState<"error" | "loaded" | "loading">(
    imageSource ? "loading" : "error",
  );

  const [previousSource, setPreviousSource] = useState(imageSource);
  if (previousSource !== imageSource) {
    setPreviousSource(imageSource);
    setImageStatus(imageSource ? "loading" : "error");
  }
  const imageStatusContext = useMemo(
    () => ({ setStatus: setImageStatus, status: imageStatus }),
    [imageStatus],
  );

  return (
    <ImageStatusContext value={imageStatusContext}>
      <MeaningfulImageContext value={meaningfulImage}>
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
      </MeaningfulImageContext>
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
        imageStatus?.status === "error" && "hidden",
        className,
      )}
      onError={(event) => {
        imageStatus?.setStatus("error");
        onError?.(event);
      }}
      onLoad={(event) => {
        imageStatus?.setStatus("loaded");
        onLoad?.(event);
      }}
      {...props}
    />
  );
}

function AvatarFallback({ className, ...props }: SlotProps) {
  const meaningfulImage = useContext(MeaningfulImageContext);
  const imageStatus = useContext(ImageStatusContext);

  return (
    <span
      {...props}
      aria-hidden={meaningfulImage && imageStatus?.status !== "error" ? true : undefined}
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
