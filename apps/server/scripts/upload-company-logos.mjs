import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

parseArgs();
const bucket = "working-cv-avatars";
const cacheControl = "public, max-age=31536000, immutable";
const logos = [
  {
    archiveMember: "Figma Brand Assets/Figma Icon (Full-color)/Figma Icon (Full-color).svg",
    checksum: "9798b710e015c7f3fa6101779e323568d6a5a022651d427021262ce850467b07",
    companyId: "figma",
    sourceUrl: "https://static.figma.com/uploads/4fbf4d754dbbc027ba1530205f8747cd97d532e5",
  },
  {
    archiveMember: "Atlassian/Atlassian Mark/SVG/Atlassian mark brand RGB.svg",
    checksum: "4bde9a5f2253655b939847e8df0434bb718bd979922e2f13008a4ffe750c361d",
    companyId: "atlassian",
    sourceUrl: "https://atlassian.design/assets/1878c3d114ae/logos/atlassian_logo.zip",
  },
];

function assertSafeSvg(svg, companyId) {
  const text = svg.toString("utf8");
  if (!text.trimStart().startsWith("<svg") || !text.includes("</svg>")) {
    throw new Error(`${companyId}: source member is not an SVG`);
  }
  if (/<(?:script|foreignObject|image)\b|\bon\w+\s*=|\b(?:href|src)\s*=/i.test(text)) {
    throw new Error(`${companyId}: SVG contains disallowed active or external content`);
  }
}

await Promise.all(
  logos.map(async (logo) => {
    const response = await fetch(logo.sourceUrl);
    if (!response.ok) throw new Error(`${logo.companyId}: download failed (${response.status})`);

    const archive = Buffer.from(await response.arrayBuffer());
    const directory = mkdtempSync(join(tmpdir(), `working-cv-${logo.companyId}-`));
    let svg;
    try {
      const archivePath = join(directory, "brand-assets.zip");
      writeFileSync(archivePath, archive);
      svg = execFileSync("unzip", ["-p", archivePath, logo.archiveMember], {
        maxBuffer: 2 * 1024 * 1024,
      });
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
    const checksum = createHash("sha256").update(svg).digest("hex");
    if (checksum !== logo.checksum) {
      throw new Error(`${logo.companyId}: checksum mismatch (${checksum})`);
    }
    assertSafeSvg(svg, logo.companyId);

    execFileSync(
      "bun",
      [
        "--no-env-file",
        "--silent",
        "run",
        "wrangler",
        "r2",
        "object",
        "put",
        `${bucket}/company-logos/${logo.companyId}.svg`,
        "--pipe",
        "--content-type",
        "image/svg+xml",
        "--cache-control",
        cacheControl,
        "--remote",
        "--force",
      ],
      { input: svg, stdio: ["pipe", "inherit", "inherit"] },
    );
  }),
);
