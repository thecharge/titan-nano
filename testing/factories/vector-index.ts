import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  EmbedderFixture,
  KnowledgeLimit,
  KnowledgeMeaningLocal,
  LocalEmbedder,
  VectorIndexSetup,
} from "@titan/constants";
import { newId } from "@titan/core";
import { createFakeEmbedder } from "@titan/embedder-fake";
import { openVectorIndex } from "@titan/knowledge";
import { withTemporaryDirectory } from "@titan/test-framework/files";

export async function vectorIndex(setup: VectorIndexSetup, platform?: string) {
  return withTemporaryDirectory(async (home) => {
    const path = join(home, KnowledgeMeaningLocal.VectorFile);
    if (setup === VectorIndexSetup.Garbage) await writeFile(path, EmbedderFixture.Garbage);
    const index = await openVectorIndex(path, platform).catch(() => null);
    if (!index) return { opened: false, wrote: false, count: 0, top: false, score: null };
    try {
      const [other, id] = [newId(), newId()].sort();
      if (!id || !other) throw new Error("Fixture did not produce two entry IDs");
      const vector = await createFakeEmbedder().embed(EmbedderFixture.Text);
      if (setup === VectorIndexSetup.Ranked)
        await index.replace(
          other,
          vector.map((value) => -value),
        );
      const stored =
        setup === VectorIndexSetup.Oversize
          ? [...vector, ...new Array<number>(LocalEmbedder.Dimension).fill(1)]
          : vector;
      const wrote = await index.replace(id, stored).then(
        () => true,
        () => false,
      );
      if (setup === VectorIndexSetup.Removed) await index.remove(id);
      const hits = await index.nearest(
        vector,
        setup === VectorIndexSetup.Ranked ? 1 : KnowledgeLimit.Page,
      );
      return {
        opened: true,
        wrote,
        count: hits.length,
        top: hits[0]?.id === id,
        score: hits[0]?.score ?? null,
      };
    } finally {
      await index.close();
    }
  });
}
