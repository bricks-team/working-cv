import { parse } from "@babel/parser";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, matchesGlob, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Input } from "postcss";
import tokenize from "postcss/lib/tokenize";
import GithubSlugger from "github-slugger";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";

export function repositoryFiles(root = process.cwd(), paths = []) {
  return [
    ...new Set(
      execFileSync(
        "git",
        ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...paths],
        {
          cwd: root,
          encoding: "utf8",
        },
      )
        .split("\0")
        .filter(Boolean),
    ),
  ].filter((file) => existsSync(resolve(root, file)));
}

function prose(node, preserveCode = false) {
  if (["code", "html", "blockquote"].includes(node.type)) return "";
  if (node.type === "inlineCode") return preserveCode ? node.value : "TECHNICAL_NAME";
  if (node.type === "text") return node.value;
  if (node.type === "image") return node.alt;
  if (node.type === "break") return "\n";
  return node.children?.map((child) => prose(child, preserveCode)).join("") ?? "";
}

const sentenceSegmenter = new Intl.Segmenter("en", { granularity: "sentence" });
const commandStart =
  /^(?:Add|Apply|Avoid|Check|Choose|Compare|Confirm|Create|Do not|Enable|Exclude|Follow|Import|Include|Install|Keep|Never|Open|Preserve|Put|Read|Record|Remove|Replace|Retain|Run|Save|Select|Set|Show|Start|Stop|Update|Use|Verify|Wait|Write)\b/i;

export function checkProse(text, { line = 1 } = {}) {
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
  const sentenceInput = normalized
    .replace(/\b(?:e\.g\.|i\.e\.|Mr\.|Mrs\.|Ms\.|Dr\.|vs\.)/gi, (value) =>
      value.replaceAll(".", "·"),
    )
    .replace(/\b(?:[A-Z]\.\s*)+(?=[A-Z][a-z])/g, (value) => value.replaceAll(".", "·"));
  for (const { segment, index } of sentenceSegmenter.segment(sentenceInput)) {
    const sentence = normalized.slice(index, index + segment.length).trim();
    const startsWithCondition = /^(?:After|Before|If|When)\b/.test(sentence);
    const action = startsWithCondition
      ? sentence.slice(sentence.indexOf(",") + 1).trim()
      : sentence;
    const limit = commandStart.test(action) ? 20 : 25;
    const count =
      sentence.match(/TECHNICAL_NAME|SOURCE_URL|[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+|\.\p{N}+)*/gu)
        ?.length ?? 0;
    if (count > limit)
      violations.push({ line, message: `Sentence has ${count} words; limit is ${limit}` });
  }
  return violations;
}

