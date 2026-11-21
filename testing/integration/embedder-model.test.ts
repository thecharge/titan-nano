import { test } from "bun:test";
import { EmbedderGate } from "@titan/constants";
import { realModelFindsRelated } from "../factories/embedder-model.ts";

test(
  "the prepared real model finds a related entry offline with both vector implementations",
  realModelFindsRelated,
  EmbedderGate.TimeoutMilliseconds,
);
