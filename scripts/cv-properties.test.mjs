import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createCroppedAvatarFile } from "../apps/web/src/routes/dashboard/-components/avatar-image.ts";
import { processCvGalleryImage } from "../apps/web/src/routes/dashboard/-components/cv-gallery-image.ts";
import { UnsupportedCanvasFormatError } from "../apps/web/src/routes/dashboard/-components/image-processing.ts";
import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { graphql } from "graphql";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createCvImageHandler } from "../apps/server/src/media/cv-image/handler.ts";
import { schema } from "../apps/server/src/graphql/schema.ts";
import {
  createCvAppearancePalette,
  cvAppearancePresets,
} from "../apps/web/src/lib/cv-appearance.ts";
import { CvView } from "../apps/web/src/components/cv-view.tsx";
import { ResumeMarkdown } from "../apps/web/src/components/resume-markdown.tsx";
import { strToU8, zipSync } from "fflate";
import {
  createEmptyCvDocument,
  createPublicCvDocument,
  cvContactLocationMaxLength,
  cvDocumentSchema,
  parseCvDocumentPayload,
  createDefaultCvSectionLayout,
} from "@working-cv/cv-document";
import { cvDescriptionFormat } from "@working-cv/cv-document/description-format";
import {
  dateRangeDurationInMonths,
  editableCvDateRange,
  formatCertificationDateRange,
  formatCvDateRange,
  formatPickerMonth,
  parsePickerMonth,
  validateCvDateRange,
} from "../apps/web/src/lib/cv-date.ts";
import { cvCompletionSteps, reviewCvPublication } from "../apps/web/src/lib/cv-review.ts";
import {
  fetchGitHubRepositories,
  repositoryToProject,
} from "../apps/web/src/lib/github-repositories.ts";
import { orderItems } from "../apps/web/src/lib/order-items.ts";
import { createExperienceTimeline } from "../apps/web/src/lib/experience-timeline.ts";
import { buildDailySeries, parseInsightsSearch } from "../apps/web/src/routes/-insights-range.ts";
import {
  addDays,
  buildMonthWeeks,
} from "../packages/design-system/src/components/date-picker/calendar-date.ts";
import { mergeProfileImportIntoDocument } from "../apps/web/src/lib/merge-profile-import.ts";
import { exportCvPdf, PdfAvatarError } from "../apps/web/src/lib/export-cv-pdf.tsx";
import {
  applyCvPdfExportSelection,
  createDefaultCvPdfExportSelection,
} from "../apps/web/src/lib/pdf-export-options.ts";
import { renderCvPdfBlob } from "../apps/web/src/lib/render-cv-pdf.tsx";
import { getLocale, overwriteGetLocale } from "../apps/web/src/paraglide/runtime.js";
import {
  parseResumeFile,
  parseResumeText,
  parseWorkingCvPdfPages,
} from "../apps/web/src/lib/profile-import.ts";

await test("contact location is the only accepted profile address and survives publication", () => {
  for (const contactLocation of [null, "", "Busan, 2 New St"]) {
    const document = {
      ...createEmptyCvDocument(),
      profile: { displayName: "Lee", contactLocation },
    };
    const published = createPublicCvDocument(document);
    assert.deepEqual(published.profile, document.profile);
    assert.deepEqual(createPublicCvDocument(published), published);
    for (const field of ["location", "address"]) {
      assert.equal(
        cvDocumentSchema.safeParse({
          ...document,
          profile: { ...document.profile, [field]: "Old" },
        }).success,
        false,
      );
    }
  }
});

await test("public CV reads respect cleared contact locations, normalized usernames and exact share tokens", async () => {
  const sqlite = new Database(":memory:");
  try {
    const migrations = new URL("../apps/server/drizzle/", import.meta.url);
    for (const file of readdirSync(migrations)
      .filter((name) => name.endsWith(".sql"))
      .toSorted())
      sqlite.exec(readFileSync(new URL(file, migrations), "utf8"));
    sqlite.exec(
      "INSERT INTO user(id,name,email,username) VALUES ('owner','Alice','a@example.test','alice')",
    );
    sqlite
      .query(
        "INSERT INTO public_cv(user_id,payload,version,share_token) VALUES ('owner',?,1,'AbCdEfGhIjKlMnOpQrStUv')",
      )
      .run(
        JSON.stringify({
          ...createEmptyCvDocument(),
          profile: { contactLocation: null },
        }),
      );
    const { data, errors } = await graphql({
      schema,
      source: `{
        direct: cvByUsername(username: " ALIce ") { publicSnapshot { payload } }
        shared: cvByShareToken(token: "AbCdEfGhIjKlMnOpQrStUv") { publicSnapshot { payload } }
        wrong: cvByShareToken(token: "abcdefghijklmnopqrstuv") { publicSnapshot { payload } }
      }`,
      contextValue: {
        db: drizzle(sqlite),
        userId: null,
        bindings: { OAUTH_KV: { get: async () => null } },
      },
    });
    assert.equal(errors, undefined);
    assert.equal(data.wrong, null);
    for (const cv of [data.direct, data.shared])
      assert.deepEqual(JSON.parse(cv.publicSnapshot.payload).profile, { contactLocation: null });
  } finally {
    sqlite.close();
  }
});

