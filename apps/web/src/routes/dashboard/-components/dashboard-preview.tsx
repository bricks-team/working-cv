import { type CvDocument, parseCvDocument } from "@working-cv/cv-document";
import type { ReactNode } from "react";
import { Callout, Dialog, VStack } from "@working-cv/design-system";
import { reviewCvPublication, type CvReviewSection } from "~/lib/cv-review";
import { toCvViewData } from "~/lib/public-cv";
import { CvView } from "~/components/cv-view";
import { m } from "~/paraglide/messages";

interface PreviewProps {
  readonly document: CvDocument;
  readonly footer: ReactNode;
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
}: PreviewProps) {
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
