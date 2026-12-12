import { Box, Checkbox } from "@working-cv/design-system";

export function ImportSelectionItem({
  checked,
  description,
  label,
  onCheckedChange,
}: {
  readonly checked: boolean;
  readonly description?: string | null;
  readonly label: string;
  readonly onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <Checkbox
      checked={checked}
      className="w-full min-h-dimension-11 items-start rounded-container px-dimension-2 py-dimension-2 hover:bg-background-transparent-hover"
      label={
        <Box className="min-w-0 wrap-anywhere">
          <p className="text-label font-medium">{label}</p>
          {description ? (
            <p className="mt-dimension-0-5 line-clamp-2 text-body-small text-foreground-muted">
              {description}
            </p>
          ) : null}
        </Box>
      }
      onCheckedChange={onCheckedChange}
    />
  );
}
