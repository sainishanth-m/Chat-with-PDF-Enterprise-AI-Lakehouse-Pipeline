const API_BASE = '/api';

export async function fetchStats() {
  const res = await fetch(`${API_BASE}/stats`);
  if (!res.ok) throw new Error(`Failed to fetch stats: ${res.statusText}`);
  return res.json();
}

export async function fetchBronze() {
  const res = await fetch(`${API_BASE}/bronze`);
  if (!res.ok) throw new Error(`Failed to fetch bronze records: ${res.statusText}`);
  return res.json();
}

export async function fetchSilver() {
  const res = await fetch(`${API_BASE}/silver`);
  if (!res.ok) throw new Error(`Failed to fetch silver chunks: ${res.statusText}`);
  return res.json();
}

export async function fetchGold() {
  const res = await fetch(`${API_BASE}/gold`);
  if (!res.ok) throw new Error(`Failed to fetch gold vectors: ${res.statusText}`);
  return res.json();
}

export async function runPipeline(documents = null) {
  const payload = documents ? { documents } : { include_samples: true };
  const res = await fetch(`${API_BASE}/pipeline/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Pipeline execution failed: ${res.statusText}`);
  }
  return res.json();
}

export async function resetPipeline() {
  const res = await fetch(`${API_BASE}/pipeline/reset`, {
    method: 'POST'
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Reset failed: ${res.statusText}`);
  }
  return res.json();
}

export async function uploadDocument(formData) {
  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.detail || `Upload failed: ${res.statusText}`);
  }
  return res.json();
}

export async function searchVectors(query, topK = 3) {
  const res = await fetch(`${API_BASE}/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, top_k: topK })
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.detail || `Search failed: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchDeltaLog(layer) {
  const res = await fetch(`${API_BASE}/delta-log/${layer}`);
  if (!res.ok) throw new Error(`Failed to fetch ${layer} delta log: ${res.statusText}`);
  return res.json();
}

export async function sendChatMessage(message, chatHistory = [], apiKey = '', fileName = '', documentId = '') {
  const payload = {
    message,
    chat_history: chatHistory,
    ...(apiKey ? { api_key: apiKey } : {}),
    ...(fileName ? { file_name: fileName } : {}),
    ...(documentId ? { document_id: documentId } : {})
  };
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.detail || `Chat request failed: ${res.statusText}`);
  }
  return res.json();
}