await test("public CV images normalize usernames but require the exact share token", async () => {
  const image = { id: "00000000-0000-4000-8000-000000000001", height: 30, width: 30 };
  const token = "AbCdEfGhIjKlMnOpQrStUv";
  const snapshot = {
    userId: "owner",
    version: 1,
    payload: JSON.stringify({
      ...createEmptyCvDocument(),
      projects: [{ id: "one", title: "Project", images: [image], showInCv: true }],
    }),
  };
  const handle = createCvImageHandler({
    getPublicCv: async (username) => (username === "alice" ? snapshot : null),
    getSharedCv: async (value) => (value === token ? snapshot : null),
    getImage: async () => ({ objectKey: "picture" }),
    bucket: {
      get: async () => ({
        body: "image",
        writeHttpMetadata: (headers) => headers.set("content-type", "image/webp"),
      }),
    },
  });
  await Promise.all(
    [
      ["%20ALIce%20", 200],
      [`shared/${token}`, 200],
      [`shared/${token.toLowerCase()}`, 404],
    ].map(async ([path, status]) => {
      assert.equal(
        (await handle(new Request(`https://example.test/cv-images/${path}/${image.id}`))).status,
        status,
        path,
      );
    }),
  );
});

function luminance(hex) {
  return [0.2126, 0.7152, 0.0722].reduce((total, weight, index) => {
    const channel = Number.parseInt(hex.slice(index * 2 + 1, index * 2 + 3), 16) / 255;
    const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return total + weight * linear;
  }, 0);
}

await test("CV text stays readable against the page and cards on both sides of the theme transition", () => {
  for (const background of [
    ...Object.values(cvAppearancePresets),
    "#757575",
    "#767676",
    "#777777",
    "#FF0000",
    "#00FF00",
    "#0000FF",
  ]) {
    const palette = createCvAppearancePalette(background);
    for (const base of [background, palette.subtleSurfaceColor]) {
      for (const text of [
        palette.primaryTextColor,
        palette.secondaryTextColor,
        palette.tertiaryTextColor,
      ]) {
        const colors = [luminance(text), luminance(base)];
        assert.ok(
          (Math.max(...colors) + 0.05) / (Math.min(...colors) + 0.05) >= 4.5,
          text + " on " + base,
        );
      }
    }
  }
});

await test("résumé Markdown does not embed images or raw HTML", () => {
  const html = renderToStaticMarkup(
    createElement(
      ResumeMarkdown,
      null,
      "# Heading\n\n###### Unlisted level\n\nVisible **text**\n\n![portrait](https://example.test/photo)\n\n<iframe src='https://example.test/frame'></iframe>",
    ),
  );
  assert.match(html, /<strong>text<\/strong>/);
  assert.match(html, /<h1>Heading<\/h1>/);
  assert.match(html, /Unlisted level/);
  assert.doesNotMatch(html, /<(?:iframe|img|h6)\b|example\.test/);
});

await test("résumé Markdown keeps telephone and regular links but renders empty or blocked links as text", () => {
  const html = renderToStaticMarkup(
    createElement(
      ResumeMarkdown,
      null,
      "[Phone](tel:+82-10-1234-5678) [Desk](TEL:123;ext=4) [Mail](mailto:cv@example.test) [Work](/work) [Empty]() [Bad](tel:abc) [Blocked](javascript:void(0))",
    ),
  );
  for (const href of ["tel:+82-10-1234-5678", "TEL:123;ext=4", "mailto:cv@example.test", "/work"])
    assert.ok(html.includes(`href="${href}"`), href);
  assert.ok(html.includes("Empty Bad Blocked"));
  assert.doesNotMatch(html, /href=""/);
});

await test("PNG canvas fallback keeps the avatar format but never becomes a gallery upload", async () => {
  const originalImage = globalThis.Image;
  const originalDocument = globalThis.document;
  let encoded = new Blob(["png"], { type: "image/png" });
  globalThis.Image = class {
    naturalWidth = 1;
    naturalHeight = 1;
    decode() {
      assert.ok(this.src);
      return Promise.resolve();
    }
  };
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ drawImage() {} }),
      toBlob: (callback) => callback(encoded),
    }),
  };
  try {
    const input = new File(["jpeg"], "photo.jpg", { type: "image/jpeg" });
    const crop = { x: 0, y: 0, width: 1, height: 1 };
    const avatar = await createCroppedAvatarFile(input, "blob:crop", crop);
    assert.equal(avatar.type, "image/png");
    assert.equal(avatar.name, "photo.png");
    assert.equal(await avatar.text(), "png");
    await assert.rejects(processCvGalleryImage(input), UnsupportedCanvasFormatError);

    encoded = new Blob([new Uint8Array(1024 * 1024 + 1)], { type: "image/png" });
    await assert.rejects(createCroppedAvatarFile(input, "blob:crop", crop), /upload limit/);
    encoded = new Blob(["webp"], { type: "image/webp" });
    const { file } = await processCvGalleryImage(input);
    assert.equal(file.type, "image/webp");
    assert.equal(file.name, "photo.webp");
  } finally {
    if (originalImage === undefined) delete globalThis.Image;
    else globalThis.Image = originalImage;
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
});

