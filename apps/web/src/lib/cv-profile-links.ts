import type { CvProfile } from "@working-cv/cv-document";

const PROTOCOL_RE = /^https?:\/\//i;

export function formatLinkLabel(url: string) {
  return url.replace(PROTOCOL_RE, "").replace(/\/$/, "");
}

function linkHostname(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function getCvProfileLinks(profile: CvProfile | null | undefined, websiteLabel: string) {
  const links = profile?.links ?? [];
  const candidates = (
    profile?.website ? [{ label: websiteLabel, url: profile.website }, ...links] : links
  ).map((link) => ({ ...link, hostname: linkHostname(link.url) }));

  return candidates.map((link) => {
    let displayLabel = link.hostname || formatLinkLabel(link.url);
    if (
      link.hostname &&
      candidates.some((other) => other !== link && other.hostname === link.hostname)
    ) {
      displayLabel = link.label.trim();
      if (
        !displayLabel ||
        candidates.some((other) => other !== link && other.label.trim() === displayLabel)
      ) {
        displayLabel = formatLinkLabel(link.url);
      }
    }
    return { label: link.label, url: link.url, displayLabel };
  });
}
