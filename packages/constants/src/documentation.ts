export const PackageReadme = {
  File: "README.md",
  Title: "# ",
  HeadingPattern: /^#{1,6}\s/,
  Sections: ["## Responsibilities", "## Public contract", "## Verification", "## Limits"],
} as const;

export enum ReadmeFinding {
  Missing = "missing-readme",
  Title = "package-title",
  Sections = "required-sections",
  EmptySection = "empty-section",
}

export const PortableDocumentationSettings = {
  file: "documentation.json",
  encoding: "base64",
  maximumBytes: 25165824,
  version: 1,
} as const;

export const GuideInputSettings = {
  manifest: "documentation/producers.json",
  maximumBytes: 1048576,
} as const;
