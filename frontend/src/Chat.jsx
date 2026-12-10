import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { sendChat } from "./api";

const SUGGESTIONS = [
  "What does this project do?",
  "What is the main entry point of this code?",
  "How is error handling done?",
  "Which files contain the tests?",
];

const markdownComponents = {
  pre: ({ children }) => (
    <pre className="my-3 overflow-x-auto rounded-lg bg-slate-950 p-3 text-sm">
      {children}
    </pre>
  ),
  code: ({ children, className }) =>
    className ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="rounded bg-slate-950 px-1.5 py-0.5 text-sm text-emerald-300">
        {children}
      </code>
    ),
  p: ({ children }) => <p className="my-2 leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="my-2 list-disc pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal pl-6">{children}</ol>,
  h3: ({ children }) => <h3 className="mt-4 mb-1 font-semibold">{children}</h3>,
};

function Sources({ sources }) {
  if (!sources || sources.length === 0) return null;

  
  const unique = [
    ...new Map(
      sources.map((s) => [`${s.filePath}:${s.startLine}-${s.endLine}`, s])
    ).values(),
  ];

  return (
    <div className="mt-3 border-t border-slate-700 pt-2">
      <p className="mb-1 text-xs uppercase tracking-wide text-slate-500">Sources</p>
      <ul className="space-y-1">
        {unique.map((s) => (
          <li
            key={`${s.filePath}:${s.startLine}-${s.endLine}`}
            className="text-xs text-slate-400"
          >
            <span className="text-emerald-400">{s.filePath}</span>
            {s.startLine != null && ` (lines ${s.startLine}-${s.endLine})`}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Chat({ repo }) {
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendQuestion(raw) {
    const question = raw.trim();
    if (!question || loading || !repo) return;

    setMessages((m) => [...m, { role: "user", content: question }]);
    setInput("");
    setLoading(true);

    try {
      const data = await sendChat(question, repo, sessionId);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.answer, sources: data.sources },
      ]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: err.message, isError: true },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendQuestion(input);
  }

  function handleNewChat() {
    setMessages([]);
    setSessionId(crypto.randomUUID()); 
  }

  return (
    <div className="mt-8 rounded-lg border border-slate-700 bg-slate-800/50">
      <div className="flex items-center justify-between border-b border-slate-700 px-4 py-2">
        <span className="text-sm text-slate-400">
          Chatting with <span className="text-emerald-400">{repo || "..."}</span>
        </span>
        <button
          onClick={handleNewChat}
          disabled={messages.length === 0 || loading}
          className="rounded-md border border-slate-600 px-3 py-1 text-xs text-slate-300 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          New chat
        </button>
      </div>

      <div className="h-[420px] space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="pt-16 text-center">
            <p className="text-slate-500">Ask something about the code, or try one of these:</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => sendQuestion(s)}
                  disabled={!repo || loading}
                  className="rounded-full border border-slate-600 px-3 py-1.5 text-sm text-slate-300 hover:border-emerald-400 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <div
              className={`max-w-[85%] rounded-lg px-4 py-2 ${
                m.role === "user"
                  ? "bg-emerald-500 text-slate-900"
                  : m.isError
                  ? "bg-red-500/10 text-red-300"
                  : "bg-slate-700 text-slate-100"
              }`}
            >
              {m.role === "user" || m.isError ? (
                <p className="whitespace-pre-wrap">{m.content}</p>
              ) : (
                <>
                  <ReactMarkdown components={markdownComponents}>
                    {m.content}
                  </ReactMarkdown>
                  <Sources sources={m.sources} />
                </>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-lg bg-slate-700 px-4 py-2 text-slate-400">
              Thinking...
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex gap-3 border-t border-slate-700 p-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={repo ? "Ask a question about this repo..." : "Add a repository first"}
          disabled={!repo || loading}
          maxLength={1000}
          className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 outline-none focus:border-emerald-400 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading || !repo}
          className="rounded-lg bg-emerald-500 px-5 py-2 font-semibold text-slate-900 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}