await test("experience timeline includes the final month and ends at the latest plotted month", () => {
  const positions = [
    { startDate: "2026-02", endDate: "2026-02" },
    { startDate: "2026-08", endDate: null },
  ];
  const timeline = createExperienceTimeline(positions, { year: 2026, month: 11 });
  const [completed, current] = timeline.entries;

  assert.equal(completed.width, 100 / 11);
  assert.equal(current.width, (4 / 11) * 100);
  assert.ok(Math.abs(current.left + current.width - 100) < 1e-10);

  const january = createExperienceTimeline([{ startDate: "2027-01", endDate: null }], {
    year: 2027,
    month: 1,
  });
  assert.equal(january.entries[0].width, 100);
});

await test("month durations include both displayed months; certification dates never imply current work", () => {
  for (const year of [1900, 1999, 2000, 2024, 2099]) {
    for (let month = 0; month < 12; month += 1) {
      const startDate = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 7);
      for (let span = 0; span < 37; span += 1) {
        const now = new Date(Date.UTC(year, month + span, 1));
        const endDate = now.toISOString().slice(0, 7);
        assert.equal(dateRangeDurationInMonths({ startDate, endDate }), span + 1);
        assert.equal(
          dateRangeDurationInMonths(
            { startDate },
            { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 },
          ),
          span + 1,
        );
        assert.equal(formatCertificationDateRange({ startDate }), startDate);
        assert.equal(
          formatCertificationDateRange({ startDate, endDate }),
          `${startDate} – ${endDate}`,
        );
      }
    }
  }
  assert.equal(dateRangeDurationInMonths({ startDate: "2024-02", endDate: "2024-01" }), null);
});

await test("CV months allow optional dates and equal endpoints without inferring ongoing status after an edit", () => {
  const blank = editableCvDateRange(null);
  const current = editableCvDateRange({ startDate: "2024-02" });
  assert.equal(validateCvDateRange(blank), undefined);
  assert.equal(validateCvDateRange(current), undefined);
  assert.equal(validateCvDateRange({ ...blank, ongoing: true }), "startRequired");
  assert.equal(validateCvDateRange({ ...current, ongoing: false }), "endMismatch");
  assert.equal(validateCvDateRange({ ...current, endDate: "2024-02" }), "endMismatch");
  for (const ongoing of [false, undefined]) {
    const range = { startDate: "2024-02", endDate: "2024-02", ongoing };
    assert.equal(validateCvDateRange(range), undefined);
    assert.equal(validateCvDateRange({ ...range, endDate: "2024-01" }), "reversed");
  }
  assert.equal(validateCvDateRange({ startDate: "2024-02", endDate: null }), undefined);
});

await test("an end month alone remains visible without a duration or present label", () => {
  const range = editableCvDateRange({ endDate: "2024-02" });
  assert.equal(validateCvDateRange(range), undefined);
  assert.equal(formatCvDateRange(range, "Present", { durationLabel: String }), "– 2024-02");
  assert.equal(formatCertificationDateRange(range), "– 2024-02");
  assert.equal(formatCvDateRange({}, "Present"), null);
  assert.equal(formatCertificationDateRange({}), null);
});

await test("calendar pickers round-trip stored months and cross leap days", () => {
  assert.equal(formatPickerMonth(parsePickerMonth("2024-02")), "2024-02");
  assert.equal(parsePickerMonth("2024-13"), undefined);
  const leapDay = { year: 2024, month: 2, day: 29 };
  assert.deepEqual(addDays(leapDay, 1), { year: 2024, month: 3, day: 1 });
  assert.deepEqual(buildMonthWeeks(leapDay, 1).flat().findLast(Boolean), leapDay);
});

await test("insights validates calendar dates and fills gaps across a leap day", () => {
  const range = { from: "2024-02-28", to: "2024-03-01" };
  assert.deepEqual(parseInsightsSearch(range), { ...range, preset: undefined });
  assert.equal(parseInsightsSearch({ ...range, from: "2023-02-29" }).from, undefined);
  assert.deepEqual(buildDailySeries([{ day: "2024-02-29", views: 3, uniques: 2 }], range), [
    { day: "2024-02-28", views: 0, uniques: 0 },
    { day: "2024-02-29", views: 3, uniques: 2 },
    { day: "2024-03-01", views: 0, uniques: 0 },
  ]);
});

