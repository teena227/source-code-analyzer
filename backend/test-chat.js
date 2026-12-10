import { answerQuestion } from "./services/rag.js";
import { closeDb } from "./services/vectorStore.js";

const sessionId = "test-" + Date.now(); 
const repo = "expressjs_cors";

const questions = [
  "How do I configure allowed origins?",
  "Can I pass a function for that? Show an example.",
  "What arguments does it receive?",
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (let i = 0; i < questions.length; i++) {
  const q = questions[i];
  console.log("\n==============================");
  console.log("Q:", q);

  const { answer, standaloneQuestion, sources } = await answerQuestion(q, repo, sessionId);
  console.log("Standalone:", standaloneQuestion);
  console.log("\nA:", answer);
  console.log("\nSources:");
  sources.forEach((s) =>
    console.log(`- ${s.filePath} (lines ${s.startLine}-${s.endLine})`)
  );

  if (i < questions.length - 1) {
    console.log("\n(waiting 25s to avoid rate limit...)");
    await sleep(25000);
  }
}

await closeDb();