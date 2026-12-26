/* REST API helper + private Smart Card token + non-PII SSE client */

const ADMIN_TOKEN_KEY = 'rdh_admin_token';
const CARD_TOKEN_KEY = 'rdh_card_token_private';

export function getStoredToken() {
  try { return sessionStorage.getItem(ADMIN_TOKEN_KEY) || ''; } catch { return ''; }
}
export function setStoredToken(token) {
  try {
    if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    else sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch { /* ignore */ }
}

export function getSavedCardToken() {
  try { return localStorage.getItem(CARD_TOKEN_KEY) || ''; } catch { return ''; }
}
export function setSavedCardToken(token) {
  try {
    if (token) localStorage.setItem(CARD_TOKEN_KEY, token);
    else localStorage.removeItem(CARD_TOKEN_KEY);
  } catch { /* ignore */ }
}

export async function apiRequest(url, options = {}) {
  const headers = { 'Accept': 'application/json', ...(options.headers || {}) };
  const adminToken = getStoredToken();
  if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;
  const cardToken = getSavedCardToken();
  if (cardToken) headers['X-Card-Token'] = cardToken;
  if (options.body && typeof options.body !== 'string') {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(url, { credentials: 'same-origin', ...options, headers });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = { ok: false, error: 'Unexpected server response.' };
  }
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code || 'error';
    err.payload = data;
    throw err;
  }
  return data;
}

/**
 * Shared SSE realtime connection receiving strictly non-PII invalidation signals.
 */
class RealtimeClient {
  constructor() {
    this.es = null;
    this.listeners = new Map();
    this.statusListeners = new Set();
    this.connected = false;
  }

  start() {
    if (this.es || typeof EventSource === 'undefined') return;
    const es = new EventSource('/api/events');
    this.es = es;

    es.addEventListener('connected', () => {
      this.connected = true;
      this.emitStatus(true);
    });
    es.onerror = () => {
      this.connected = false;
      this.emitStatus(false);
    };

    es.addEventListener('data.updated', (ev) => {
      try {
        const payload = JSON.parse(ev.data);
        this.emit('data.updated', payload);
      } catch { /* ignore */ }
    });
  }

  on(eventName, fn) {
    if (!this.listeners.has(eventName)) this.listeners.set(eventName, new Set());
    this.listeners.get(eventName).add(fn);
    return () => this.listeners.get(eventName)?.delete(fn);
  }

  onStatus(fn) {
    this.statusListeners.add(fn);
    fn(this.connected);
    return () => this.statusListeners.delete(fn);
  }

  emit(eventName, payload) {
    const set = this.listeners.get(eventName);
    if (!set) return;
    for (const fn of set) {
      try { fn(payload); } catch (e) { console.error(e); }
    }
  }

  emitStatus(isConnected) {
    for (const fn of this.statusListeners) {
      try { fn(isConnected); } catch { /* ignore */ }
    }
  }
}

export const realtime = new RealtimeClient();
