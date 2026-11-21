import { Database } from "bun:sqlite";
import { join } from "node:path";
import {
  EmbedderName,
  ErrorCode,
  KnowledgeMeaningLocal,
  LocalEmbedder,
  LocalModelEmbedderName,
  ScriptSandbox,
} from "@titan/constants";
import { TitanError } from "@titan/errors";
import { KnowledgeMessage } from "@titan/messages";
import {
  type Embedder,
  type KnowledgeMeaning,
  KnowledgeVectorBlobSchema,
  type KnowledgeVectorHit,
  type KnowledgeVectorIndex,
  type KnowledgeVectorRow,
  KnowledgeVectorRowsSchema,
} from "@titan/types";
import type * as SqliteVec from "sqlite-vec";

async function load<T>(name: string): Promise<T> {
  return (await import(name)) as T;
}

function paddedVector(vector: number[]): Float32Array {
  const padded = new Float32Array(LocalEmbedder.Dimension);
  padded.set(vector);
  return padded;
}

function bytes(vector: number[]): Uint8Array {
  return new Uint8Array(paddedVector(vector).buffer);
}

function score(squaredDistance: number): number {
  return Math.max(
    0,
    KnowledgeMeaningLocal.Full - squaredDistance * KnowledgeMeaningLocal.HalfSquare,
  );
}

function squaredDistance(left: Float32Array, right: Float32Array): number {
  return left.reduce((sum, value, index) => sum + (value - (right[index] ?? 0)) ** 2, 0);
}

function portableNearest(
  database: Database,
  vector: number[],
  limit: number,
): KnowledgeVectorHit[] {
  const input = paddedVector(vector);
  const hits: KnowledgeVectorRow[] = [];
  for (const value of database.query(KnowledgeMeaningLocal.PortableRowsSql).iterate()) {
    const row = KnowledgeVectorBlobSchema.parse(value);
    const saved = new Float32Array(row.embedding.slice().buffer);
    const hit = { id: row.id, distance: squaredDistance(input, saved) };
    const position = hits.findIndex((current) => hit.distance < current.distance);
    if (position >= 0) hits.splice(position, 0, hit);
    else if (hits.length < limit) hits.push(hit);
    if (hits.length > limit) hits.pop();
  }
  return hits.map((hit) => ({ id: hit.id, score: score(hit.distance) }));
}

export function unavailableEmbedder(name: string): Embedder {
  return {
    name,
    ready: async () => false,
    embed: async () => {
      throw new TitanError(ErrorCode.NotBuilt, KnowledgeMessage.EmbedderModelUnavailable);
    },
  };
}

export function selectEmbedder(embedders: readonly Embedder[] = [], configured?: string): Embedder {
  const requested = configured ?? embedders[0]?.name ?? EmbedderName.Local;
  const name =
    requested === EmbedderName.Local &&
    embedders.some((embedder) => embedder.name === LocalModelEmbedderName)
      ? LocalModelEmbedderName
      : requested;
  return embedders.find((embedder) => embedder.name === name) ?? unavailableEmbedder(name);
}

export async function openVectorIndex(
  path: string,
  platform: string = process.platform,
): Promise<KnowledgeVectorIndex> {
  const portable = platform === ScriptSandbox.Mac;
  const database = new Database(path);
  try {
    if (!portable) {
      const sqliteVec = await load<typeof SqliteVec>(KnowledgeMeaningLocal.SqliteVec);
      sqliteVec.load(database);
    }
    database.run(KnowledgeMeaningLocal.DropSql);
    database.run(
      portable ? KnowledgeMeaningLocal.PortableCreateSql : KnowledgeMeaningLocal.CreateSql,
    );
  } catch (error) {
    database.close();
    throw error;
  }
  const remove = async (id: string) => {
    database.run(KnowledgeMeaningLocal.DeleteSql, [id]);
  };
  return {
    remove,
    replace: async (id, vector) => {
      await remove(id);
      database.run(KnowledgeMeaningLocal.InsertSql, [id, bytes(vector)]);
    },
    nearest: async (vector, limit) =>
      portable
        ? portableNearest(database, vector, limit)
        : KnowledgeVectorRowsSchema.parse(
            database.query(KnowledgeMeaningLocal.NearestSql).all(bytes(vector), limit),
          ).map((row) => ({ id: row.id, score: score(row.distance ** 2) })),
    close: async () => {
      database.close();
    },
  };
}

export function localMeaning(
  home: string,
  embedder: Embedder,
  platform: string = process.platform,
): KnowledgeMeaning {
  return {
    embedder,
    open: () =>
      openVectorIndex(
        join(
          home,
          platform === ScriptSandbox.Mac
            ? KnowledgeMeaningLocal.PortableFile
            : KnowledgeMeaningLocal.VectorFile,
        ),
        platform,
      ),
  };
}
