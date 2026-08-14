import { describe, expect, it } from "vitest";
import {
  LinkedInArchiveError,
  mergeLinkedInArchiveIntoDocument,
  parseLinkedInCsvFiles,
} from "./linkedin-archive";

describe("LinkedIn archive parsing", () => {
  it("maps the supported CSV files into an editable CV draft", () => {
    const draft = parseLinkedInCsvFiles(
      new Map([
        [
          "Positions.csv",
          'Company Name,Title,Description,Location,Started On,Finished On\nAcme,"Senior Engineer","Built APIs,\nand platforms",Seoul,May 2020,June 2024',
        ],
        [
          "Education.csv",
          "School Name,Degree Name,Field Of Study,Start Date,End Date\nSeoul University,Bachelor,Computer Science,March 2016,February 2020",
        ],
        [
          "Certifications.csv",
          "Name,Authority,License Number,Started On,Url\nCloud Architect,Cloud Org,ABC-1,January 2024,https://example.com/credential",
        ],
        [
          "Projects.csv",
          "Title,Description,Started On,Finished On,Url\nPortfolio,Personal site,2023-02-01,2023-08-01,https://example.com",
        ],
        [
          "Profile.csv",
          "First Name,Last Name,Headline,Summary,Geo Location\nAlex,Kim,Software Engineer,Product builder,Seoul",
        ],
      ]),
    );

    expect(draft.positions).toEqual([
      {
        company: "Acme",
        description: "Built APIs,\nand platforms",
        endDate: "2024-06",
        employmentType: "full-time",
        location: "Seoul",
        role: "Senior Engineer",
        startDate: "2020-05",
      },
    ]);
    expect(draft.educations[0]).toMatchObject({
      degree: "Bachelor",
      endDate: "2020-02",
      fieldOfStudy: "Computer Science",
      institution: "Seoul University",
      startDate: "2016-03",
    });
    expect(draft.certifications[0]).toMatchObject({
      credentialId: "ABC-1",
      issuer: "Cloud Org",
      name: "Cloud Architect",
      startDate: "2024-01",
    });
    expect(draft.projects[0]).toMatchObject({
      endDate: "2023-08",
      startDate: "2023-02",
      title: "Portfolio",
    });
    expect(draft.profile).toMatchObject({
      bio: "Product builder",
      displayName: "Alex Kim",
      headline: "Software Engineer",
      location: "Seoul",
    });
    expect(draft.warnings).toEqual({ defaultedEmploymentTypes: 1, skippedRows: 0 });
  });

  it("preserves a recognized employment type and skips incomplete positions", () => {
    const draft = parseLinkedInCsvFiles(
      new Map([
        [
          "Positions.csv",
          "Company Name,Title,Started On,Employment Type\nAcme,Engineer,2024-03,Internship\nMissing Date,Engineer,,Full-time",
        ],
      ]),
    );

    expect(draft.positions).toHaveLength(1);
    expect(draft.positions.at(0)?.employmentType).toBe("internship");
    expect(draft.warnings).toEqual({ defaultedEmploymentTypes: 0, skippedRows: 1 });
  });

  it("rejects archives without supported profile data", () => {
    expect(() => parseLinkedInCsvFiles(new Map([["Connections.csv", "First Name\nAlex"]]))).toThrow(
      new LinkedInArchiveError("no_supported_data"),
    );
  });
});

describe("LinkedIn archive merge", () => {
  it("fills empty profile fields and appends only unique entries", () => {
    let nextId = 0;
    const document = mergeLinkedInArchiveIntoDocument(
      {
        positionOrder: ["existing-position"],
        positions: [
          {
            company: "Acme",
            employmentType: "full-time",
            id: "existing-position",
            role: "Engineer",
            startDate: "2020-05",
          },
        ],
        profile: { displayName: "Existing Name", headline: null },
        projectOrder: [],
        projects: [],
      },
      {
        certifications: [],
        educations: [
          {
            institution: "Example University",
            degree: "Bachelor",
            startDate: "2016-03",
          },
        ],
        positions: [
          {
            company: "Acme",
            employmentType: "internship",
            role: "Engineer",
            startDate: "2020-05",
          },
          {
            company: "Beta",
            employmentType: "full-time",
            role: "Senior Engineer",
            startDate: "2024-07",
          },
        ],
        profile: { displayName: "Imported Name", headline: "Product Engineer" },
        projects: [],
      },
      () => `imported-${++nextId}`,
    );

    expect(document.positions).toHaveLength(2);
    expect(document.positionOrder).toEqual(["existing-position", "imported-1"]);
    expect(document.educations).toEqual([
      {
        degree: "Bachelor",
        id: "imported-2",
        institution: "Example University",
        startDate: "2016-03",
      },
    ]);
    expect(document.profile).toMatchObject({
      displayName: "Existing Name",
      headline: "Product Engineer",
    });
  });
});
