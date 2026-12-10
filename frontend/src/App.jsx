import { useEffect, useState } from "react";
import { getRepos, ingestRepo, deleteRepo } from "./api";
import Chat from "./Chat";

export default function App() {
  const [repos, setRepos] = useState([]);
  const [selectedRepo, setSelectedRepo] = useState("");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null); 

  async function loadRepos() {
    try {
      const data = await getRepos();
      setRepos(data.repos);
      setSelectedRepo((current) => current || data.repos[0] || "");
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  useEffect(() => {
    loadRepos();
  }, []);

  async function handleIngest(e) {
    e.preventDefault();
    if (!url.trim() || loading) return;

    setLoading(true);
    setMessage(null);
    try {
      const data = await ingestRepo(url.trim());
      setMessage({
        type: "success",
        text: `Indexed ${data.repo}: ${data.files} files, ${data.chunks} chunks.`,
      });
      setUrl("");
      await loadRepos();
      setSelectedRepo(data.repo);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!selectedRepo || loading) return;
    if (!window.confirm(`Delete "${selectedRepo}" and its chat history?`)) return;

    setMessage(null);
    try {
      await deleteRepo(selectedRepo);
      const data = await getRepos();
      setRepos(data.repos);
      setSelectedRepo(data.repos[0] || "");
      setMessage({ type: "success", text: "Repository deleted." });
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold text-emerald-400">
          Source Code Analyzer
        </h1>
        <p className="mt-2 text-slate-400">
          Add a GitHub repository, then ask questions about its code.
        </p>

        {/* Repo add form */}
        <form onSubmit={handleIngest} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://github.com/owner/repo"
            disabled={loading}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 outline-none focus:border-emerald-400 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="rounded-lg bg-emerald-500 px-5 py-2 font-semibold text-slate-900 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Indexing..." : "Add repo"}
          </button>
        </form>

        {loading && (
          <p className="mt-3 text-sm text-slate-400">
            Cloning and indexing the repository. This can take up to a minute...
          </p>
        )}

        {message && (
          <p
            className={`mt-3 rounded-lg px-4 py-2 text-sm ${
              message.type === "error"
                ? "bg-red-500/10 text-red-300"
                : "bg-emerald-500/10 text-emerald-300"
            }`}
          >
            {message.text}
          </p>
        )}

        {/* Repo selector + delete */}
        <div className="mt-8">
          <label className="mb-2 block text-sm text-slate-400">
            Repository to chat with
          </label>
          <div className="flex gap-3">
            <select
              value={selectedRepo}
              onChange={(e) => setSelectedRepo(e.target.value)}
              className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 outline-none focus:border-emerald-400"
            >
              {repos.length === 0 && <option value="">No repositories yet</option>}
              {repos.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleDelete}
              disabled={!selectedRepo || loading}
              className="rounded-lg border border-red-500/50 px-4 py-2 text-sm text-red-300 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Delete
            </button>
          </div>
        </div>

        {/* Chat window */}
        <Chat key={selectedRepo} repo={selectedRepo} />
      </div>
    </div>
  );
}