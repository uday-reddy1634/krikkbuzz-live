import { API_BASE_URL, DEFAULT_MATCH_ID } from '../utils/constants';

const TOKEN_STORAGE_KEY = 'krikkbuzz_jwt_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    token,
    auth = false,
    signal,
    headers: customHeaders = {},
  } = options;

  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = { ...customHeaders };

  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const bearer = token ?? (auth ? getStoredToken() : null);
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body:
        body !== undefined
          ? body instanceof FormData
            ? body
            : JSON.stringify(body)
          : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(
      `Unable to reach backend at ${API_BASE_URL}. Please ensure the server is running.`,
      0
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await response.json().catch(() => null) : await response.text().catch(() => null);

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && (data.message || data.error)) ||
      (response.status === 429
        ? 'Rate limit reached. Please wait a moment and try again.'
        : response.status === 503
          ? 'Service is temporarily unavailable. Please try again shortly.'
          : response.status === 401
            ? 'Authentication required. Please log in.'
            : response.status === 403
              ? 'You do not have permission to perform this action.'
              : `Request failed with status ${response.status}.`);
    throw new ApiError(message, response.status, data);
  }
  // Normalize ball history responses for the frontend
  if (
    /^\/api\/matches\/[^/]+\/balls(?:\?|$)/.test(path)
  ) {
    if (Array.isArray(data)) {
      return data;
    }

    if (data && Array.isArray(data.balls)) {
      return data.balls;
    }
  }
  return data;
}

// Auth
export const authApi = {
  signup: ({ name, email, password }) =>
    apiRequest('/api/auth/signup', {
      method: 'POST',
      body: { name, email, password },
    }),
  login: ({ email, password }) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
};

// Matches & Balls
export const matchesApi = {
  list: (signal) =>
    apiRequest('/api/matches', { signal }),

  get: (matchId = DEFAULT_MATCH_ID, signal) =>
    apiRequest(`/api/matches/${encodeURIComponent(matchId)}`, { signal }),

  getBalls: (matchId = DEFAULT_MATCH_ID, since = 0, signal) =>
    apiRequest(
      `/api/matches/${encodeURIComponent(matchId)}/balls?since=${encodeURIComponent(since)}`,
      { signal }
    ),

  getCurrentCycleBalls: (matchId = DEFAULT_MATCH_ID, signal) =>
    apiRequest(
      `/api/matches/${encodeURIComponent(matchId)}/balls?currentCycle=true`,
      { signal }
    ),

  simulateBall: (matchId = DEFAULT_MATCH_ID) =>
    apiRequest(`/api/matches/${encodeURIComponent(matchId)}/simulate`, {
      method: 'POST',
      auth: true,
    }),
};

// Predictions & Leaderboard
export const predictionsApi = {
  submit: ({
    matchId = DEFAULT_MATCH_ID,
    matchCycle,
    innings,
    over,
    prediction,
  }) =>
    apiRequest('/api/predictions', {
      method: 'POST',
      auth: true,
      body: {
        matchId,
        matchCycle,
        innings,
        over,
        prediction,
      },
    }),

  my: (signal) =>
    apiRequest('/api/predictions/my', {
      auth: true,
      signal,
    }),

  leaderboard: (signal) =>
    apiRequest('/api/predictions/leaderboard', { signal }),
};


// Chat
export const chatApi = {
  getMessages: (matchId = DEFAULT_MATCH_ID, signal) =>
    apiRequest(`/api/chat/${encodeURIComponent(matchId)}`, { signal }),
  sendMessage: ({ matchId = DEFAULT_MATCH_ID, message }) =>
    apiRequest('/api/chat', {
      method: 'POST',
      auth: true,
      body: { matchId, message },
    }),
  deleteMessage: (messageId) =>
    apiRequest(`/api/chat/${encodeURIComponent(messageId)}`, {
      method: 'DELETE',
      auth: true,
    }),
};

// AI Assistant
export const aiApi = {
  getCommentary: (matchId = DEFAULT_MATCH_ID, signal) =>
    apiRequest(`/api/ai/commentary/${encodeURIComponent(matchId)}`, { signal }),
  getSummary: (matchId = DEFAULT_MATCH_ID, signal) =>
    apiRequest(`/api/ai/summary/${encodeURIComponent(matchId)}`, { signal }),
  ask: (matchId = DEFAULT_MATCH_ID, question, signal) =>
    apiRequest(`/api/ai/ask/${encodeURIComponent(matchId)}`, {
      method: 'POST',
      body: { question },
      signal,
    }),
};
