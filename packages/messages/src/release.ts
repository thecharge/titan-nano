export const ReleaseMessages = {
  revision: "Git did not return a valid build revision count.",
  documentationChecked:
    "Checked registered guides and package bytes. Full release approval remains separate.",
  documentation:
    "The documentation package is incomplete or changed. Run every registered guide scenario before packaging.",
  invalid: "The preview archive does not match the single-server file contract.",
  artifact: "Build the server before creating its preview archive.",
  preview: "Created a checked preview archive. Full release qualification remains required.",
  arguments: "Use pack:preview with no arguments. The output folder is dist/preview.",
  installArguments:
    "Use install:preview <archive> <new-directory>. The parent directory must exist.",
  installTarget: "The installation requires a new directory under a parent without symbolic links.",
  installed: "Installed a checked server preview. Full release qualification remains required.",
  installFailed:
    "Installation failed. Inspect the destination before retrying. No existing directory was replaced.",
} as const;
