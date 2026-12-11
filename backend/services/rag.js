import dns from "dns";
import dotenv from "dotenv";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { embedQuery } from "./embedder.js";
import { searchChunks, getNeighborChunks } from "./vectorStore.js";
import { buildExpandedContext } from "./contextBuilder.js";
import { getHistory, saveMessage } from "./chatStore.js";

dotenv.config();


dns.setDefaultResultOrder("ipv4first");

const MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || null;

const CONDENSE_MODEL = process.env.GEMINI_CONDENSE_MODEL || null;

const SYSTEM_PROMPT = `You are a code assistant that answers questions about a GitHub repository.
Rules:
- Answer ONLY using the code context provided below.
- Each line in the context starts with its real line number (like "42: code"). When you cite lines, use these numbers.
- If the context does not contain the answer, say "I could not find this in the repository." Do not guess.
- Mention file paths (and line numbers) that support your answer.
- Keep the answer clear and concise. Use code blocks for code, but do not include the line-number prefixes inside code blocks.`;

const CONDENSE_PROMPT = `Given the chat history and a follow-up question, rewrite the follow-up as a single standalone question that can be understood without the history.
Rules:
- Do NOT answer the question.
- If it is already standalone, return it unchanged.
- Return only the question, nothing else.`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));


function contentToText(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .filter((part) => !part?.thought)
      .map((part) => (typeof part === "string" ? part : part?.text ?? ""))
      .join("");
  }
  return String(content ?? "");
}

function makeLlm(model) {
  return new ChatGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
    model,
    temperature: 0.2,
    maxRetries: 0, 
  });
}

function isRetryable(err) {
  const msg = String(err?.message || "").toLowerCase();
  return (
    err?.status === 503 ||
    err?.status === 429 ||
    msg.includes("fetch failed") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("enotfound")
  );
}


function getWaitMs(err, attempt) {
  if (err?.status === 429) {
  
    const match = String(err?.message || "").match(/retry in ([\d.]+)\s*s/i);
    if (match) return Math.ceil(parseFloat(match[1]) * 1000) + 1000;
    return 20000 * (attempt + 1); 
  }
  return 8000 * (attempt + 1); 
}

async function generate(messages, modelList) {
  const models =
    modelList || (FALLBACK_MODEL ? [MODEL, FALLBACK_MODEL] : [MODEL]);

  for (const model of models) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await makeLlm(model).invoke(messages);
      } catch (err) {
        const msg = String(err?.message || "");
        const hasRetryHint = /retry in ([\d.]+)\s*s/i.test(msg);
        const quotaExhausted =
          err?.status === 429 && /quota/i.test(msg) && !hasRetryHint;

        console.log(
          `[${model}] attempt ${attempt + 1} failed: ${err.status ?? "network/other"}`
        );

        
        if (quotaExhausted) {
          console.log("   Quota exhausted for this model. Check https://ai.dev/rate-limit");
          break;
        }

        if (!isRetryable(err)) throw err;
        await sleep(getWaitMs(err, attempt));
      }
    }
  }
  throw new Error(
    "Gemini quota exhausted or service unavailable. Check https://ai.dev/rate-limit and try again later."
  );
}

function formatHistory(history) {
  return history
    .map((m) => {
      const who = m.role === "user" ? "User" : "Assistant";
      return `${who}: ${String(m.content).slice(0, 500)}`; 
    })
    .join("\n");
}

async function condenseQuestion(question, history) {
  if (history.length === 0) return question; 

  const response = await generate(
    [
      ["system", CONDENSE_PROMPT],
      [
        "human",
        `Chat history:\n${formatHistory(history)}\n\nFollow-up question: ${question}`,
      ],
    ],
    CONDENSE_MODEL ? [CONDENSE_MODEL] : null
  );

  const rewritten = contentToText(response.content).trim();
  return rewritten || question;
}

export async function answerQuestion(question, repo, sessionId, ownerId, k = 5) {
  const history = await getHistory(sessionId, ownerId);
  console.log(`[memory] history messages loaded: ${history.length}`);

  const standaloneQuestion = await condenseQuestion(question, history);

  const queryVector = await embedQuery(standaloneQuestion);
  const chunks = await searchChunks(queryVector, repo, ownerId, k);

  if (chunks.length === 0) {
    return {
      answer: "No relevant code found for this repository.",
      sources: [],
      standaloneQuestion,
    };
  }


  const neighbors = await getNeighborChunks(chunks, repo, ownerId);
  const context = buildExpandedContext(chunks, neighbors);

  const response = await generate([
    ["system", SYSTEM_PROMPT],
    ["human", `Code context:\n\n${context}\n\nQuestion: ${standaloneQuestion}`],
  ]);

  const answer = contentToText(response.content);

  
  await saveMessage(sessionId, repo, ownerId, "user", question);
  await saveMessage(sessionId, repo, ownerId, "assistant", answer);

  const notFound = answer
    .toLowerCase()
    .includes("could not find this in the repository");

  return {
    answer,
    standaloneQuestion,
    sources: notFound
      ? []
      : chunks.map((c) => ({
          filePath: c.metadata.filePath,
          startLine: c.metadata.startLine,
          endLine: c.metadata.endLine,
          score: c.score,
        })),
  };
}