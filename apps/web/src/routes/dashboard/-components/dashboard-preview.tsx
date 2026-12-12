import {
  type CvDocument,
  createEmptyCvDocument,
  parseCvDocumentPayload,
  parseCvDocument,
} from "@working-cv/cv-document";
import { useLazyLoadQuery } from "react-relay";
import ReviewSource, {
  type PublicationSourceReviewQuery,
} from "~/__generated__/PublicationSourceReviewQuery.graphql";
import { useState } from "react";
import { Button, Callout, Dialog, VStack } from "@working-cv/design-system";
import { reviewCvPublication, type CvReviewSection } from "~/lib/cv-review";
import { toCvViewData } from "~/lib/public-cv";
import { CvView } from "~/components/cv-view";
import { m } from "~/paraglide/messages";

interface PreviewProps {
  readonly document: CvDocument;
  readonly avatarUrl?: string;
  readonly username: string;
  readonly publishedPayload?: string | null;
  readonly localImageUrls?: Readonly<Record<string, string>>;
}

function sectionLabels(): Record<CvReviewSection, string> {
  return {
    profile: m.cv_edit_profile(),
    positions: m.cv_experience(),
    projects: m.cv_projects(),
    educations: m.cv_education(),
    certifications: m.cv_certifications(),
    papers: m.cv_papers(),
    awards: m.cv_awards(),
    appearance: m.dashboard_review_appearance(),
    sectionLayout: m.cv_section_layout(),
  };
}

export function CvPreviewDialog({
  document,
  avatarUrl,
  username,
  publishedPayload,
  open,
  onOpenChange,
  onConfirm,
  confirmLabel,
  localImageUrls,
}: PreviewProps & {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onConfirm?: () => Promise<boolean>;
  readonly confirmLabel?: string;
}) {
  const [status, setStatus] = useState<"idle" | "publishing" | "failed">("idle");
  const publishing = status === "publishing";
  const published = publishedPayload ? parseCvDocument(JSON.parse(publishedPayload)) : null;
  const review = reviewCvPublication(document, published);
  const labels = sectionLabels();
  const visible = review.document;
  const confirm = async () => {
    if (!onConfirm || publishing) return;
    setStatus("publishing");
    try {
      const succeeded = await onConfirm();
      setStatus(succeeded ? "idle" : "failed");
      if (succeeded) onOpenChange(false);
    } catch {
      setStatus("failed");
    }
  };
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!publishing) {
          setStatus("idle");
          onOpenChange(nextOpen);
        }
      }}
    >
      <Dialog.Content size="large">
        <Dialog.Close aria-label={m.dashboard_review_close()} disabled={publishing} />
        <Dialog.Header>
          <Dialog.Title>{m.dashboard_review_title()}</Dialog.Title>
          <Dialog.Description>{m.dashboard_review_description()}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Body>
          <VStack gap="x3">
            <Callout
              tone="neutral"
              title={m.dashboard_review_changes()}
              description={
                <>
                  <span className="block text-pretty break-keep wrap-anywhere">
                    {review.changedSections.length
                      ? review.changedSections.map((section) => labels[section]).join(" · ")
                      : m.dashboard_review_unchanged()}
                  </span>
                  {review.hiddenCount > 0 ? (
                    <strong className="mt-dimension-2 block text-pretty break-keep wrap-anywhere">
                      {m.dashboard_review_hidden({ count: review.hiddenCount })}
                    </strong>
                  ) : null}
                </>
              }
            />
            {status === "failed" ? (
              <Callout role="alert" tone="critical">
                {m.dashboard_review_failed()}
              </Callout>
            ) : null}
            <CvView
              {...toCvViewData(visible)}
              avatarUrl={avatarUrl}
              layout="dialog"
              privateImages
              localImageUrls={localImageUrls}
              username={username}
            />
          </VStack>
        </Dialog.Body>
        <Dialog.Footer>
          <Button
            disabled={publishing}
            onClick={() => onOpenChange(false)}
            type="button"
            variant="ghost"
          >
            {m.dashboard_review_close()}
          </Button>
          {onConfirm ? (
            <Button loading={publishing} onClick={() => void confirm()} type="button">
              {confirmLabel ?? m.dashboard_onboarding_review()}
            </Button>
          ) : null}
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

export function PublicationSourceReview({
  resumeId,
  onClose,
  onConfirm,
  ...props
}: Omit<PreviewProps, "document"> & {
  resumeId: string | null;
  onClose: () => void;
  onConfirm: (revision: number) => Promise<boolean>;
}) {
  const { viewer } = useLazyLoadQuery<PublicationSourceReviewQuery>(
    ReviewSource,
    { resumeId },
    { fetchPolicy: "network-only" },
  );
  const stored = viewer?.document;
  if (!viewer || (resumeId && !stored)) throw new Error("Selected résumé is unavailable");
  return (
    <CvPreviewDialog
      {...props}
      open
      document={
        stored ? parseCvDocumentPayload(stored.payload, stored.version) : createEmptyCvDocument()
      }
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onConfirm={() => onConfirm(stored?.revision ?? 0)}
      confirmLabel={m.publication_source_confirm()}
    />
  );
}
