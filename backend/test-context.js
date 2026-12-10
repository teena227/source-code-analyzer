import { embedQuery } from "./services/embedder.js";
import { searchChunks, getNeighborChunks, closeDb } from "./services/vectorStore.js";
import { buildExpandedContext } from "./services/contextBuilder.js";

const repo = "expressjs_cors";
const question = "Can I pass a function for the origin option? Show an example.";

const queryVector = await embedQuery(question); 
const retrieved = await searchChunks(queryVector, repo, 5);
const neighbors = await getNeighborChunks(retrieved, repo);

console.log("Retrieved chunks:", retrieved.length);
console.log("With neighbors:", neighbors.length);

const context = buildExpandedContext(retrieved, neighbors);
console.log("Context length (chars):", context.length);
console.log("\n===== CONTEXT =====\n");
console.log(context);

await closeDb();