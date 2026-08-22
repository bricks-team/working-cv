const SITE_ORIGIN = "https://www.working.cv";

interface PageMetadataOptions {
  readonly description: string;
  readonly noindex?: boolean;
  readonly pathname?: string;
}

export function createPageHead(
  title: string,
  { description, noindex = false, pathname = "/" }: PageMetadataOptions,
) {
  const url = new URL(pathname, SITE_ORIGIN).href;
  return {
    links: [{ href: url, rel: "canonical" }],
    meta: [
      { title },
      { content: description, name: "description" },
      { content: title, property: "og:title" },
      { content: description, property: "og:description" },
      { content: url, property: "og:url" },
      { content: title, name: "twitter:title" },
      { content: description, name: "twitter:description" },
      ...(noindex ? [{ content: "noindex, nofollow", name: "robots" }] : []),
    ],
  };
}