await test("partial order retains every item once before and after publication", () => {
  const asset = { id: "00000000-0000-4000-8000-000000000001", height: 30, width: 30 };
  const rows = [
    { id: "one", projectOrder: [], title: "One" },
    { id: "two", projectOrder: ["one"], title: "Two" },
    { id: "three", projectOrder: ["three", "one"], title: "Three" },
  ];
  for (let mask = 0; mask < 8; mask += 1) {
    for (const { projectOrder } of rows) {
      const projects = rows.map(({ id, title }, index) => ({
        id,
        title,
        images: [asset],
        showInCv: Boolean(mask & (1 << index)),
      }));
      const document = { ...createEmptyCvDocument(), projects, projectOrder };
      const visible = projects.filter(({ showInCv }) => showInCv);
      const expectedIds = new Set(visible.map(({ id }) => id));
      const published = createPublicCvDocument(document);
      assert.deepEqual(published.projects, visible);
      assert.deepEqual(
        published.projectOrder,
        projectOrder.filter((id) => expectedIds.has(id)),
      );
      assert.deepEqual(createPublicCvDocument(published), published);
      const displayedIds = orderItems(published.projects, published.projectOrder).map(
        ({ id }) => id,
      );
      assert.equal(displayedIds.length, expectedIds.size);
      assert.deepEqual(new Set(displayedIds), expectedIds);
      assert.deepEqual(
        displayedIds.slice(0, published.projectOrder.length),
        published.projectOrder,
      );
    }
  }
  const project = { id: "one", title: "One", showInCv: true };
  const candidate = { ...createEmptyCvDocument(), projects: [project] };
  assert.equal(
    cvDocumentSchema.safeParse({ ...candidate, projectOrder: ["missing"] }).success,
    false,
  );
  assert.equal(
    cvDocumentSchema.safeParse({ ...candidate, projectOrder: ["one", "one"] }).success,
    false,
  );
  assert.equal(
    cvDocumentSchema.safeParse({ ...candidate, projects: [project, project] }).success,
    false,
  );
});

await test("all sections are required and appearance round trips without altering CV data", () => {
  const base = {
    ...createEmptyCvDocument(),
    profile: { displayName: "박하나", headline: "Études", links: [] },
    projects: [{ id: "one", showInCv: true, title: "Project" }],
  };
  for (const key of Object.keys(base)) {
    assert.throws(() => parseCvDocumentPayload(JSON.stringify({ ...base, [key]: undefined }), 1));
  }
  for (const backgroundColor of ["#FFFFFF", "#000000", "#e1dA08", "#18212F"]) {
    const document = { ...base, appearance: { backgroundColor } };
    assert.deepEqual(parseCvDocumentPayload(JSON.stringify(document), 1), document);
    assert.deepEqual(createPublicCvDocument(document), document);
  }
});

await test("DOCX import saves and publishes only the final text of tracked changes", async () => {
  const xml = `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
    <w:body>
      <w:p><w:r><w:t>Experience</w:t></w:r></w:p>
      <w:p><w:r><w:t>Example</w:t></w:r></w:p>
      <w:p><w:r><w:t>Engineer</w:t></w:r></w:p>
      <w:p><w:r><w:t>2022-01 – 2025-03</w:t></w:r></w:p>
      <w:p>
        <w:r><w:t xml:space="preserve">keep </w:t></w:r>
        <w:del><w:r><w:delText>removed</w:delText><w:br/><w:t>deleted</w:t></w:r></w:del>
        <w:ins><w:r><w:t>inserted</w:t></w:r></w:ins>
        <w:moveFrom><w:r><w:tab/><w:t>original</w:t></w:r></w:moveFrom>
        <w:moveTo><w:r><w:tab/><w:t>moved</w:t></w:r></w:moveTo>
        <w:r><w:br/><w:instrText>HYPERLINK "hidden"</w:instrText></w:r>
        <w:r><w:t>R&amp;D &#x26; QA</w:t><w:cr/><w:t><![CDATA[<final>]]></w:t></w:r>
      </w:p>
    </w:body>
  </w:document>`;
  const imported = await parseResumeFile(
    new File([zipSync({ "word/document.xml": strToU8(xml) })], "tracked.docx"),
  );
  const description = "keep inserted\tmoved\nR&D & QA\n<final>";
  assert.equal(imported.positions[0].description, description);
  const saved = parseCvDocumentPayload(
    JSON.stringify(mergeProfileImportIntoDocument(createEmptyCvDocument(), imported)),
    1,
  );
  assert.equal(saved.positions[0].description, description);
  assert.equal(createPublicCvDocument(saved).positions[0].description, description);
});

