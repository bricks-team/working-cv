import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createEmptyCvDocument,
  createPublicCvDocument,
  cvContactLocation,
  cvContactLocationMaxLength,
  cvPdfOptionsSchema,
  cvDocumentSchema,
  parseCvDocumentPayload,
  resolveCvSectionLayout,
} from "@working-cv/cv-document";
import {
  dateRangeDurationInMonths,
  formatCertificationDateRange,
  formatPickerMonth,
  parsePickerMonth,
} from "../apps/web/src/lib/cv-date.ts";
import { cvCompletionSteps, reviewCvPublication } from "../apps/web/src/lib/cv-review.ts";
import { orderItems } from "../apps/web/src/lib/order-items.ts";
import { createExperienceTimeline } from "../apps/web/src/lib/experience-timeline.ts";
import { buildDailySeries, parseInsightsSearch } from "../apps/web/src/routes/-insights-range.ts";
import {
  addDays,
  buildMonthWeeks,
} from "../packages/design-system/src/components/date-picker/calendar-date.ts";
import { mergeProfileImportIntoDocument } from "../apps/web/src/lib/merge-profile-import.ts";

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

await test("version one keeps legacy optional groups and round trips appearance without altering CV data", () => {
  const legacy = {
    profile: { displayName: "박하나", headline: "Études", links: [] },
    positions: [],
    positionOrder: [],
    projects: [{ id: "one", showInCv: true, title: "Project" }],
    projectOrder: [],
  };
  assert.deepEqual(parseCvDocumentPayload(JSON.stringify(legacy), 1), legacy);
  for (const backgroundColor of ["#FFFFFF", "#000000", "#e1dA08", "#18212F"]) {
    const document = { ...legacy, appearance: { backgroundColor } };
    assert.deepEqual(parseCvDocumentPayload(JSON.stringify(document), 1), document);
    assert.deepEqual(createPublicCvDocument(document), document);
  }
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

await test("combined contact location preserves older documents and respects clearing", () => {
  const empty = createEmptyCvDocument();
  for (const profile of [
    { address: "1 Main St" },
    { location: "Seoul" },
    { location: "Seoul", address: "Seoul" },
    { location: "Seoul", address: "1 Main St" },
  ]) {
    const legacy = { ...empty, profile };
    assert.deepEqual(parseCvDocumentPayload(JSON.stringify(legacy), 1), legacy);
    assert.equal(
      cvContactLocation(legacy.profile),
      [...new Set([profile.location, profile.address].filter(Boolean))].join(", "),
    );
    assert.equal(cvContactLocation({ ...profile, contactLocation: null }), null);
    assert.equal(cvContactLocation({ ...profile, contactLocation: "Busan" }), "Busan");
  }
  const contactLocation = cvContactLocation({
    location: "x".repeat(160),
    address: "a".repeat(500),
  });
  assert.equal(contactLocation.length, cvContactLocationMaxLength);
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
  const options = {
    appearance: { background: "white" },
    certificationIds: [],
    educationIds: [],
    includeAvatar: false,
    positionIds: [],
    projectIds: [],
  };
  assert.deepEqual(cvPdfOptionsSchema.parse(options), options);
  assert.deepEqual(cvPdfOptionsSchema.parse({ ...options, awardIds: [allowed.id] }).awardIds, [
    allowed.id,
  ]);
});

await test("section layout keeps legacy defaults and excludes disabled entries only from publication", () => {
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
    resolveCvSectionLayout()
      .filter(({ enabled }) => enabled)
      .map(({ id }) => id),
    ["positions", "educations", "projects", "certifications", "papers", "awards"],
  );
  assert.deepEqual(createPublicCvDocument(document).projects, [regular]);
  assert.equal(
    reviewCvPublication(
      { ...document, sectionLayout: resolveCvSectionLayout() },
      document,
    ).changedSections.includes("sectionLayout"),
    false,
  );
  assert.equal(
    cvCompletionSteps({
      ...document,
      sectionLayout: [{ id: "projects", enabled: false }],
    }).experience,
    false,
  );
  assert.equal(cvCompletionSteps(document).experience, true);

  const sectionLayout = [
    { id: "openSource", enabled: true },
    { id: "projects", enabled: false },
  ];
  const configured = { ...document, sectionLayout };
  const publicCv = createPublicCvDocument(configured);
  assert.deepEqual(resolveCvSectionLayout(publicCv.sectionLayout).slice(0, 2), sectionLayout);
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
    cvDocumentSchema.safeParse({ ...document, sectionLayout: [sectionLayout[0], sectionLayout[0]] })
      .success,
    false,
  );
  assert.equal(
    cvDocumentSchema.safeParse({ ...document, sectionLayout: [{ id: "unknown", enabled: true }] })
      .success,
    false,
  );
});
