const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";


function getOwnerId() {
  try {
    let id = localStorage.getItem("ownerId");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("ownerId", id);
    }
    return id;
  } catch {
    return "anonymous"; 
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      "x-owner-id": getOwnerId(),
    },
    ...options,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    
  }

  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export const getRepos = () => request("/api/repos");

export const ingestRepo = (url) =>
  request("/api/ingest", {
    method: "POST",
    body: JSON.stringify({ url }),
  });

export const sendChat = (question, repo, sessionId) =>
  request("/api/chat", {
    method: "POST",
    body: JSON.stringify({ question, repo, sessionId }),
  });

export const deleteRepo = (repo) =>
  request(`/api/repos/${encodeURIComponent(repo)}`, {
    method: "DELETE",
  });