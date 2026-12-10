import dotenv from "dotenv";
import { MongoClient } from "mongodb";

dotenv.config();

const client = new MongoClient(process.env.MONGODB_URI);

try {
  await client.connect();
  await client.db("admin").command({ ping: 1 });
  console.log("Connected to MongoDB Atlas");

  const collection = client.db("code_analyzer").collection("test");
  const result = await collection.insertOne({ hello: "world", createdAt: new Date() });
  console.log("Inserted document id:", result.insertedId.toString());
} catch (err) {
  console.error("Connection failed:", err.message);
} finally {
  await client.close();
}