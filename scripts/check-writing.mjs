import { parse } from "@babel/parser";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, matchesGlob, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";

export function repositoryFiles(root = process.cwd()) {
  return [
    ...new Set(
      execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
        cwd: root,
        encoding: "utf8",
      })
        .split("\0")
        .filter(Boolean),
    ),
  ].filter((file) => existsSync(resolve(root, file)));
}

function prose(node) {
  if (["code", "html", "blockquote"].includes(node.type)) return "";
  if (node.type === "inlineCode") return "TECHNICAL_NAME";
  if (node.type === "text") return node.value;
  return node.children?.map(prose).join("") ?? "";
}

export function checkProse(text, { line = 1, instruction = false } = {}) {
  const normalized = text
    .replace(/https?:\/\/\S+/g, "SOURCE_URL")
    .replace(/\s+/g, " ")
    .trim();
  const violations = [];
  if (/[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(normalized)) {
    violations.push({ line, message: "Use English for authored technical prose" });
  }
  for (const phrase of [
    "in order to",
    "prior to",
    "subsequent to",
    "utilize",
    "utilizes",
    "utilized",
    "utilizing",
  ]) {
    if (new RegExp(`\\b${phrase}\\b`, "i").test(normalized))
      violations.push({ line, message: `Replace complex phrase: ${phrase}` });
  }
  const limit = instruction ? 20 : 25;
  for (const sentence of normalized.split(/(?<=[.!?])\s+(?=[A-Z0-9])/)) {
    const count =
      sentence.match(/TECHNICAL_NAME|SOURCE_URL|[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu)?.length ??
      0;
    if (count > limit)
      violations.push({ line, message: `Sentence has ${count} words; limit is ${limit}` });
  }
  return violations;
}

export function checkMarkdown(source) {
  const tree = fromMarkdown(source, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  const violations = [];
  const paragraphs = new Map();
  const visit = (node, instruction = false) => {
    if (["code", "blockquote", "html"].includes(node.type)) return;
    if (node.type === "list") instruction = Boolean(node.ordered);
    if (["paragraph", "heading", "tableCell"].includes(node.type)) {
      const text = prose(node);
      const line = node.position?.start.line ?? 1;
      violations.push(...checkProse(text, { line, instruction }));
      if (node.type === "paragraph") {
        const key = text.replace(/\s+/g, " ").trim().toLowerCase();
        if (key.split(" ").length >= 6) {
          if (paragraphs.has(key))
            violations.push({
              line,
              message: `Duplicate paragraph from line ${paragraphs.get(key)}`,
            });
          else paragraphs.set(key, line);
        }
      }
    } else node.children?.forEach((child) => visit(child, instruction));
  };
  visit(tree);
  return violations;
}

export function checkComments(source, file) {
  const plugins = [];
  if (/\.[cm]?tsx?$/.test(file)) plugins.push("typescript");
  if (/\.[jt]sx$/.test(file)) plugins.push("jsx");
  const tree = parse(source, { sourceType: "unambiguous", plugins });
  return (tree.comments ?? []).flatMap((comment) => {
    let text = comment.value.replace(/^\s*\* ?/gm, "").trim();
    if (
      /^(?:@ts-|(?:oxlint|eslint)-|istanbul |c8 |[#@]__|[#@]\s*source|@license|@preserve|Copyright|SPDX-)/i.test(
        text,
      )
    )
      return [];
    if (/^<(?:reference|amd-)/.test(text)) return [];
    const violations = [];
    if (comment.type === "CommentBlock" && comment.value.startsWith("*") && !text) {
      violations.push({ line: comment.loc.start.line, message: "Remove empty JSDoc" });
    }
    text = text.replace(/`[^`]+`/g, "TECHNICAL_NAME");
    return [
      ...violations,
      ...checkMarkdown(text).map((item) => ({
        ...item,
        line: comment.loc.start.line + item.line - 1,
      })),
    ];
  });
}

export function documentOwner(file, policy) {
  const exclusion = policy.exclusions.find((entry) => matchesGlob(file, entry.pattern));
  if (exclusion) return { excluded: exclusion.reason };
  const entry = policy.owners.find((rule) => matchesGlob(file, rule.pattern));
  return entry ? { owner: entry.owner === "self" ? file : entry.owner } : null;
}

function headingAnchor(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

export function checkDocumentLinks(source, file, root = process.cwd()) {
  const tree = fromMarkdown(source, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  const violations = [];
  const visit = (node) => {
    if (
      ["link", "definition", "image"].includes(node.type) &&
      !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(node.url)
    ) {
      const [pathname, anchor] = node.url.split("#");
      const target = resolve(root, dirname(file), decodeURIComponent(pathname || ""));
      const actual = pathname ? target : resolve(root, file);
      if (!existsSync(actual))
        violations.push({
          line: node.position.start.line,
          message: `Missing link target: ${node.url}`,
        });
      else if (anchor && extname(actual).toLowerCase() === ".md") {
        const headings = fromMarkdown(readFileSync(actual, "utf8")).children.filter(
          (entry) => entry.type === "heading",
        );
        if (
          !headings.some((heading) => headingAnchor(prose(heading)) === decodeURIComponent(anchor))
        ) {
          violations.push({
            line: node.position.start.line,
            message: `Missing heading: ${node.url}`,
          });
        }
      }
    }
    if (node.type !== "code") node.children?.forEach(visit);
  };
  visit(tree);
  return violations;
}

function main() {
  const root = process.cwd();
  const drafts = process.argv.slice(2).filter((argument) => argument !== "--");
  const policy = JSON.parse(readFileSync(resolve(root, "config/documentation.json"), "utf8"));
  const violations = [];
  for (const entry of [...policy.owners, ...policy.exclusions]) {
    if (!entry.pattern || !(entry.owner || entry.reason))
      violations.push("Invalid documentation classification");
    if (entry.owner && entry.owner !== "self" && !existsSync(resolve(root, entry.owner)))
      violations.push(`Missing owner: ${entry.owner}`);
  }
  const files = drafts.length ? drafts : repositoryFiles(root);
  for (const file of files) {
    const markdown = /\.(?:md|txt)$/i.test(file);
    const code = /\.[cm]?[jt]sx?$/.test(file);
    if (!markdown && !code) continue;
    const classification = documentOwner(file, policy);
    if (!drafts.length && classification?.excluded) continue;
    if (markdown && !drafts.length && !classification)
      violations.push(`${file}: Assign a document owner`);
    if (drafts.length && !/\.md$/i.test(file)) {
      violations.push(`${file}: Publication drafts must use .md`);
      continue;
    }
    try {
      const source = readFileSync(resolve(root, file), "utf8");
      const findings = markdown ? checkMarkdown(source) : checkComments(source, file);
      if (markdown && !drafts.length) findings.push(...checkDocumentLinks(source, file, root));
      violations.push(...findings.map((item) => `${file}:${item.line}: ${item.message}`));
    } catch (error) {
      violations.push(`${file}: ${error.message}`);
    }
  }
  for (const violation of violations) console.error(violation);
  if (violations.length) process.exitCode = 1;
  else
    console.log(
      `Writing and ownership checks passed for ${files.length} paths. Manual STE review remains required.`,
    );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
