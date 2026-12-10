# Source Code Analyzer

Ask questions about any public GitHub repository in plain English. Paste a repo link, and the app reads the code, finds the relevant parts, and answers with the exact file names and line numbers it used.

## Screenshots

**Add a repository and start chatting**

![Home screen](screenshots/home.png)

**Answers come with code examples and sources (file and line numbers)**

![Answer](screenshots/answer-top.png)

![Sources](screenshots/answer-sources.png)

## Features

- Add any public GitHub repository by URL
- Ask questions in natural language and get answers grounded in the repo's code
- Every answer lists its sources with file paths and line numbers
- Follow-up questions work (the app remembers the conversation)
- Code examples are returned complete, not cut in half
- Each visitor sees only their own repositories
- Repositories and chats expire automatically after 30 days
## Tech Stack

| Part | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| Database | MongoDB Atlas (with Atlas Vector Search) |
| AI | Google Gemini (embeddings and chat) |
| Text splitting | LangChain.js |

## How It Works

**Adding a repository**

1. The backend clones the repo (latest version only) into a temporary folder.
2. It keeps only useful files (source code and docs) and skips folders like `node_modules`.
3. Each file is split into small overlapping chunks, and every chunk remembers its file path and line numbers.
4. Each chunk is converted into an embedding (a list of numbers that captures its meaning) using Gemini.
5. Chunks and embeddings are stored in MongoDB Atlas, and the temporary folder is deleted.

**Asking a question**

1. If it is a follow-up, the question is rewritten so it makes sense on its own.
2. The question is converted into an embedding.
3. Atlas Vector Search finds the most similar chunks from the user's repository.
4. Neighbouring chunks are added, so code is not cut in the middle.
5. The chunks, with real line numbers, are sent to Gemini, which answers only from that code.
6. The answer and its sources (file and lines) are shown in the chat.
## Project Structure

```
source-code-analyzer/
├── backend/
│   ├── server.js              # Express server, CORS, rate limiting
│   ├── routes/
│   │   └── api.js             # ingest, repos, delete and chat routes
│   ├── services/
│   │   ├── repoLoader.js      # clone repo and read code files
│   │   ├── chunker.js         # split files into chunks
│   │   ├── embedder.js        # create embeddings with Gemini
│   │   ├── vectorStore.js     # MongoDB storage and vector search
│   │   ├── contextBuilder.js  # merge chunks into numbered code blocks
│   │   ├── chatStore.js       # save and load chat history
│   │   └── rag.js             # question to answer pipeline
│   └── setup-indexes.js       # one-time script for expiry indexes
└── frontend/
    └── src/
        ├── App.jsx            # repo form, dropdown, delete
        ├── Chat.jsx           # chat window and sources
        └── api.js             # calls to the backend
```

## Local Setup

**Requirements:** Node.js, Git, a MongoDB Atlas cluster, and a Gemini API key.

**1. Clone and install**

```bash
git clone https://github.com/teena227/source-code-analyzer.git
cd source-code-analyzer

cd backend
npm install

cd ../frontend
npm install
```

**2. Add environment variables**

Copy `backend/.env.example` to `backend/.env` and fill in your values (see the next section).

**3. Create the Atlas Vector Search index**

In Atlas, create a Vector Search index named `vector_index` on the `chunks` collection of the `code_analyzer` database with this definition:

```json
{
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 3072, "similarity": "cosine" },
    { "type": "filter", "path": "metadata.repo" },
    { "type": "filter", "path": "metadata.ownerId" }
  ]
}
```

Then run the expiry setup once:

```bash
cd backend
node setup-indexes.js
```

**4. Run the app**

```bash
# terminal 1
cd backend
npm run dev

# terminal 2
cd frontend
npm run dev
```

Open http://localhost:5173
## Environment Variables

**Backend** (`backend/.env`)

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Your Google Gemini API key |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `GEMINI_MODEL` | Gemini model used to answer questions |
| `FRONTEND_URL` | Allowed frontend origin(s) for CORS, comma separated |
| `PORT` | Server port (default 5000) |

**Frontend** (`frontend/.env`, optional)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend URL (default http://localhost:5000) |

## Limitations

- Only public GitHub repositories are supported.
- Repositories larger than 600 chunks are rejected to protect API quota.
- Each browser gets its own private list of repositories, saved by a browser ID. There is no login, so clearing browser data or switching browsers shows an empty list.
- Answers depend on the retrieved code. If the answer is not in the repo, the app says so instead of guessing.
- The free tiers of Gemini and MongoDB Atlas have usage limits, so heavy use can be slowed or blocked.