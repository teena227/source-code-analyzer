import { cloneRepo, getCodeFiles, cleanupRepo } from "./services/repoLoader.js";

const url = "https://github.com/expressjs/cors";

console.log("Cloning...");
const dir = await cloneRepo(url);

const files = await getCodeFiles(dir);
console.log("Total code files found:", files.length);

files.slice(0, 10).forEach((f) => {
  console.log(`${f.path}  (${f.content.length} chars)`);
});

await cleanupRepo(dir);
console.log("Cleaned up temp folder");