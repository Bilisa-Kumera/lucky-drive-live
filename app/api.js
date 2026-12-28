// GECH backend API client — ported from bilissalidya-prog/lottery-mobile
// (lib/api.ts, lib/api-client.ts, lib/api-auth.ts) into plain JS so the
// live Active Theory design keeps its current stack.
// Production backend: https://lottery-backend-crhn.onrender.com (Bilisa, 28 Dec 2026).
// It sends no CORS headers (OPTIONS 404, verified 28 Dec), so browsers call it
// same-origin via the /gech-api rewrite in next.config.mjs. Override in Vercel
// only with a CORS-enabled origin: NEXT_PUBLIC_API_URL=https://api.example.com
//                       NEXT_PUBLIC_WS_URL=wss://api.example.com/ws/v1
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || '/gech-api').trim().replace(/\/+$/, '');
export const WS_URL = (process.env.NEXT_PUBLIC_WS_URL || 'wss://lottery-backend-crhn.onrender.com/ws/v1').trim();
export const BACKEND_CONFIGURED = Boolean(API_URL);
const PREFIX = `${API_URL}/api/v1`;
const TIMEOUT_MS = 30000; // Render free tier cold start

export class ApiError extends Error {
  constructor(message, status = 0, errorCode = 'NETWORK_ERROR') {
    super(message); this.name = 'ApiError'; this.status = status; this.errorCode = errorCode;
  }
}
const newId = () => (crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

async function request(path, { method = 'GET', body, query, headers = {}, idempotent = false, locale } = {}) {
  if (!BACKEND_CONFIGURED) throw new ApiError('Backend not configured', 0, 'NOT_CONFIGURED');
  const url = new URL(`${PREFIX}${path}`, typeof window !== 'undefined' ? window.location.origin : 'https://gechcarequb.vercel.app');
  Object.entries(query || {}).forEach(([k, v]) => { if (v !== undefined && v !== '') url.searchParams.set(k, String(v)); });
  const h = { Accept: 'application/json', 'X-Request-ID': newId(), ...headers };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (locale) h['Accept-Language'] = locale;
  if (idempotent) h['Idempotency-Key'] = newId();
  try { const tok = localStorage.getItem('gce_token'); if (tok) h.Authorization = `Bearer ${tok}`; } catch (e) {}
  let res;
  try {
    res = await fetch(url.toString(), {
      method, cache: 'no-cache', headers: h,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) { throw new ApiError('Cannot reach the GECH server. Check your connection.', 0, 'NETWORK_ERROR'); }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json.detail || json.title || json.message || `Request failed (${res.status})`, res.status, json.errorCode || 'INTERNAL_ERROR');
  return json && 'data' in json ? json.data : json; // unwrap {data,meta} envelope
}
const get = (p, o) => request(p, o);
const post = (p, body = {}, o = {}) => request(p, { ...o, method: 'POST', body });

export const fetchConfig = locale => get('/config', { query: { locale } });
export const fetchLotteries = locale => get('/lotteries', { locale, query: { limit: 100 } });
export const fetchBoard = id => get(`/lotteries/${encodeURIComponent(id)}/board`);
export const fetchQuickPick = (id, count, exclude) => post(`/lotteries/${encodeURIComponent(id)}/quick-pick`, { count, exclude });
export const fetchWinners = (limit = 20) => get('/winners/latest', { query: { limit } });
export const fetchLiveStats = () => get('/stats/live');
export const createOrder = (lotteryId, numbers, buyer) => post('/orders', { lotteryId, numbers, buyer }, { idempotent: true });
export const submitPayment = (order, paymentMethodId, transactionReference, evidence = {}) =>
  post(`/orders/${encodeURIComponent(order.id)}/payments`, { paymentMethodId, transactionReference, manualApproval: true, evidenceText: evidence.text || undefined, evidenceImageBase64: evidence.imageBase64 || undefined, evidenceFileName: evidence.fileName || undefined },
    { idempotent: true, headers: order.orderToken ? { 'X-Order-Token': order.orderToken } : {} });
export const cancelOrder = order =>
  post(`/orders/${encodeURIComponent(order.id)}/cancel`, {},
    { headers: order.orderToken ? { 'X-Order-Token': order.orderToken } : {} });
export const lookupTicketsApi = phone => get('/tickets/lookup', { query: { phone, limit: 100 } });
export const requestOtp = (phone, purpose = 'LOGIN') => post('/auth/otp/request', { phone, purpose });
export const verifyOtp = (challengeId, code, fullName) => post('/auth/otp/verify', { challengeId, code, fullName });
export const fetchMyTickets = () => get('/me/tickets', { query: { limit: 50 } });

export function connectLiveEvents(onEvent) {
  if (!WS_URL) return () => {};
  let ws, closed = false, retry, delay = 5000;
  const open = () => {
    try { ws = new WebSocket(WS_URL); } catch (e) { return; }
    ws.onopen = () => { delay = 5000; };
    ws.onmessage = ev => { try { onEvent(JSON.parse(ev.data)); } catch (e) {} };
    ws.onclose = () => { if (!closed) { retry = setTimeout(open, delay); delay = Math.min(60000, delay * 2); } };
    ws.onerror = () => { try { ws.close(); } catch (e) {} };
  };
  open();
  return () => { closed = true; clearTimeout(retry); try { ws?.close(); } catch (e) {} };
}
