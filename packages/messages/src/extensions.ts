export const ExtensionMessages = {
  install:
    "Install a versioned plugin or provider extension after compatibility and collision checks.",
  update: "Upgrade or roll back an extension with explicit approval for expanded privileges.",
  remove: "Remove an extension when no active dependent extensions require it.",
  ingress: "Accept authenticated, deduplicated provider events with loop and actor guards.",
  read: "Read one installed extension manifest and active revision.",
  list: "List installed extensions in the active workspace.",
  incompatible:
    "This extension manifest is incompatible with Titan's core API or collides with an existing namespace.",
  forbiddenCapability:
    "This extension requests a forbidden capability outside Titan's sandbox boundary.",
  privilegeApprovalRequired:
    "Expanded extension privileges require explicit approval before activation.",
  dependedOn: "Another active extension depends on this namespace.",
  forgedIngress: "This provider callback failed signature, actor mapping, or loop checks.",
  missing: "This extension is not available.",
} as const;
