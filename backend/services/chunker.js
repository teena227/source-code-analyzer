import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const LANGUAGE_MAP = {
  ".js": "js",
  ".jsx": "js",
  ".ts": "js",
  ".tsx": "js",
  ".py": "python",
  ".java": "java",
  ".go": "go",
  ".cpp": "cpp",
  ".c": "cpp",
  ".md": "markdown",
};

const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 150;

function getSplitter(extension) {
  const language = LANGUAGE_MAP[extension];
  if (language) {
    return RecursiveCharacterTextSplitter.fromLanguage(language, {
      chunkSize: CHUNK_SIZE,
      chunkOverlap: CHUNK_OVERLAP,
    });
  }
  return new RecursiveCharacterTextSplitter({
    chunkSize: CHUNK_SIZE,
    chunkOverlap: CHUNK_OVERLAP,
  });
}

export async function chunkFiles(files, repoName) {
  const chunks = [];

  for (const file of files) {
    const splitter = getSplitter(file.extension);
    const docs = await splitter.createDocuments([file.content]);

    docs.forEach((doc, index) => {
      chunks.push({
        text: doc.pageContent,
        metadata: {
          repo: repoName,
          filePath: file.path,
          chunkIndex: index,
          startLine: doc.metadata?.loc?.lines?.from ?? null,
          endLine: doc.metadata?.loc?.lines?.to ?? null,
        },
      });
    });
  }

  return chunks;
}