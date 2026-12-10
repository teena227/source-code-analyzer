import express from "express";
import {
  cloneRepo,
  getCodeFiles,
  cleanupRepo,
  getRepoName,
  isValidGithubUrl,
} from "../services/repoLoader.js";
import { chunkFiles } from "../services/chunker.js";
import { embedTexts } from "../services/embedder.js";
import { storeChunks, listRepos, deleteRepo } from "../services/vectorStore.js";
import { answerQuestion } from "../services/rag.js";

const router = express.Router();


const MAX_CHUNKS = 600;


router.use((req, res, next) => {
  const ownerId = String(req.header("x-owner-id") || "").trim();
  if (!ownerId || ownerId.length > 100) {
    return res.status(400).json({ error: "Missing or invalid owner id." });
  }
  req.ownerId = ownerId;
  next();
});


router.post("/ingest", async (req, res) => {
  const url = String(req.body?.url || "").trim();

  if (!isValidGithubUrl(url)) {
    return res.status(400).json({
      error: "Please send a valid GitHub URL like https://github.com/owner/repo",
    });
  }

  let dir;
  try {
    dir = await cloneRepo(url);
    const files = await getCodeFiles(dir);

    if (files.length === 0) {
      return res.status(400).json({ error: "No supported code files found in this repo." });
    }

    const repo = getRepoName(url);
    const chunks = await chunkFiles(files, repo);

    if (chunks.length > MAX_CHUNKS) {
      return res.status(400).json({
        error: `Repo is too large (${chunks.length} chunks). Limit is ${MAX_CHUNKS}.`,
      });
    }

    const vectors = await embedTexts(chunks.map((c) => c.text));
    await storeChunks(chunks, vectors, req.ownerId);

    res.json({ repo, files: files.length, chunks: chunks.length });
  } catch (err) {
    console.error("Ingest error:", err.message);
    res.status(500).json({ error: "Failed to ingest repository. " + err.message });
  } finally {
    if (dir) await cleanupRepo(dir).catch(() => {});
  }
});


router.get("/repos", async (req, res) => {
  try {
    const repos = await listRepos(req.ownerId);
    res.json({ repos });
  } catch (err) {
    console.error("Repos error:", err.message);
    res.status(500).json({ error: "Could not load repositories." });
  }
});


router.delete("/repos/:repo", async (req, res) => {
  const repo = String(req.params.repo || "").trim();
  if (!repo) {
    return res.status(400).json({ error: "Repo name is required." });
  }

  try {
    const deleted = await deleteRepo(repo, req.ownerId);
    res.json({ repo, deletedChunks: deleted });
  } catch (err) {
    console.error("Delete error:", err.message);
    res.status(500).json({ error: "Could not delete repository." });
  }
});


router.post("/chat", async (req, res) => {
  const question = String(req.body?.question || "").trim();
  const repo = String(req.body?.repo || "").trim();
  const sessionId = String(req.body?.sessionId || "").trim();

  if (!question || !repo || !sessionId) {
    return res.status(400).json({
      error: "question, repo and sessionId are required",
    });
  }
  if (question.length > 1000) {
    return res.status(400).json({ error: "Question is too long (max 1000 characters)." });
  }

  try {
    const result = await answerQuestion(question, repo, sessionId, req.ownerId);
    res.json(result);
  } catch (err) {
    console.error("Chat error:", err.message);
    const busy = /quota|busy|rate/i.test(err.message);
    res.status(busy ? 503 : 500).json({
      error: busy
        ? "The AI service is busy or over its limit right now. Please try again in a bit."
        : "Something went wrong while answering. " + err.message,
    });
  }
});

export default router;