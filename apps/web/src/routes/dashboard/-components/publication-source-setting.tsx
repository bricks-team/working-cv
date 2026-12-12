import { Button, Select, useSnackbar } from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import { useFragment, useMutation } from "react-relay";
import SourceFragment, {
  type PublicationSource_viewer$key,
} from "~/__generated__/PublicationSource_viewer.graphql";
import SetSource, {
  type PublicationSourceSetMutation,
} from "~/__generated__/PublicationSourceSetMutation.graphql";
import { isConflict } from "~/lib/relay/is-conflict";
import { trackMutation } from "~/lib/telemetry";
import { m } from "~/paraglide/messages";
import { useUnsavedWork } from "./editor-changes";

export function PublicationSourceSetting({
  viewer,
}: {
  readonly viewer: PublicationSource_viewer$key;
}) {
  const { publicationResumeId, savedVersions, shareToken, publicSnapshot } = useFragment(
    SourceFragment,
    viewer,
  );
  const [commit, saving] = useMutation<PublicationSourceSetMutation>(SetSource);
  const { create } = useSnackbar();
  useUnsavedWork("saving:publication-source", saving);

  function fail(conflict: boolean) {
    create({
      message: conflict ? m.dashboard_save_conflict() : m.dashboard_errors_publish_failed(),
      variant: "danger",
    });
  }

  return (
    <Select.Root
      value={publicationResumeId ?? ""}
      disabled={saving}
      onValueChange={(value) => {
        if (saving || typeof value !== "string" || value === (publicationResumeId ?? "")) return;
        const resumeId = value || null;
        commit({
          variables: {
            input: {
              resumeId,
              expectedResumeId: publicationResumeId,
              expectedPublication: publicSnapshot
                ? { shareToken, publicUrlEnabled: publicSnapshot.publicUrlEnabled }
                : null,
            },
          },
          onCompleted: (response, errors) => {
            if (errors?.length || response.setPublicationResume?.publicationResumeId !== resumeId) {
              fail(Boolean(errors?.some(isConflict)));
              return;
            }
            trackMutation("dashboard.publication.source");
            create({ message: m.publication_source_saved() });
          },
          onError: () => fail(false),
        });
      }}
    >
      <Select.Trigger
        aria-label={m.publication_source_title()}
        aria-describedby="publication-source-description"
        render={
          <Button
            className="w-fit max-w-96 min-w-0 [&>span]:min-w-0"
            loading={saving}
            suffix={<SelectorIcon />}
            type="button"
            variant="outline"
            weight="regular"
          />
        }
      >
        <Select.Value className="block truncate">
          {savedVersions.find((entry) => entry.id === publicationResumeId)?.name ??
            m.workspace_resume_default()}
        </Select.Value>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner align="end">
          <Select.Popup className="max-w-[min(var(--available-width),24rem)]">
            <Select.List>
              <Select.Item value="">{m.workspace_resume_default()}</Select.Item>
              {savedVersions.map(({ id, name }) => (
                <Select.Item className="wrap-anywhere" key={id} value={id}>
                  {name}
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
