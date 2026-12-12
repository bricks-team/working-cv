import type { CvPosition } from "@working-cv/cv-document";
import { Box, Button, Dialog, HStack, Switch, VStack } from "@working-cv/design-system";
import { useCallback, useState } from "react";
import { ExperienceTimeline } from "~/components/experience-timeline";
import { m } from "~/paraglide/messages";

interface ExperienceTimelineSettingProps {
  readonly onChange: (visible: boolean) => Promise<boolean | void>;
  readonly positions: CvPosition[];
  readonly visible: boolean;
}

export function ExperienceTimelineSetting({
  onChange,
  positions,
  visible,
}: ExperienceTimelineSettingProps) {
  const [updating, setUpdating] = useState(false);
  const title = m.profile_form_experience_timeline_preview_title();

  const updateVisibility = useCallback(
    async (nextVisible: boolean) => {
      setUpdating(true);
      try {
        await onChange(nextVisible);
      } finally {
        setUpdating(false);
      }
    },
    [onChange],
  );

  return (
    <Dialog.Root>
      <VStack
        className="rounded-container border border-border bg-background-layer-elevated p-dimension-5"
        gap="x3"
        data-telemetry-shown="dashboard.experience_timeline.setting"
      >
        <HStack align="start" gap="x4" justify="between">
          <Box className="min-w-0 flex-1">
            <p className="text-label font-medium">{m.profile_form_experience_timeline()}</p>
            <p className="mt-dimension-1 text-body-small text-foreground-muted break-keep wrap-anywhere">
              {m.profile_form_experience_timeline_description()}
            </p>
          </Box>
          <Switch
            aria-label={m.profile_form_experience_timeline()}
            checked={visible}
            data-telemetry-click="dashboard.experience_timeline.visibility"
            disabled={updating}
            onCheckedChange={(checked) => void updateVisibility(checked)}
          />
        </HStack>
        <Dialog.Trigger
          render={
            <Button
              className="-ml-dimension-2-5 self-start border-0"
              data-telemetry-click="dashboard.experience_timeline.preview"
              size="small"
              type="button"
              variant="ghost"
            />
          }
        >
          {m.profile_form_experience_timeline_preview()}
        </Dialog.Trigger>
      </VStack>

      <Dialog.Content size="medium">
        <Dialog.Close aria-label={m.accessibility_dialog_close({ title })} />
        <Dialog.Header>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>
            {m.profile_form_experience_timeline_preview_description()}
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Body>
          {positions.some((position) => position.startDate) ? (
            <Box className="rounded-container bg-background-neutral-weak p-dimension-4 sm:p-dimension-5">
              <ExperienceTimeline positions={positions} />
            </Box>
          ) : (
            <VStack
              align="start"
              className="rounded-container bg-background-neutral-weak px-dimension-4 py-dimension-6 text-left sm:px-dimension-5 sm:py-dimension-8"
              gap="x2"
            >
              <p className="text-label font-medium">
                {m.profile_form_experience_timeline_preview_empty_title()}
              </p>
              <p className="max-w-sm text-body-small text-foreground-muted">
                {m.profile_form_experience_timeline_preview_empty_description()}
              </p>
            </VStack>
          )}
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
}