await test("certification reimport keeps unnumbered renewals but deduplicates the same credential", () => {
  const imported = parseResumeText(
    [
      "Certifications",
      "Certificate\nIssuer\n2020-01 – 2022-01",
      "Certificate\nIssuer\n2022-02 – 2024-02",
      "Certificate\nIssuer\n2022-02 – 2024-02",
    ].join("\n\n"),
  );
  assert.equal(imported.certifications.length, 3);
  const document = mergeProfileImportIntoDocument(createEmptyCvDocument(), imported);
  assert.deepEqual(
    document.certifications.map(({ startDate, endDate }) => [startDate, endDate]),
    [
      ["2020-01", "2022-01"],
      ["2022-02", "2024-02"],
    ],
  );
  assert.deepEqual(mergeProfileImportIntoDocument(document, imported), document);

  const numbered = {
    ...imported,
    certifications: imported.certifications.map((item) => ({ ...item, credentialId: "ABC-1" })),
  };
  const single = mergeProfileImportIntoDocument(createEmptyCvDocument(), numbered);
  assert.equal(single.certifications.length, 1);
  assert.deepEqual(mergeProfileImportIntoDocument(single, numbered), single);
});

await test("PDF profile import ignores non-finite coordinates and keeps the first tied candidates", () => {
  const item = { fontName: "Regular", height: 12, x: 160, y: 720 };
  const { profile } = parseWorkingCvPdfPages([
    {
      height: 800,
      width: 600,
      links: [],
      items: [
        { ...item, str: "Bad height", height: Number.NaN },
        { ...item, str: "Bad x", x: Infinity, height: 40 },
        { ...item, str: "Bad y", y: Infinity, height: 40 },
        { ...item, str: "Name", height: 24, y: 760 },
        { ...item, str: "Tied name", height: 24, y: 760 },
        { ...item, str: "Headline" },
        { ...item, str: "Tied headline" },
      ],
    },
  ]);
  assert.equal(profile.displayName, "Name");
  assert.equal(profile.headline, "Headline");
});

await test("reimport is idempotent without discarding URLs that differ by path or query case", () => {
  const imported = {
    certifications: [],
    educations: [],
    positions: [],
    profile: {
      links: [
        { label: "First", url: "https://EXAMPLE.com/Work?view=A" },
        { label: "Same destination", url: "https://example.com/Work?view=A" },
        { label: "Different path", url: "https://example.com/work?view=A" },
        { label: "Different query", url: "https://example.com/Work?view=a" },
      ],
    },
    projects: ["Work", "work", "Work"].map((path) => ({
      showInCv: true,
      title: "Project",
      url: `https://example.com/${path}`,
    })),
  };
  let nextId = 0;
  const document = mergeProfileImportIntoDocument(createEmptyCvDocument(), imported, () =>
    String(++nextId),
  );
  assert.deepEqual(
    document.profile.links.map(({ label }) => label),
    ["First", "Different path", "Different query"],
  );
  assert.deepEqual(
    document.projects.map(({ url }) => url),
    ["https://example.com/Work", "https://example.com/work"],
  );
  assert.deepEqual(mergeProfileImportIntoDocument(document, imported), document);
});

await test("import at the collection limit is atomic and a duplicate fits without consuming capacity", () => {
  const projects = Array.from({ length: 200 }, (_, index) => ({
    id: String(index),
    title: `Project ${index}`,
    showInCv: true,
  }));
  const document = { ...createEmptyCvDocument(), projects };
  const input = {
    certifications: [],
    educations: [],
    positions: [],
    profile: null,
    projects: [{ title: "Project 199", showInCv: true }],
  };
  assert.deepEqual(mergeProfileImportIntoDocument(document, input), document);
  assert.equal(
    mergeProfileImportIntoDocument(document, {
      ...input,
      projects: [{ title: "New project", showInCv: true }],
    }),
    null,
  );
});

await test("import fills an absent contact location but respects an explicit clearing", () => {
  const empty = createEmptyCvDocument();
  const imported = {
    positions: [],
    certifications: [],
    projects: [],
    educations: [],
    profile: { contactLocation: "Seoul" },
  };
  assert.equal(mergeProfileImportIntoDocument(empty, imported).profile.contactLocation, "Seoul");
  for (const contactLocation of [null, "Busan"]) {
    assert.equal(
      mergeProfileImportIntoDocument({ ...empty, profile: { contactLocation } }, imported).profile
        .contactLocation,
      contactLocation,
    );
  }
  const contactLocation = "a".repeat(cvContactLocationMaxLength);
  assert.equal(
    cvDocumentSchema.safeParse({ ...empty, profile: { contactLocation: contactLocation + "a" } })
      .success,
    false,
  );
  const profile = { contactLocation, email: "cv+sample@example.com" };
  assert.deepEqual(
    parseCvDocumentPayload(JSON.stringify({ ...empty, profile }), 1).profile,
    profile,
  );
  assert.equal(
    cvDocumentSchema.safeParse({ ...empty, profile: { email: "not-an-email" } }).success,
    false,
  );
});

