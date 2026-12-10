import dotenv from "dotenv";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

dotenv.config();

const embeddings = new GoogleGenerativeAIEmbeddings({
  apiKey: process.env.GEMINI_API_KEY,
  model: "gemini-embedding-001",
});

export async function embedTexts(texts, batchSize = 20) {
  const all = [];
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const vectors = await embeddings.embedDocuments(batch);
    all.push(...vectors);
    console.log(`Embedded ${Math.min(i + batchSize, texts.length)}/${texts.length}`);
  }
  return all;
}

export async function embedQuery(text) {
  return embeddings.embedQuery(text);
}