export function checkMarkdown(source, { headingRoot, template = false } = {}) {
  const tree = fromMarkdown(source, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  const violations = [];
  const paragraphs = new Map();
  let previousHeading = (headingRoot ?? 1) - 1;
  const visit = (node) => {
    if (["code", "blockquote"].includes(node.type)) return;
    const line = node.position?.start.line ?? 1;
    if (node.type === "html") {
      if (template) {
        const comment = /^\s*<!--\s*(?<content>[\s\S]*?)\s*-->\s*$/.exec(node.value);
        const content = comment?.groups.content;
        if (
          /^[a-z]/i.test(content ?? "") &&
          !/^(?:prettier-ignore|markdownlint-|vale )/i.test(content)
        )
          violations.push(...checkProse(content, { line }));
      }
      return;
    }
    if (node.type === "heading" && headingRoot !== undefined) {
      if (node.depth < headingRoot || (node.depth === 1 && previousHeading > 0))
        violations.push({ line, message: "Use one document title at the permitted heading level" });
      else if (node.depth > previousHeading + 1)
        violations.push({ line, message: `Heading skips level ${previousHeading + 1}` });
      previousHeading = node.depth;
    }
    if (["paragraph", "heading", "tableCell"].includes(node.type)) {
      const text = prose(node);
      violations.push(...checkProse(text, { line }));
      if (node.type === "paragraph") {
        const key = prose(node, true).replace(/\s+/g, " ").trim();
        if (key.split(" ").length >= 6) {
          if (paragraphs.has(key))
            violations.push({
              line,
              message: `Duplicate paragraph from line ${paragraphs.get(key)}`,
            });
          else paragraphs.set(key, line);
        }
      }
      if (template) node.children?.forEach(visit);
    } else node.children?.forEach(visit);
  };
  visit(tree);
  if (headingRoot !== undefined && previousHeading < headingRoot)
    violations.push({ line: 1, message: "Add a document title or template heading" });
  return violations;
}

export function parseSourceFile(source, file) {
  const plugins = [];
  if (/\.[cm]?tsx?$/.test(file)) plugins.push(["typescript", { dts: /\.d\.[cm]?ts$/.test(file) }]);
  if (/\.[jt]sx$/.test(file)) plugins.push("jsx");
  return parse(source, { sourceType: "unambiguous", attachComment: false, plugins });
}

export function stylesheetComments(source, file) {
  const input = new Input(source, { from: file, map: false });
  const tokens = tokenize(input);
  const comments = [];
  while (!tokens.endOfFile()) {
    const [type, raw, start, last] = tokens.nextToken();
    if (type === "comment") {
      comments.push({
        type: "StyleComment",
        value: raw.slice(2, -2),
        start,
        end: last + 1,
        loc: { start: input.fromOffset(start) },
      });
    }
  }
  return comments;
}

export function checkComments(source, file) {
  const comments = file.endsWith(".css")
    ? stylesheetComments(source, file)
    : (parseSourceFile(source, file).comments ?? []);
  return comments.flatMap((comment) => {
    const text = comment.value.replace(/^\s*\* ?/gm, "").trim();
    if (
      comment.value.startsWith("!") ||
      /^(?:@license\b|@preserve\b|Copyright\b|©|SPDX-|(?:MIT|Apache|BSD|ISC) License\b|Licensed under\b)/im.test(
        text,
      )
    )
      return [];
    if (
      /^(?:@ts-(?:check|nocheck|ignore|expect-error)\b|(?:oxlint|eslint)(?:-|\s)|(?:oxfmt|prettier)-ignore\b|(?:istanbul|c8) ignore\b)/i.test(
        text,
      ) ||
      /^(?:[#@]__\w+__\b|[#@]\s*source(?:Mapping)?URL\s*=|@vite-ignore\b|@jsx(?:Frag|ImportSource|Runtime)?\b)/i.test(
        text,
      ) ||
      (comment.type === "CommentLine" &&
        /^\/\s*<(?:reference|amd-(?:dependency|module))\b/.test(text))
    )
      return [];
    if (
      comment.type === "StyleComment" &&
      /^(?:autoprefixer:|postcss-|rtl:|@noflip\b|stylelint-)/i.test(text)
    )
      return [];
    if (
      comment.type === "CommentBlock" &&
      comment.value.startsWith("*") &&
      (/^@(?:deprecated|internal)\b/m.test(text) ||
        (/\.[cm]?jsx?$/.test(file) &&
          /^@(?:(?:param|arg(?:ument)?|returns?)\s+\{|(?:type(?:def)?|satisfies|import|template|implements|extends|this|overload|enum|callback|constructor|readonly|private|protected|public|override)\b)/m.test(
            text,
          )))
    )
      return [];
    return [
      {
        line: comment.loc.start.line,
        message: "Remove the source comment. Document durable constraints in the owning document.",
      },
    ];
  });
}

export function documentOwner(file, policy) {
  const exclusion = policy.exclusions.find((entry) => matchesGlob(file, entry.pattern));
  if (exclusion) return { excluded: exclusion.reason };
  const entry = policy.owners.find((rule) => matchesGlob(file, rule.pattern));
  return entry ? { owner: entry.owner === "self" ? file : entry.owner } : null;
}

export function documentHeadingAnchors(source) {
  const slugger = new GithubSlugger();
  const anchors = new Set();
  const visit = (node) => {
    if (node.type === "heading") anchors.add(slugger.slug(prose(node, true)));
    else node.children?.forEach(visit);
  };
  visit(fromMarkdown(source, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] }));
  return anchors;
}

export function checkDocumentLinks(source, file, root = process.cwd()) {
  const tree = fromMarkdown(source, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  const violations = [];
  const anchorsByPath = new Map();
  const visit = (node) => {
    if (
      ["link", "definition", "image"].includes(node.type) &&
      !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(node.url)
    ) {
      const [pathname, anchor] = node.url.split("#", 2);
      let actual;
      let decodedAnchor;
      try {
        const path = decodeURIComponent(pathname.split("?", 1)[0]);
        actual = path ? resolve(root, dirname(file), path) : resolve(root, file);
        decodedAnchor = anchor && decodeURIComponent(anchor);
      } catch {
        violations.push({
          line: node.position.start.line,
          message: `Invalid link encoding: ${node.url}`,
        });
        return;
      }
      if (!existsSync(actual))
        violations.push({
          line: node.position.start.line,
          message: `Missing link target: ${node.url}`,
        });
      else if (decodedAnchor && extname(actual).toLowerCase() === ".md") {
        if (!anchorsByPath.has(actual)) {
          anchorsByPath.set(
            actual,
            documentHeadingAnchors(
              actual === resolve(root, file) ? source : readFileSync(actual, "utf8"),
            ),
          );
        }
        if (!anchorsByPath.get(actual).has(decodedAnchor)) {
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
    if (drafts.length && !/\.md$/i.test(file)) {
      violations.push(`${file}: Publication drafts must use .md`);
      continue;
    }
    const markdown = /\.(?:md|txt)$/i.test(file);
    const code = /\.(?:css|[cm]?[jt]sx?)$/.test(file);
    if (!markdown && !code) continue;
    const classification = documentOwner(file, policy);
    if (!drafts.length && classification?.excluded) continue;
    if (markdown && !drafts.length && !classification)
      violations.push(`${file}: Assign a document owner`);
    try {
      const source = readFileSync(resolve(root, file), "utf8");
      const template = /^\.github\/(?:pull_request_template(?:\/|\.md$)|ISSUE_TEMPLATE\/)/i.test(
        file,
      );
      const findings = markdown
        ? checkMarkdown(source, {
            template,
            headingRoot: file.endsWith(".md") && !drafts.length ? 1 + Number(template) : undefined,
          })
        : checkComments(source, file);
      if (markdown && !drafts.length) findings.push(...checkDocumentLinks(source, file, root));
      violations.push(...findings.map((item) => `${file}:${item.line}: ${item.message}`));
    } catch (error) {
      violations.push(`${file}: ${error.message}`);
    }
  }
  for (const violation of violations) console.error(violation);
  if (violations.length) process.exitCode = 1;
  else console.log("Writing and ownership checks passed. Manual STE review remains required.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