await test("publication preserves visible award order and excludes hidden awards", () => {
  const allowed = {
    id: "allowed",
    title: "Award",
    issuer: "Example Org",
    startDate: "2025-02",
    showInCv: true,
  };
  const other = { ...allowed, id: "other", title: "Other" };
  const hidden = { ...allowed, id: "hidden", showInCv: false };
  const document = {
    ...createEmptyCvDocument(),
    awards: [allowed, other, hidden],
    awardOrder: [other.id, hidden.id, allowed.id],
  };
  const publicDocument = createPublicCvDocument(
    parseCvDocumentPayload(JSON.stringify(document), 1),
  );
  assert.deepEqual(publicDocument.awards, [allowed, other]);
  assert.deepEqual(publicDocument.awardOrder, [other.id, allowed.id]);
  assert.equal(cvDocumentSchema.safeParse({ ...document, awardOrder: ["missing"] }).success, false);
  const options = createDefaultCvPdfExportSelection(publicDocument);
  assert.deepEqual(options.awardIds, [allowed.id, other.id]);
  assert.deepEqual(
    applyCvPdfExportSelection(publicDocument, { ...options, awardIds: [allowed.id] }).awards,
    [allowed],
  );
});

function checkPdfLocale(locale, education) {
  return test(
    `PDF export preserves mixed-language glyphs and first nested Markdown definitions (${locale})`,
    { timeout: 60_000 },
    async () => {
      const { getDocument, OPS } = await import("pdfjs-dist");
      const originalLocale = getLocale;
      try {
        overwriteGetLocale(() => locale);
        const bio = [
          "[Site][cv] [Work][work] [Phone](tel:+12025550123)",
          "> [CV]: https://example.com/first",
          "[cv]: https://example.com/last",
          "- [work]: https://example.com/nested",
        ].join("\n\n");
        const blob = await renderCvPdfBlob({
          ...createEmptyCvDocument(),
          username: "example",
          profile: { displayName: "山田太郎", bio },
          educations: [
            {
              id: "school",
              showInCv: true,
              institution: "東京大学",
              description: "한국어 English **日本語** かな",
            },
          ],
        });
        const loading = getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
        try {
          const page = await (await loading.promise).getPage(1);
          const content = await page.getTextContent();
          const text = content.items.map((item) => item.str).join("");
          const { fnArray, argsArray } = await page.getOperatorList();
          const drawn = argsArray
            .filter((_, index) => fnArray[index] === OPS.showText)
            .flat(2)
            .filter((glyph) => glyph.isInFont)
            .map((glyph) => glyph.unicode)
            .join("");
          for (const word of [
            education,
            "山田太郎",
            "東京大学",
            "한국어",
            "English",
            "日本語",
            "かな",
          ]) {
            assert.ok(text.includes(word), `${locale} extraction: ${text}`);
            assert.ok(drawn.includes(word), `${locale} embedded glyphs: ${drawn}`);
          }
          const urls = (await page.getAnnotations()).map(({ url }) => url);
          assert.deepEqual(urls, [
            "https://example.com/first",
            "https://example.com/nested",
            "tel:+12025550123",
          ]);
          const html = renderToStaticMarkup(createElement(ResumeMarkdown, null, bio));
          assert.deepEqual(
            Array.from(html.matchAll(/href="(?<url>[^"]+)"/g), ({ groups }) => groups.url),
            urls,
          );
        } finally {
          await loading.destroy();
        }
      } finally {
        overwriteGetLocale(originalLocale);
      }
    },
  );
}

await checkPdfLocale("ko", "학력·교육");
await checkPdfLocale("en", "Education");
await checkPdfLocale("ja", "学歴");

await test(
  "PDF export fails on a selected avatar error, retries and respects explicit exclusion",
  { timeout: 30_000 },
  async () => {
    const data = {
      ...createEmptyCvDocument(),
      username: "example",
      avatarUrl: "https://example.com/avatar",
    };
    const selection = createDefaultCvPdfExportSelection(data);
    const selected = applyCvPdfExportSelection(data, selection);
    const originalFetch = globalThis.fetch;
    const originalNavigator = globalThis.navigator;
    const originalTimeout = Object.getOwnPropertyDescriptor(AbortSignal, "timeout");
    let requests = 0;
    let shares = 0;
    try {
      globalThis.navigator = {
        userAgent: "iPhone",
        canShare: () => true,
        share: () => {
          shares += 1;
        },
      };
      globalThis.fetch = async () => {
        requests += 1;
        if (requests === 1) return new Response(null, { status: 404 });
        return new Promise(() => {});
      };
      await assert.rejects(exportCvPdf(selected), PdfAvatarError);
      AbortSignal.timeout = () => originalTimeout.value(5);
      await assert.rejects(
        exportCvPdf(selected),
        (error) => error instanceof PdfAvatarError && error.cause?.name === "TimeoutError",
      );
      assert.equal(shares, 0);
      assert.equal(
        await exportCvPdf(applyCvPdfExportSelection(data, { ...selection, includeAvatar: false })),
        "shared",
      );
      assert.equal(shares, 1);
      assert.equal(requests, 2);
    } finally {
      globalThis.fetch = originalFetch;
      globalThis.navigator = originalNavigator;
      Object.defineProperty(AbortSignal, "timeout", originalTimeout);
    }
  },
);

