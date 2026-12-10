import { embedQuery } from "./services/embedder.js";
import { searchChunks, closeDb } from "./services/vectorStore.js";

const question = "How do I configure allowed origins?";
const queryVector = await embedQuery(question);

const results = await searchChunks(queryVector, "expressjs_cors", 4);

results.forEach((r, i) => {
  console.log(`\n#${i + 1}  score: ${r.score.toFixed(3)}`);
  console.log(`${r.metadata.filePath}  (lines ${r.metadata.startLine}-${r.metadata.endLine})`);
  console.log(r.text.slice(0, 150));
});

await closeDb();