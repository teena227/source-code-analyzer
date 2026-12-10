import { getDb, closeDb } from "./services/vectorStore.js";

const THIRTY_DAYS = 30 * 24 * 60 * 60; 

const db = await getDb();

await db
  .collection("chunks")
  .createIndex({ createdAt: 1 }, { expireAfterSeconds: THIRTY_DAYS });

await db
  .collection("chats")
  .createIndex({ createdAt: 1 }, { expireAfterSeconds: THIRTY_DAYS });

console.log("Expiry indexes created (30 days)");
await closeDb();