await test("section layout starts complete and excludes disabled entries only from publication", () => {
  const regular = { id: "project", title: "Project", kind: null, showInCv: true };
  const openSource = {
    ...regular,
    id: "contribution",
    title: "Contribution",
    section: "openSource",
  };
  const document = {
    ...createEmptyCvDocument(),
    projects: [regular, openSource],
    projectOrder: [openSource.id, regular.id],
  };

  assert.deepEqual(
    createDefaultCvSectionLayout()
      .filter(({ enabled }) => enabled)
      .map(({ id }) => id),
    ["positions", "educations", "projects", "certifications", "papers", "awards"],
  );
  assert.deepEqual(createPublicCvDocument(document).projects, [regular]);
  assert.equal(
    reviewCvPublication(
      { ...document, sectionLayout: createDefaultCvSectionLayout() },
      document,
    ).changedSections.includes("sectionLayout"),
    false,
  );
  assert.equal(
    cvCompletionSteps({
      ...document,
      sectionLayout: document.sectionLayout.map((section) =>
        section.id === "projects" ? { ...section, enabled: false } : section,
      ),
    }).experience,
    false,
  );
  assert.equal(cvCompletionSteps(document).experience, true);

  const sectionLayout = [
    { id: "openSource", enabled: true },
    { id: "projects", enabled: false },
    ...document.sectionLayout.filter(({ id }) => id !== "openSource" && id !== "projects"),
  ];
  assert.equal(
    cvDocumentSchema.safeParse({ ...document, sectionLayout: sectionLayout.slice(1) }).success,
    false,
  );
  const configured = { ...document, sectionLayout };
  const publicCv = createPublicCvDocument(configured);
  assert.deepEqual(publicCv.sectionLayout, sectionLayout);
  assert.deepEqual(publicCv.projects, [openSource]);
  assert.deepEqual(publicCv.projectOrder, [openSource.id]);
  assert.deepEqual(configured.projects, [regular, openSource]);
  assert.deepEqual(
    createPublicCvDocument({
      ...configured,
      sectionLayout: sectionLayout.map(({ id }) => ({ id, enabled: true })),
    }).projectOrder,
    document.projectOrder,
  );

  assert.equal(
    cvDocumentSchema.safeParse({
      ...document,
      sectionLayout: [sectionLayout[0], ...sectionLayout.slice(0, -1)],
    }).success,
    false,
  );
  assert.equal(
    cvDocumentSchema.safeParse({
      ...document,
      sectionLayout: [{ id: "unknown", enabled: true }, ...sectionLayout.slice(1)],
    }).success,
    false,
  );
});

await test("GitHub import exposes only public repository fields", async () => {
  const repositories = await fetchGitHubRepositories(
    "example",
    new AbortController().signal,
    async (url, init) => {
      const request = new Request(url, init);
      assert.equal(new URL(request.url).pathname, "/users/example/repos");
      assert.equal(init.credentials, "omit");
      assert.equal(request.headers.has("authorization"), false);
      const repo = {
        name: "public",
        html_url: "https://github.com/example/public",
        private: false,
        owner: { email: "unused@example.test" },
      };
      return Response.json([
        repo,
        { ...repo, name: "secret", private: true },
        { ...repo, name: "unknown", private: undefined },
        { ...repo, name: "organization", visibility: "internal" },
      ]);
    },
  );
  assert.deepEqual(
    repositories.map(({ name }) => name),
    ["public"],
  );
  assert.equal(JSON.stringify(repositories).includes("unused@example.test"), false);
});

await test("cancelling a GitHub search aborts the in-flight repository request", async () => {
  const controller = new AbortController();
  const search = fetchGitHubRepositories("example", controller.signal, async (url, init) => {
    const request = new Request(url, init);
    await Promise.resolve();
    request.signal.throwIfAborted();
    return Response.json([]);
  });
  controller.abort();
  await assert.rejects(search, { name: "AbortError" });
});

await test("GitHub tags keep the first spelling and apply the limit after deduplication", () => {
  const repository = {
    createdAt: "2024-01-01",
    description: null,
    fork: false,
    htmlUrl: "https://github.com/example/library",
    language: "Go",
    name: "library",
    topics: ["", "go", "API", "ａｐｉ", " ", "cli", "grpc", "json", "http", "db", "sql"],
  };
  assert.deepEqual(repositoryToProject(repository).tags, [
    "Go",
    "API",
    " ",
    "cli",
    "grpc",
    "json",
    "http",
    "db",
  ]);
  assert.deepEqual(repositoryToProject({ ...repository, language: null, topics: [""] }).tags, []);
});

