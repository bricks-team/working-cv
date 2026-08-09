import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CvView } from "~/components/cv-view";
import type {
  CertificationData,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
} from "~/lib/types";

interface CvPdfDocumentProps {
  readonly avatarUrl?: string;
  readonly certifications: CertificationData[];
  readonly educations: EducationData[];
  readonly positions: PositionData[];
  readonly profile: ProfileData | null;
  readonly projects: ProjectData[];
  readonly username: string;
  readonly onReadyChange?: (ready: boolean) => void;
}

export function CvPdfDocument({ onReadyChange, ...props }: CvPdfDocumentProps) {
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setPortalTarget(globalThis.document.body);
    return () => onReadyChange?.(false);
  }, [onReadyChange]);

  useEffect(() => {
    if (portalTarget) onReadyChange?.(true);
  }, [onReadyChange, portalTarget]);

  if (!portalTarget) return null;

  return createPortal(
    <div aria-hidden="true" data-cv-pdf-document="">
      <CvView {...props} />
    </div>,
    portalTarget,
  );
}
