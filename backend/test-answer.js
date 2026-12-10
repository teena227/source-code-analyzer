import { answerQuestion } from "./services/rag.js";
import { closeDb } from "./services/vectorStore.js";

const questions = [
  "How do I configure allowed origins?",
  "How are preflight requests handled?",
  "How do I deploy this app to Kubernetes?", 
];

for (const q of questions) {
  console.log("\n==============================");
  console.log("Q:", q);
  const { answer, sources } = await answerQuestion(q, "expressjs_cors");
  console.log("\nA:", answer);
  console.log("\nSources:");
  sources.forEach((s) =>
    console.log(`- ${s.filePath} (lines ${s.startLine}-${s.endLine})`)
  );
}

await closeDb();