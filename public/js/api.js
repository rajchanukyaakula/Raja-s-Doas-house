/* REST API helper + real-time Server-Sent Events (SSE) client */

const TOKEN_STORAGE_KEY = 'rdh_staff_token';
const MEMBER_CODE_KEY = 'rdh_member_code';

export function getStoredToken() {
  try { return sessionStorage.getItem(TOKEN_STORAGE_KEY) || ''; } catch { return ''; }
}
export function setStoredToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    else sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch { /* ignore */ }
}

export function getSavedMemberCode() {
  try { return localStorage.getItem(MEMBER_CODE_KEY) || ''; } catch { return ''; }
}
export function setSavedMemberCode(code) {
  try {
    if (code) localStorage.setItem(MEMBER_CODE_KEY, code);
    else localStorage.removeItem(MEMBER_CODE_KEY);
  } catch { /* ignore */ }
}

export async function apiRequest(url, options = {}) {
  const headers = { 'Accept': 'application/json', ...(options.headers || {}) };
  const token = getStoredToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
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
 * Single shared SSE realtime connection across the entire SPA.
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

    for (const eventName of ['transaction.created', 'member.created', 'member.updated', 'settings.updated']) {
      es.addEventListener(eventName, (ev) => {
        try {
          const payload = JSON.parse(ev.data);
          this.emit(eventName, payload);
        } catch { /* ignore malformed frame */ }
      });
    }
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
