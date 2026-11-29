import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createEmptyCvDocument,
  createPublicCvDocument,
  cvDocumentSchema,
  parseCvDocumentPayload,
} from "@working-cv/cv-document";
import {
  dateRangeDurationInMonths,
  formatCertificationDateRange,
} from "../apps/web/src/lib/cv-date.ts";
import { orderItems } from "../apps/web/src/lib/order-items.ts";
import { mergeProfileImportIntoDocument } from "../apps/web/src/lib/merge-profile-import.ts";

test("month durations include both displayed months; certification dates never imply current work", () => {
  for (const year of [1900, 1999, 2000, 2024, 2099]) {
    for (let month = 0; month < 12; month += 1) {
      const startDate = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 7);
      for (let span = 0; span < 37; span += 1) {
        const now = new Date(Date.UTC(year, month + span, 1));
        const endDate = now.toISOString().slice(0, 7);
        assert.equal(dateRangeDurationInMonths({ startDate, endDate }), span + 1);
        assert.equal(dateRangeDurationInMonths({ startDate }, now), span + 1);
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

test("partial order retains every item once before and after publication", () => {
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

test("version one keeps legacy optional groups and round trips appearance without altering CV data", () => {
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

test("reimport is idempotent without discarding URLs that differ by path or query case", () => {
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

test("import at the collection limit is atomic and a duplicate fits without consuming capacity", () => {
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
