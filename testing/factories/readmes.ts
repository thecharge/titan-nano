import { PackageReadme } from "@titan/constants";

export function readmeFixture(name: string) {
  return (
    `# ${name}\n\n` +
    PackageReadme.Sections.map((section) => `${section}\n\nRead the checked source.\n`).join("\n")
  );
}
