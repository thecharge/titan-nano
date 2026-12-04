export const AuthoringMessages = {
  render:
    "Render a saved template version with checked fields. This sends no message and executes no code.",
  scripts: "Scripts",
  templates: "Templates",
  newScript: "New script",
  newTemplate: "New template",
  scriptInstructions: "Review the source and required tools before execution.",
  scriptSource: "console.log('Hello');",
  templateBody: "# Update\n\nWork is {{status}}.",
  scriptNotice:
    "Saving and previewing this script does not execute it. Missing tools do not block authoring.",
  templateNotice:
    "Fields use double braces, for example {{status}}. Rendering sends no message and executes no code.",
  limit: "The rendered template exceeds the output limit.",
  renderTitle: "Render template",
  values: "Field values (JSON)",
  renderButton: "Render this version",
  result: "Rendered output",
  missing: "Missing fields",
  unknown: "Unknown fields",
  invalid: "Fields with the wrong type",
  back: "Back to template",
} as const;
