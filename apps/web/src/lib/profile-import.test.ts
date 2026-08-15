import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  mergeProfileImportIntoDocument,
  parseResumeFile,
  parseResumeText,
  ProfileImportError,
} from "./profile-import";

describe("resume text parsing", () => {
  it("recognizes Korean and English resume sections", () => {
    const draft = parseResumeText(`요약
제품을 만드는 엔지니어입니다.

경력
코쏘
소프트웨어 엔지니어
2024-05 - 현재
웹 제품 개발

Education
Example University
Bachelor of Science
2018-03 - 2022-02

Projects
working.cv
May 2025 - Present
Encrypted CV builder`);

    expect(draft.profile?.bio).toBe("제품을 만드는 엔지니어입니다.");
    expect(draft.positions).toEqual([
      expect.objectContaining({
        company: "코쏘",
        employmentType: "full-time",
        endDate: null,
        role: "소프트웨어 엔지니어",
        startDate: "2024-05",
      }),
    ]);
    expect(draft.educations[0]).toMatchObject({
      endDate: "2022-02",
      institution: "Example University",
      startDate: "2018-03",
    });
    expect(draft.projects[0]).toMatchObject({ startDate: "2025-05", title: "working.cv" });
  });

  it("rejects text without recognizable sections", () => {
    expect(() => parseResumeText("plain unstructured text")).toThrow(
      new ProfileImportError("no_supported_data"),
    );
  });

  it("extracts structured text from a DOCX", async () => {
    const paragraphs = ["Experience", "Acme", "Engineer", "2024-01 - Present"]
      .map((value) => `<w:p><w:r><w:t>${value}</w:t></w:r></w:p>`)
      .join("");
    const archive = zipSync({
      "word/document.xml": strToU8(
        `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}</w:body></w:document>`,
      ),
    });

    const draft = await parseResumeFile(
      new File([archive], "resume.docx", {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }),
    );

    expect(draft.positions[0]).toMatchObject({ company: "Acme", role: "Engineer" });
  });
});

describe("profile import merge", () => {
  it("keeps existing profile values and appends unique imported items", () => {
    let nextId = 0;
    const result = mergeProfileImportIntoDocument(
      {
        positionOrder: [],
        positions: [],
        profile: { bio: "Existing" },
        projectOrder: ["existing"],
        projects: [
          {
            id: "existing",
            showInCv: true,
            title: "working.cv",
            url: "https://github.com/acme/working.cv",
          },
        ],
      },
      {
        certifications: [],
        educations: [],
        positions: [],
        profile: { bio: "Imported" },
        projects: [
          {
            showInCv: true,
            title: "working.cv",
            url: "https://github.com/acme/working.cv",
          },
          {
            showInCv: true,
            title: "new-project",
            url: "https://github.com/acme/new-project",
          },
        ],
      },
      () => `imported-${++nextId}`,
    );

    expect(result.profile?.bio).toBe("Existing");
    expect(result.projects).toHaveLength(2);
    expect(result.projectOrder).toEqual(["existing", "imported-1"]);
  });
});
