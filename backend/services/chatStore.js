import { getDb } from "./vectorStore.js";

export async function getHistory(sessionId, ownerId, limit = 6) {
  const db = await getDb();
  const docs = await db
    .collection("chats")
    .find({ sessionId, ownerId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();
  return docs.reverse(); 
}

export async function saveMessage(sessionId, repo, ownerId, role, content) {
  const db = await getDb();
  await db.collection("chats").insertOne({
    sessionId,
    repo,
    ownerId,
    role, 
    content,
    createdAt: new Date(),
  });
}