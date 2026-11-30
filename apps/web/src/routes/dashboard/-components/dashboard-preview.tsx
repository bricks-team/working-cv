import { type CvDocument, parseCvDocument } from "@working-cv/cv-document";
import { useState } from "react";
import { Button, Callout, Dialog, VStack } from "@working-cv/design-system";
import { reviewCvPublication, type CvReviewSection } from "~/lib/cv-review";
import { orderItems } from "~/lib/order-items";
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
  error: externalError,
  localImageUrls,
  failureLabel,
}: PreviewProps & {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onConfirm?: () => Promise<boolean>;
  readonly confirmLabel?: string;
  readonly error?: string | null;
  readonly failureLabel?: string;
}) {
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState(false);
  const published = publishedPayload ? parseCvDocument(JSON.parse(publishedPayload)) : null;
  const review = reviewCvPublication(document, published);
  const labels = sectionLabels();
  const visible = review.document;
  const confirm = async () => {
    if (!onConfirm || publishing) return;
    setPublishing(true);
    setError(false);
    try {
      if (await onConfirm()) onOpenChange(false);
    } catch {
      setError(true);
    } finally {
      setPublishing(false);
    }
  };
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!publishing) {
          setError(false);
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
            <Callout tone="neutral">
              <p className="font-semibold">{m.dashboard_review_changes()}</p>
              <p>
                {review.changedSections.length
                  ? review.changedSections.map((section) => labels[section]).join(" · ")
                  : m.dashboard_review_unchanged()}
              </p>
              {review.hiddenCount > 0 ? (
                <p>{m.dashboard_review_hidden({ count: review.hiddenCount })}</p>
              ) : null}
            </Callout>
            {error || externalError ? (
              <Callout role="alert" tone="critical">
                {externalError || failureLabel || m.dashboard_review_failed()}
              </Callout>
            ) : null}
            <CvView
              sectionLayout={visible.sectionLayout}
              appearance={visible.appearance}
              avatarUrl={avatarUrl}
              certifications={orderItems(
                visible.certifications ?? [],
                visible.certificationOrder ?? [],
              )}
              papers={orderItems(visible.papers ?? [], visible.paperOrder ?? [])}
              awards={orderItems(visible.awards ?? [], visible.awardOrder ?? [])}
              educations={orderItems(visible.educations ?? [], visible.educationOrder ?? [])}
              embedded
              positions={orderItems(visible.positions, visible.positionOrder)}
              privateImages
              localImageUrls={localImageUrls}
              profile={visible.profile}
              projects={orderItems(visible.projects, visible.projectOrder)}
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
