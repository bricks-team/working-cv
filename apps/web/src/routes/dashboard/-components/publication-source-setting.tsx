import { Button, Select, useSnackbar } from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import { useState } from "react";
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
import { DashboardDeferredContent } from "./dashboard-deferred-content";
import { useUnsavedWork } from "./editor-changes";

const loadReview = async () => ({
  default: (await import("./dashboard-preview")).PublicationSourceReview,
});

type SourceInput = PublicationSourceSetMutation["variables"]["input"];

export function PublicationSourceSetting({
  viewer,
  username,
  avatarUrl,
}: {
  readonly viewer: PublicationSource_viewer$key;
  readonly username: string;
  readonly avatarUrl?: string;
}) {
  const { publicationResumeId, savedVersions, shareToken, publicSnapshot } = useFragment(
    SourceFragment,
    viewer,
  );
  const [commit, saving] = useMutation<PublicationSourceSetMutation>(SetSource);
  const [review, setReview] = useState<{ input: SourceInput; previousPayload: string } | null>(
    null,
  );
  const { create } = useSnackbar();
  useUnsavedWork("saving:publication-source", saving);

  function save(input: SourceInput) {
    return new Promise<boolean>((resolve) => {
      const fail = (conflict: boolean) => {
        create({
          message: conflict ? m.dashboard_save_conflict() : m.dashboard_errors_publish_failed(),
          variant: "danger",
        });
        resolve(false);
      };
      commit({
        variables: { input },
        onCompleted: (response, errors) => {
          if (
            errors?.length ||
            !response.setPublicationResume ||
            response.setPublicationResume.publicationResumeId !== input.resumeId
          ) {
            fail(Boolean(errors?.some(isConflict)));
            return;
          }
          trackMutation("dashboard.publication.source");
          create({ message: m.publication_source_saved() });
          resolve(true);
        },
        onError: () => fail(false),
      });
    });
  }

  return (
    <>
      <Select.Root
        value={publicationResumeId ?? ""}
        disabled={saving}
        onValueChange={(value) => {
          if (typeof value !== "string" || value === (publicationResumeId ?? "")) return;
          const input: SourceInput = {
            resumeId: value || null,
            expectedResumeId: publicationResumeId ?? null,
          };
          if (publicSnapshot) {
            setReview({
              input: {
                ...input,
                expectedPublication: {
                  shareToken,
                  publicUrlEnabled: publicSnapshot.publicUrlEnabled,
                },
              },
              previousPayload: publicSnapshot.payload,
            });
          } else {
            void save(input);
          }
        }}
      >
        <Select.Trigger
          aria-label={m.publication_source_title()}
          aria-describedby="publication-source-description"
          render={
            <Button
              className="w-fit max-w-[min(100%,24rem)] min-w-0 [&>span]:min-w-0"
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
      {review && (
        <DashboardDeferredContent
          load={loadReview}
          onCancel={() => setReview(null)}
          componentProps={{
            resumeId: review.input.resumeId ?? null,
            username,
            avatarUrl,
            publishedPayload: review.previousPayload,
            onClose: () => setReview(null),
            onConfirm: (expectedRevision: number) => save({ ...review.input, expectedRevision }),
          }}
        />
      )}
    </>
  );
}
