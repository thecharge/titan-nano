import { expect, test } from "bun:test";
import { projectOwnerChange } from "../../factories/projects.ts";

test.each(["removed", "reader"])(
  "keeps another project owner before a person becomes %s",
  async (mode) => {
    expect(await projectOwnerChange(mode, true)).toMatchObject({
      revision: 2,
      active: mode !== "removed",
      role: mode === "reader" ? "reader" : "editor",
    });
  },
);

test.each(["removed", "reader"])(
  "refuses to leave a project without an active owner: %s",
  async (mode) => {
    await expect(projectOwnerChange(mode, false)).rejects.toMatchObject({
      code: "REVISION_CONFLICT",
    });
  },
);
