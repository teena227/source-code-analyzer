import {
  cloneRepo,
  getCodeFiles,
  cleanupRepo,
  getRepoName,
} from "./services/repoLoader.js";
import { chunkFiles } from "./services/chunker.js";

const url = "https://github.com/expressjs/cors";

const dir = await cloneRepo(url);
const files = await getCodeFiles(dir);
const chunks = await chunkFiles(files, getRepoName(url));

console.log("Files:", files.length);
console.log("Chunks:", chunks.length);
console.log("");

chunks.slice(0, 3).forEach((c, i) => {
  console.log(`--- Chunk ${i} ---`);
  console.log(c.metadata);
  console.log(c.text.slice(0, 200));
  console.log("");
});

await cleanupRepo(dir);