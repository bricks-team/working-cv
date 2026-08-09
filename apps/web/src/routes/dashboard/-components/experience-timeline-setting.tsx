import { Box, Button, Dialog, HStack, Switch, VStack } from "@working-cv/design-system";
import { useCallback, useState } from "react";
import { ExperienceTimeline } from "~/components/experience-timeline";
import type { PositionData } from "~/lib/types";
import { m } from "~/paraglide/messages";

interface ExperienceTimelineSettingProps {
  readonly onChange: (visible: boolean) => Promise<boolean | void>;
  readonly positions: PositionData[];
  readonly visible: boolean;
}

export function ExperienceTimelineSetting({
  onChange,
  positions,
  visible: initialVisible,
}: ExperienceTimelineSettingProps) {
  const [open, setOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [visible, setVisible] = useState(initialVisible);

  const updateVisibility = useCallback(
    async (nextVisible: boolean) => {
      setUpdating(true);
      try {
        const updated = await onChange(nextVisible);
        if (updated !== false) {
          setVisible(nextVisible);
        }
      } finally {
        setUpdating(false);
      }
    },
    [onChange],
  );

  return (
    <>
      <VStack
        className="rounded-container border border-border bg-background-layer-elevated p-dimension-5"
        gap="x3"
        data-telemetry-shown="dashboard.experience_timeline.setting"
      >
        <HStack align="start" gap="x4" justify="between">
          <Box className="min-w-0 flex-1">
            <p className="text-label font-medium">{m.profile_form_experience_timeline()}</p>
            <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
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
        <Button
          className="-ml-dimension-2 self-start"
          data-telemetry-click="dashboard.experience_timeline.preview"
          onClick={() => setOpen(true)}
          size="small"
          type="button"
          variant="ghost"
        >
          {m.profile_form_experience_timeline_preview()}
        </Button>
      </VStack>

      <Dialog.Root onOpenChange={setOpen} open={open}>
        <Dialog.Content size="medium">
          <Dialog.Close />
          <Dialog.Header>
            <Dialog.Title>{m.profile_form_experience_timeline_preview_title()}</Dialog.Title>
            <Dialog.Description>
              {m.profile_form_experience_timeline_preview_description()}
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Body className="pt-dimension-4">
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
                <p className="max-w-sm text-body-small text-foreground-neutral-subtle">
                  {m.profile_form_experience_timeline_preview_empty_description()}
                </p>
              </VStack>
            )}
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
