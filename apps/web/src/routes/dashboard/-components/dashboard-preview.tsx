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
import { useState, type ReactNode } from "react";
import { Callout, Dialog, VStack } from "@working-cv/design-system";
import { ConfirmModal } from "~/components/confirm-modal";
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
    openSource: m.cv_open_source(),
    educations: m.cv_education(),
    certifications: m.cv_certifications(),
    papers: m.cv_papers(),
    awards: m.cv_awards(),
    appearance: m.dashboard_review_appearance(),
    sectionLayout: m.cv_section_layout(),
  };
}

export function CvPreviewContent({
  document,
  avatarUrl,
  username,
  publishedPayload,
  localImageUrls,
  footer,
}: PreviewProps & { readonly footer: ReactNode }) {
  const published = publishedPayload ? parseCvDocument(JSON.parse(publishedPayload)) : null;
  const review = reviewCvPublication(document, published);
  const labels = sectionLabels();
  return (
    <>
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
          <CvView
            {...toCvViewData(review.document)}
            avatarUrl={avatarUrl}
            layout="dialog"
            privateImages
            localImageUrls={localImageUrls}
            username={username}
          />
        </VStack>
      </Dialog.Body>
      {footer}
    </>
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
  const [open, setOpen] = useState(true);
  const { viewer } = useLazyLoadQuery<PublicationSourceReviewQuery>(
    ReviewSource,
    { resumeId },
    { fetchPolicy: "network-only" },
  );
  const stored = viewer?.document;
  if (!viewer || (resumeId && !stored)) throw new Error("Selected résumé is unavailable");
  return (
    <ConfirmModal
      cancelLabel={m.dashboard_review_close()}
      confirmLabel={m.publication_source_confirm()}
      description={m.dashboard_review_description()}
      errorLabel={m.dashboard_review_failed()}
      onClosed={onClose}
      onConfirm={() => onConfirm(stored?.revision ?? 0)}
      onResolve={() => setOpen(false)}
      open={open}
      size="large"
      title={m.dashboard_review_title()}
    >
      {(footer) => (
        <CvPreviewContent
          {...props}
          document={
            stored
              ? parseCvDocumentPayload(stored.payload, stored.version)
              : createEmptyCvDocument()
          }
          footer={footer}
        />
      )}
    </ConfirmModal>
  );
}
