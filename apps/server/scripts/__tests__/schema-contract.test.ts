import { CriticalityLevel } from "@graphql-inspector/core";
import { describe, expect, it, vi } from "vitest";
import {
  compareSchemaContracts,
  formatSchemaChanges,
  hasBreakingSchemaChanges,
  readSchemaAtRef,
  resolveSchemaBaseRef,
} from "../lib/schema-contract";

describe("resolveSchemaBaseRef", () => {
  it("prefers a CLI argument over the environment", () => {
    expect(resolveSchemaBaseRef(["release/v2"], { GRAPHQL_SCHEMA_BASE_REF: "origin/main" })).toBe(
      "release/v2",
    );
  });

  it("uses the environment before the default", () => {
    expect(resolveSchemaBaseRef([], { GRAPHQL_SCHEMA_BASE_REF: "origin/release" })).toBe(
      "origin/release",
    );
    expect(resolveSchemaBaseRef([], {})).toBe("origin/main");
  });
});

describe("readSchemaAtRef", () => {
  it("reads the committed server schema without invoking a shell", () => {
    const runGit = vi.fn(() => "type Query { viewer: String }");

    expect(readSchemaAtRef("origin/main", runGit)).toContain("type Query");
    expect(runGit).toHaveBeenCalledWith("git", ["show", "origin/main:apps/server/schema.graphql"]);
  });

  it("turns a missing ref into an actionable error", () => {
    const runGit = vi.fn(() => {
      throw new Error("missing");
    });

    expect(() => readSchemaAtRef("origin/main", runGit)).toThrow(
      "Unable to read apps/server/schema.graphql from origin/main. Fetch the base ref and retry.",
    );
  });
});

describe("compareSchemaContracts", () => {
  it("classifies additive, dangerous, and breaking changes", async () => {
    const oldSchema = `
      enum Role { MEMBER }
      type Query { viewer: String }
    `;
    const newSchema = `
      enum Role { ADMIN MEMBER }
      type Query { health: Boolean }
    `;

    const changes = await compareSchemaContracts(oldSchema, newSchema);
    const levels = changes.map((change) => change.criticality.level);

    expect(levels).toContain(CriticalityLevel.Breaking);
    expect(levels).toContain(CriticalityLevel.Dangerous);
    expect(levels).toContain(CriticalityLevel.NonBreaking);
    expect(formatSchemaChanges(changes)).toContain("[BREAKING]");
    expect(hasBreakingSchemaChanges(changes)).toBe(true);
  });

  it("allows a contract containing only additive changes", async () => {
    const changes = await compareSchemaContracts(
      "type Query { viewer: String }",
      "type Query { health: Boolean viewer: String }",
    );

    expect(hasBreakingSchemaChanges(changes)).toBe(false);
  });
});
