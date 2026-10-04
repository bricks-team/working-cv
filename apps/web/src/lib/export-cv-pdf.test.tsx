import { afterEach, describe, expect, it, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import { setLocale } from "~/paraglide/runtime";

const renderer = vi.hoisted(() => ({
  fontRegister: vi.fn(),
  pdf: vi.fn((_document: unknown) => ({ toBlob: vi.fn(async () => new Blob(["pdf"])) })),
  styleSheetCreate: vi.fn(<T,>(styles: T) => styles),
}));

vi.mock("@react-pdf/renderer", () => ({
  Document: "Document",
  Font: { register: renderer.fontRegister, registerHyphenationCallback: vi.fn() },
  Image: "Image",
  Link: "Link",
  Page: "Page",
  StyleSheet: { create: renderer.styleSheetCreate },
  Text: "Text",
  View: "View",
  pdf: renderer.pdf,
}));

import { exportCvPdf } from "./export-cv-pdf";

interface MaterializedNode {
  readonly props: Record<string, unknown>;
  readonly type: unknown;
}

function materialize(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(materialize);
  if (!isValidElement(node)) return node;
  const props = node.props as Record<string, unknown>;
  if (typeof node.type === "function") {
    return materialize((node.type as (props: unknown) => ReactNode)(props));
  }
  return {
    props: { ...props, children: materialize(props.children) },
    type: node.type,
  };
}

function materializedText(node: unknown): string {
  if (Array.isArray(node)) return node.map(materializedText).join("");
  if (typeof node === "string") return node;
  if (!node || typeof node !== "object" || !("props" in node)) return "";
  return materializedText((node as MaterializedNode).props.children);
}

function findMaterializedNodes(node: unknown, predicate: (node: MaterializedNode) => boolean) {
  const matches: MaterializedNode[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== "object" || !("props" in value) || !("type" in value)) return;
    const materialized = value as MaterializedNode;
    if (predicate(materialized)) matches.push(materialized);
    visit(materialized.props.children);
  };
  visit(node);
  return matches;
}

function materializedStyle(node: MaterializedNode) {
  const styles = Array.isArray(node.props.style) ? node.props.style : [node.props.style];
  return Object.assign({}, ...styles.filter(Boolean));
}

