import dotenv from "dotenv";
import { MongoClient } from "mongodb";

dotenv.config();

const client = new MongoClient(process.env.MONGODB_URI);
const DB_NAME = "code_analyzer";

async function getChunksCollection() {
  await client.connect();
  return client.db(DB_NAME).collection("chunks");
}

export async function getDb() {
  await client.connect();
  return client.db(DB_NAME);
}

export async function closeDb() {
  await client.close();
}

export async function storeChunks(chunks, vectors, ownerId) {
  const col = await getChunksCollection();
  const repo = chunks[0].metadata.repo;

  
  await col.deleteMany({ "metadata.repo": repo, "metadata.ownerId": ownerId });

  
  const createdAt = new Date();

  const docs = chunks.map((c, i) => ({
    text: c.text,
    metadata: { ...c.metadata, ownerId },
    embedding: vectors[i],
    createdAt,
  }));

  await col.insertMany(docs);
  return docs.length;
}

export async function searchChunks(queryVector, repo, ownerId, k = 5) {
  const col = await getChunksCollection();
  return col
    .aggregate([
      {
        $vectorSearch: {
          index: "vector_index",
          path: "embedding",
          queryVector,
          numCandidates: 100,
          limit: k,
          filter: {
            $and: [
              { "metadata.repo": repo },
              { "metadata.ownerId": ownerId },
            ],
          },
        },
      },
      {
        $project: {
          _id: 0,
          text: 1,
          metadata: 1,
          score: { $meta: "vectorSearchScore" },
        },
      },
    ])
    .toArray();
}

export async function getNeighborChunks(chunks, repo, ownerId, radius = 1) {
  if (chunks.length === 0) return [];
  const col = await getChunksCollection();

  const conditions = chunks.map((c) => ({
    "metadata.filePath": c.metadata.filePath,
    "metadata.chunkIndex": {
      $gte: c.metadata.chunkIndex - radius,
      $lte: c.metadata.chunkIndex + radius,
    },
  }));

  return col
    .find(
      {
        "metadata.repo": repo,
        "metadata.ownerId": ownerId,
        $or: conditions,
      },
      { projection: { _id: 0, text: 1, metadata: 1 } }
    )
    .toArray();
}

export async function listRepos(ownerId) {
  const col = await getChunksCollection();
  return col.distinct("metadata.repo", { "metadata.ownerId": ownerId });
}

export async function deleteRepo(repo, ownerId) {
  const col = await getChunksCollection();
  const result = await col.deleteMany({
    "metadata.repo": repo,
    "metadata.ownerId": ownerId,
  });

  const db = await getDb();
  await db.collection("chats").deleteMany({ repo, ownerId });

  return result.deletedCount;
}