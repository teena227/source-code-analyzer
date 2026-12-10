import dotenv from "dotenv";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

dotenv.config();

const embeddings = new GoogleGenerativeAIEmbeddings({
  apiKey: process.env.GEMINI_API_KEY,
  model: "gemini-embedding-001",
});


const sentences = [
  "This function reads a file and returns its contents",
  "The code opens a text file and prints each line",
  "Boil the pasta for ten minutes and add salt",
  "Chop the onions and fry them in butter",
  "Football match was played yesterday evening",
];

function cosineSimilarity(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

const vectors = await embeddings.embedDocuments(sentences);

console.log("Vector length:", vectors[0].length);
console.log("");

for (let i = 0; i < sentences.length; i++) {
  for (let j = i + 1; j < sentences.length; j++) {
    const score = cosineSimilarity(vectors[i], vectors[j]).toFixed(3);
    console.log(`[${i}] vs [${j}] -> ${score}`);
  }
}