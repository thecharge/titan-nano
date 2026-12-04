import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { SpellingConfiguration, SpellingPolicy } from "@titan/constants";
import { SpellingMessage } from "@titan/messages";
import { checkSpelling } from "../../tooling/scripts/check-spelling.ts";

const directive = ["c", "spell", ":disable"].join("");

export const spellingScanCases = [
  { path: "README.md", body: "Read the guide.", included: true, error: null },
  { path: "apps/server/src/Dockerfile", body: "FROM scratch", included: true, error: null },
  { path: "containers/local/Dockerfile", body: "FROM scratch", included: true, error: null },
  {
    path: ".titan-delivery/documentation-stage/guide.md",
    body: "Read the guide.",
    included: true,
    error: null,
  },
  {
    path: ".titan-delivery/container-state/postgres/Dockerfile",
    body: directive,
    included: false,
    error: null,
  },
  { path: ".git/Dockerfile", body: directive, included: false, error: null },
  { path: "apps/project/.git/Dockerfile", body: directive, included: false, error: null },
  { path: "apps/project/.titan/Dockerfile", body: directive, included: false, error: null },
  {
    path: "apps/project/.titan-delivery/private/Dockerfile",
    body: directive,
    included: false,
    error: null,
  },
  { path: "apps/.titan-source/Dockerfile", body: "FROM scratch", included: true, error: null },
  { path: ".titan/runs/private/Dockerfile", body: directive, included: false, error: null },
  {
    path: "apps/server/node_modules/private/Dockerfile",
    body: directive,
    included: false,
    error: null,
  },
  { path: "README.md", body: directive, included: false, error: SpellingMessage.Directive },
  {
    path: "apps/server/src/Dockerfile",
    body: directive,
    included: false,
    error: SpellingMessage.Directive,
  },
];

export const spellingLimitCases = [
  { limits: { entries: 16, depth: 4 }, error: null },
  { limits: { entries: 32, depth: 8 }, error: null },
  { limits: { entries: 1 }, error: SpellingMessage.Scope },
  { limits: { depth: 1 }, error: SpellingMessage.Scope },
];

async function checkedSpelling(root: string, files: string[], limits: unknown) {
  try {
    const code = await checkSpelling(
      root,
      async (command) => {
        for (const file of command.slice(command.indexOf(SpellingPolicy.FileArgument) + 1))
          files.push(relative(root, file).replaceAll("\\", "/"));
        return 0;
      },
      undefined,
      limits,
    );
    return { code, files, error: null };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { code: null, files, error: error.message };
  }
}

export async function spellingScan(path: string, body: string, limits: unknown = {}) {
  const root = await mkdtemp(join(tmpdir(), "titan-spelling-scope-"));
  const files: string[] = [];
  try {
    await writeFile(join(root, SpellingPolicy.File), JSON.stringify(SpellingConfiguration));
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), body);
    return await checkedSpelling(root, files, limits);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