describe("exportCvPdf", () => {
  afterEach(() => {
    setLocale("en", { reload: false });
    document.documentElement.removeAttribute("data-theme");
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("downloads a generated PDF without changing the active theme", async () => {
    vi.useFakeTimers();
    document.documentElement.setAttribute("data-theme", "dark");
    const blobUrl = "blob:working-cv";
    const createObjectUrl = vi.spyOn(URL, "createObjectURL").mockReturnValue(blobUrl);
    const revokeObjectUrl = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    let download = "";
    let href = "";
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.isConnected).toBe(true);
        download = this.download;
        href = this.href;
      });

    const result = await exportCvPdf(
      {
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace" },
        projects: [],
        username: "ada",
      },
      new Date(2026, 7, 10, 12, 34, 56),
    );

    expect(renderer.pdf).toHaveBeenCalledOnce();
    expect(createObjectUrl).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(download).toBe("ada-working.cv-20260810123456.pdf");
    expect(href).toBe(blobUrl);
    expect(result).toBe("downloaded");
    expect(revokeObjectUrl).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(revokeObjectUrl).toHaveBeenCalledWith(blobUrl);
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });

  it("prints only the issue month for non-expiring certifications", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    await exportCvPdf({
      certifications: [
        {
          id: "permanent",
          issuer: "Learning Guild",
          showInCv: true,
          name: "Permanent certificate",
          startDate: "2026-07",
          endDate: null,
        },
        {
          id: "expiring",
          issuer: "Learning Guild",
          showInCv: true,
          name: "Expiring certificate",
          startDate: "2025-01",
          endDate: "2027-01",
        },
      ],
      educations: [],
      positions: [],
      profile: null,
      projects: [],
      username: "ada",
    });
    const document = materialize(renderer.pdf.mock.calls.at(-1)?.[0]);
    const text = materializedText(document);
    expect(text).toContain("2026-07");
    expect(text).not.toContain("2026-07 –");
    expect(text).not.toContain("No expiration");
    expect(text).toContain("2025-01 – 2027-01");
  });

  it("renders profile phone and address in the PDF", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    await exportCvPdf({
      certifications: [],
      educations: [],
      positions: [],
      profile: {
        address: "123 Main St, Seoul",
        phone: "+82 10-1234-5678",
      },
      projects: [],
      username: "ada",
    });

    const document = materialize(renderer.pdf.mock.calls.at(-1)?.[0]);
    expect(materializedText(document)).toContain("+82 10-1234-5678");
    expect(materializedText(document)).toContain("123 Main St, Seoul");
  });

  it("hands the same generated PDF file to the native save sheet on Apple touch devices", async () => {
    const canShare = vi.fn().mockReturnValue(true);
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", {
      canShare,
      maxTouchPoints: 5,
      platform: "iPhone",
      share,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
    });
    const createObjectUrl = vi.spyOn(URL, "createObjectURL");
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click");

    const result = await exportCvPdf(
      {
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace" },
        projects: [],
        username: "ada",
      },
      new Date(2026, 7, 10, 12, 34, 56),
    );

    const file = share.mock.calls[0]?.[0].files[0] as File;
    expect(canShare).toHaveBeenCalledWith({ files: [file] });
    expect(file.name).toBe("ada-working.cv-20260810123456.pdf");
    expect(file.type).toBe("application/pdf");
    expect(file.size).toBe(3);
    expect(result).toBe("shared");
    expect(createObjectUrl).not.toHaveBeenCalled();
    expect(click).not.toHaveBeenCalled();
  });

  it("downloads directly on Android without entering the native share path", async () => {
    vi.useFakeTimers();
    const canShare = vi.fn(() => {
      throw new DOMException("Unsupported file", "TypeError");
    });
    const share = vi.fn();
    vi.stubGlobal("navigator", {
      canShare,
      maxTouchPoints: 5,
      platform: "Linux armv8l",
      share,
      userAgent:
        "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36",
    });
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:android-pdf");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    let connected = false;
    let download = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
      function (this: HTMLAnchorElement) {
        connected = this.isConnected;
        download = this.download;
      },
    );

    const result = await exportCvPdf(
      {
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace" },
        projects: [],
        username: "ada",
      },
      new Date(2026, 7, 10, 12, 34, 56),
    );

    expect(result).toBe("downloaded");
    expect(connected).toBe(true);
    expect(download).toBe("ada-working.cv-20260810123456.pdf");
    expect(canShare).not.toHaveBeenCalled();
    expect(share).not.toHaveBeenCalled();
  });

  it("uses a compact fixed metadata column across every PDF entry", () => {
    const createdStyles = renderer.styleSheetCreate.mock.calls[0]?.[0];

    expect(createdStyles).toMatchObject({
      entry: { gap: 16 },
      entryContent: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minWidth: 0 },
      entryMetadata: {
        flexBasis: 96,
        flexGrow: 0,
        flexShrink: 0,
        fontSize: 7,
        maxWidth: 96,
        minWidth: 96,
        width: 96,
      },
    });
  });

  it("centers PDF tag labels inside a separate badge surface", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    await exportCvPdf({
      certifications: [],
      educations: [],
      positions: [],
      profile: { displayName: "Ada Lovelace" },
      projects: [
        {
          id: "project-1",
          showInCv: true,
          tags: ["TypeScript"],
          title: "Analytical Engine",
        },
      ],
      username: "ada",
    });

    const document = materialize(renderer.pdf.mock.calls.at(-1)?.[0]);
    const badgeSurfaces = findMaterializedNodes(
      document,
      (node) =>
        node.type === "View" &&
        materializedText(node) === "TypeScript" &&
        materializedStyle(node).backgroundColor === "#F2F3F4",
    );
    const badgeLabels = findMaterializedNodes(
      document,
      (node) => node.type === "Text" && materializedText(node) === "TypeScript",
    );

    expect(badgeSurfaces).toHaveLength(1);
    const badgeSurface = badgeSurfaces[0];
    expect(badgeSurface).toBeDefined();
    if (!badgeSurface) return;
    expect(materializedStyle(badgeSurface)).toMatchObject({
      paddingHorizontal: 5,
      paddingVertical: 2,
    });
    expect(badgeLabels).toEqual([
      expect.objectContaining({
        props: expect.objectContaining({
          style: expect.objectContaining({ fontSize: 7.5, lineHeight: 1.2 }),
        }),
      }),
    ]);
  });

  it("applies the selected paper theme and decorative dots to the PDF", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    await exportCvPdf({
      appearance: { background: "sand", decoration: "dots" },
      certifications: [],
      educations: [],
      positions: [],
      profile: { displayName: "Ada Lovelace" },
      projects: [
        {
          id: "project-1",
          showInCv: true,
          tags: ["TypeScript"],
          title: "Analytical Engine",
        },
      ],
      username: "ada",
    });

    const document = materialize(renderer.pdf.mock.calls.at(-1)?.[0]);
    const pages = findMaterializedNodes(document, (node) => node.type === "Page");
    const dots = findMaterializedNodes(
      document,
      (node) =>
        node.type === "View" &&
        materializedStyle(node).backgroundColor === "#D99A66" &&
        materializedStyle(node).height === 3,
    );
    const themedTags = findMaterializedNodes(
      document,
      (node) => node.type === "View" && materializedStyle(node).backgroundColor === "#F7E8D8",
    );

    expect(pages).toHaveLength(1);
    const page = pages[0];
    expect(page).toBeDefined();
    if (!page) return;
    expect(materializedStyle(page)).toMatchObject({ backgroundColor: "#FFF8ED" });
    expect(dots).toHaveLength(9);
    expect(themedTags).toHaveLength(1);
  });

  it("registers the Markdown emphasis font variant used by the PDF renderer", () => {
    expect(renderer.fontRegister).toHaveBeenCalledTimes(5);
    expect(renderer.fontRegister).toHaveBeenCalledWith(
      expect.objectContaining({
        family: "Pretendard PDF Subset",
        fonts: expect.arrayContaining([
          expect.objectContaining({ fontStyle: "italic", fontWeight: 400 }),
        ]),
      }),
    );
    expect(renderer.fontRegister).toHaveBeenCalledWith(
      expect.objectContaining({ family: "Pretendard PDF Full" }),
    );
    expect(renderer.fontRegister).toHaveBeenCalledWith(
      expect.objectContaining({ family: "Noto Sans JP PDF" }),
    );
    expect(renderer.fontRegister).toHaveBeenCalledWith(
      expect.objectContaining({ family: "Noto Sans SC PDF" }),
    );
    expect(renderer.fontRegister).toHaveBeenCalledWith(
      expect.objectContaining({ family: "Noto Sans TC PDF" }),
    );
  });

  it.each([
    ["ja", "Noto Sans JP PDF"],
    ["zh-Hans", "Noto Sans SC PDF"],
    ["zh-Hant", "Noto Sans TC PDF"],
  ] as const)("uses the %s font for localized PDF text", async (locale, expectedFontFamily) => {
    setLocale(locale, { reload: false });
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    await exportCvPdf({
      certifications: [],
      educations: [],
      positions: [],
      profile: { displayName: "Localized CV" },
      projects: [],
      username: "localized-cv",
    });
    const document = materialize(renderer.pdf.mock.calls.at(-1)?.[0]);
    const page = findMaterializedNodes(document, (node) => node.type === "Page")[0];

    expect(page?.props.style).toContainEqual({ fontFamily: expectedFontFamily });
  });

  it("uses the compact font only when it contains every rendered glyph", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    await exportCvPdf({
      certifications: [],
      educations: [],
      positions: [],
      profile: { displayName: "한글 Engineering" },
      projects: [],
      username: "common-glyphs",
    });
    const compactDocument = materialize(renderer.pdf.mock.calls.at(-1)?.[0]);
    const compactPage = findMaterializedNodes(compactDocument, (node) => node.type === "Page")[0];

    await exportCvPdf({
      certifications: [],
      educations: [],
      positions: [],
      profile: { displayName: "갂" },
      projects: [],
      username: "uncommon-glyph",
    });
    const fullDocument = materialize(renderer.pdf.mock.calls.at(-1)?.[0]);
    const fullPage = findMaterializedNodes(fullDocument, (node) => node.type === "Page")[0];

    expect(compactPage?.props.style).toContainEqual({ fontFamily: "Pretendard PDF Subset" });
    expect(fullPage?.props.style).toContainEqual({ fontFamily: "Pretendard PDF Full" });
  });

  it("preserves authored Markdown emphasis, links, paragraphs, and lists in PDF descriptions", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    await exportCvPdf({
      certifications: [],
      educations: [],
      positions: [
        {
          company: "Analytical Engines",
          employmentType: "internship",
          id: "position-1",
          role: "Engineer",
          showInCv: true,
          startDate: "2020-01",
          description:
            "Built **Engineering** systems with [design notes](https://example.com).\n\n- Shipped the compiler\n- Documented the runtime",
        },
      ],
      profile: { displayName: "Ada Lovelace" },
      projects: [],
      username: "ada",
    });

    const document = materialize(renderer.pdf.mock.calls.at(-1)?.[0]);
    const strongText = findMaterializedNodes(
      document,
      (node) => node.type === "Text" && materializedText(node) === "Engineering",
    );
    const links = findMaterializedNodes(document, (node) => node.type === "Link");
    const bullets = findMaterializedNodes(
      document,
      (node) => node.type === "Text" && materializedText(node) === "•",
    );
    const employmentType = findMaterializedNodes(
      document,
      (node) => node.type === "Text" && materializedText(node) === "Engineer · Internship",
    );

    expect(strongText).toEqual([
      expect.objectContaining({ props: expect.objectContaining({ style: { fontWeight: 600 } }) }),
    ]);
    expect(links).toContainEqual(
      expect.objectContaining({ props: expect.objectContaining({ src: "https://example.com" }) }),
    );
    expect(bullets).toHaveLength(2);
    expect(employmentType).toHaveLength(1);
  });

  it("omits items hidden from the CV", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    await exportCvPdf({
      certifications: [],
      educations: [],
      positions: [],
      profile: { displayName: "Ada Lovelace" },
      projects: [
        {
          id: "private-project",
          showInCv: false,
          title: "Internal launch",
        },
      ],
      username: "ada",
    });

    const document = materialize(renderer.pdf.mock.calls.at(-1)?.[0]);
    expect(materializedText(document)).not.toContain("Internal launch");
  });

  it("fetches a public R2 avatar before rendering it into the local PDF", async () => {
    const avatar = new Blob(["avatar"], { type: "image/png" });
    const fetchAvatar = vi.fn().mockResolvedValue({
      blob: vi.fn().mockResolvedValue(avatar),
      ok: true,
      status: 200,
    });
    vi.stubGlobal("fetch", fetchAvatar);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    await exportCvPdf(
      {
        avatarUrl: "https://api.working.cv/avatars/user-1?v=avatar-version",
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace" },
        projects: [],
        username: "ada",
      },
      new Date(2026, 7, 10, 12, 34, 56),
    );

    expect(fetchAvatar).toHaveBeenCalledWith(
      "https://api.working.cv/avatars/user-1?v=avatar-version",
      { credentials: "omit" },
    );
    expect(renderer.pdf.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({
        props: expect.objectContaining({
          avatar: expect.stringMatching(/^data:image\/png;base64,/),
        }),
      }),
    );
  });

  it("still downloads a PDF when an OAuth avatar URL blocks CORS fetch", async () => {
    const fetchAvatar = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchAvatar);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    const result = await exportCvPdf(
      {
        avatarUrl: "https://lh3.googleusercontent.com/a/oauth-avatar",
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace" },
        projects: [],
        username: "ada",
      },
      new Date(2026, 7, 10, 12, 34, 56),
    );

    expect(result).toBe("downloaded");
    expect(fetchAvatar).toHaveBeenCalledWith("https://lh3.googleusercontent.com/a/oauth-avatar", {
      credentials: "omit",
    });
    expect(renderer.pdf.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({
        props: expect.objectContaining({
          avatar: undefined,
        }),
      }),
    );
  });
});
