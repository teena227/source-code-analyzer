import { simpleGit } from "simple-git";
import fs from "fs/promises";
import path from "path";

const IGNORED_DIRS = new Set([
  "node_modules", ".git", "dist", "build", ".next",
  "__pycache__", "venv", ".venv", "coverage",
]);

const ALLOWED_EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".py", ".java",
  ".go", ".cpp", ".c", ".cs", ".md",
]);

const MAX_FILE_SIZE = 200 * 1024; 


export function isValidGithubUrl(url) {
  return /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+(\.git)?\/?$/.test(url);
}

export function getRepoName(url) {
  return url
    .replace(/\/$/, "")
    .replace(/\.git$/, "")
    .split("/")
    .slice(-2)
    .join("_");
}

export async function cloneRepo(url) {
  if (!isValidGithubUrl(url)) {
    throw new Error("Invalid GitHub URL");
  }

  const dest = path.join(process.cwd(), "tmp", getRepoName(url));

  await fs.rm(dest, { recursive: true, force: true });
  await fs.mkdir(path.dirname(dest), { recursive: true });

  await simpleGit().clone(url, dest, ["--depth", "1"]);
  return dest;
}

export async function getCodeFiles(rootDir) {
  const results = [];

  async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        await walk(fullPath);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext)) continue;

        const stat = await fs.stat(fullPath);
        if (stat.size > MAX_FILE_SIZE) continue;

        const content = await fs.readFile(fullPath, "utf-8");
        results.push({
          path: path.relative(rootDir, fullPath).replaceAll("\\", "/"),
          extension: ext,
          content,
        });
      }
    }
  }

  await walk(rootDir);
  return results;
}

export async function cleanupRepo(dir) {
  await fs.rm(dir, { recursive: true, force: true });
}