await test("publication review compares visible project order within each section", () => {
  const project = { id: "p1", title: "Project", showInCv: true };
  const contribution = { id: "o1", title: "Library", section: "openSource", showInCv: true };
  const document = {
    ...createEmptyCvDocument(),
    sectionLayout: createDefaultCvSectionLayout().map(({ id }) => ({ id, enabled: true })),
    projects: [
      project,
      contribution,
      { ...project, id: "p2" },
      { ...contribution, id: "o2" },
      { ...contribution, id: "hidden", showInCv: false },
    ],
  };
  const published = createPublicCvDocument(document);
  for (const [projectOrder, expected] of [
    [["o1", "p1", "hidden", "o2", "p2"], []],
    [["o2", "p1", "o1", "p2"], ["openSource"]],
    [["p2", "o1", "p1", "o2"], ["projects"]],
  ]) {
    const review = reviewCvPublication({ ...document, projectOrder }, published);
    assert.deepEqual(review.changedSections, expected);
    assert.equal(review.hiddenCount, 1);
  }
  const renamed = {
    ...document,
    projects: document.projects.map((item) =>
      item.id === contribution.id ? { ...item, title: "Updated library" } : item,
    ),
  };
  assert.deepEqual(reviewCvPublication(renamed, published).changedSections, ["openSource"]);
  const disabled = reviewCvPublication(
    { ...renamed, sectionLayout: createDefaultCvSectionLayout() },
    { ...published, sectionLayout: createDefaultCvSectionLayout() },
  );
  assert.deepEqual(disabled.changedSections, []);
  assert.equal(disabled.hiddenCount, 3);
});

await test(
  "CV description formats agree on the page and in the PDF",
  { timeout: 60_000 },
  async () => {
    const awardUrl = "https://award.example/proof";
    const paperUrl = "https://paper.example/proof";
    const positionUrl = "https://job.example/proof";
    const profileUrl = "https://profile.example/proof";
    const educationUrl = "https://school.example/proof";
    const projectUrl = "https://project.example/proof";
    const openSourceUrl = "https://oss.example/proof";
    const document = {
      ...createEmptyCvDocument(),
      username: "example",
      sectionLayout: createDefaultCvSectionLayout().map(({ id }) => ({ id, enabled: true })),
      profile: { bio: `See [proof](${profileUrl})` },
      educations: [
        {
          id: "school",
          institution: "School",
          showInCv: true,
          description: `See [proof](${educationUrl})`,
        },
      ],
      projects: [
        {
          id: "project",
          title: "Project",
          showInCv: true,
          description: `See [proof](${projectUrl})`,
        },
        {
          id: "oss",
          section: "openSource",
          title: "Contribution",
          showInCv: true,
          description: `See [proof](${openSourceUrl})`,
        },
      ],
      awards: [
        {
          id: "award",
          title: "Award",
          issuer: "Org",
          showInCv: true,
          description: `See [proof](${awardUrl})`,
          startDate: null,
          url: null,
        },
      ],
      papers: [
        {
          id: "paper",
          title: "Paper",
          venue: "Venue",
          authors: null,
          showInCv: true,
          description: `See [proof](${paperUrl})`,
          startDate: null,
          url: null,
        },
      ],
      positions: [
        {
          id: "job",
          company: "Co",
          role: "Engineer",
          employmentType: "full-time",
          showInCv: true,
          description: `See [proof](${positionUrl})`,
          startDate: "2020-01",
          endDate: null,
          location: null,
        },
      ],
    };
    const originalLocale = getLocale;
    const originalPositionFormat = cvDescriptionFormat.positions;
    const { getDocument } = await import("pdfjs-dist");
    async function assertDescriptionLinks(linked, plain) {
      const html = renderToStaticMarkup(createElement(CvView, document));
      for (const url of linked) assert.ok(html.includes(`href="${url}"`));
      for (const url of plain) {
        assert.ok(!html.includes(`href="${url}"`));
        assert.ok(html.includes(`[proof](${url})`));
      }

      const blob = await renderCvPdfBlob(document);
      const loading = getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
      try {
        const page = await (await loading.promise).getPage(1);
        assert.deepEqual(
          new Set((await page.getAnnotations()).map(({ url }) => url)),
          new Set(linked),
        );
        const text = (await page.getTextContent()).items.map(({ str }) => str).join("");
        for (const url of plain) assert.ok(text.includes(`[proof](${url})`));
      } finally {
        await loading.destroy();
      }
    }

    try {
      overwriteGetLocale(() => "en");
      const linked = [awardUrl, educationUrl, openSourceUrl, profileUrl, projectUrl];
      await assertDescriptionLinks([...linked, positionUrl], [paperUrl]);
      Object.assign(cvDescriptionFormat, { positions: "plain" });
      await assertDescriptionLinks(linked, [paperUrl, positionUrl]);
    } finally {
      Object.assign(cvDescriptionFormat, { positions: originalPositionFormat });
      overwriteGetLocale(originalLocale);
    }
  },
);
