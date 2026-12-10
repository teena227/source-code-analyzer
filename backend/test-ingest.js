import {
  cloneRepo,
  getCodeFiles,
  cleanupRepo,
  getRepoName,
} from "./services/repoLoader.js";
import { chunkFiles } from "./services/chunker.js";
import { embedTexts } from "./services/embedder.js";
import { storeChunks, closeDb } from "./services/vectorStore.js";

const url = "https://github.com/expressjs/cors";

const dir = await cloneRepo(url);
const files = await getCodeFiles(dir);
const chunks = await chunkFiles(files, getRepoName(url));
console.log("Chunks:", chunks.length);

const vectors = await embedTexts(chunks.map((c) => c.text));
const saved = await storeChunks(chunks, vectors);
console.log("Saved to Atlas:", saved);

await cleanupRepo(dir);
await closeDb();