/**
 * Server-only API for Vite development and Vercel Functions.
 * Do not import this file into browser application code.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const COOKIE = 'vfp_session';
const TTL_MS = 8 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 12000;
const MAX_DISHES = 4;
const buckets = new Map();

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(data));
}

function configured() {
  return typeof process.env.APP_ACCESS_PASSWORD === 'string' &&
    process.env.APP_ACCESS_PASSWORD.length >= 12 &&
    typeof process.env.SESSION_SIGNING_SECRET === 'string' &&
    process.env.SESSION_SIGNING_SECRET.length >= 32;
}

function sign(payload, secret) {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function createSession(secret, now = Date.now()) {
  const payload = String(now + TTL_MS) + '.' + randomBytes(16).toString('base64url');
  return payload + '.' + sign(payload, secret);
}

export function isValidSession(token, secret, now = Date.now()) {
  if (typeof token !== 'string' || token.length > 300) return false;
  const match = /^(\d{13})\.([a-zA-Z0-9_-]{22})\.([a-zA-Z0-9_-]{43})$/.exec(token);
  if (!match || !secret) return false;
  const expires = Number(match[1]);
  if (!Number.isSafeInteger(expires) || expires <= now || expires > now + TTL_MS) return false;
  const expected = Buffer.from(sign(match[1] + '.' + match[2], secret), 'base64url');
  const actual = Buffer.from(match[3], 'base64url');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function cookieValue(req) {
  const item = String(req.headers.cookie || '').split(';').find(p => p.trim().startsWith(COOKIE + '='));
  return item ? item.trim().slice(COOKIE.length + 1) : '';
}

function authenticated(req) {
  return configured() && isValidSession(cookieValue(req), process.env.SESSION_SIGNING_SECRET);
}

function passwordMatches(password) {
  if (typeof password !== 'string' || !configured()) return false;
  const a = createHash('sha256').update(password).digest();
  const b = createHash('sha256').update(process.env.APP_ACCESS_PASSWORD).digest();
  return timingSafeEqual(a, b);
}

function sameOrigin(req) {
  if (!req.headers.origin) return req.headers['sec-fetch-site'] !== 'cross-site';
  try {
    const url = new URL(req.headers.origin);
    return url.host === req.headers.host &&
      (url.protocol === 'https:' || url.hostname === 'localhost' || url.hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

function limited(key, max, period) {
  const now = Date.now();
  if (buckets.size > 2000) {
    for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
  }
  const previous = buckets.get(key);
  const b = previous && previous.reset > now ? previous : { n: 0, reset: now + period };
  b.n++;
  buckets.set(key, b);
  return b.n > max;
}

function requesterId(req) {
  const f = req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'];
  return String(f || req.socket?.remoteAddress || 'unknown').split(',')[0].trim().slice(0, 80);
}

async function readJson(req) {
  const contentType = String(req.headers['content-type'] || '').split(';')[0].toLowerCase().trim();
  if (contentType !== 'application/json') throw new ApiError(415, 'JSON request required.');
  const size = Number(req.headers['content-length']);
  if (Number.isFinite(size) && size > MAX_BODY_BYTES) throw new ApiError(413, 'Request is too large.');
  let text;
  if (req.body !== undefined) {
    text = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  } else {
    let n = 0;
    const chunks = [];
    for await (const chunk of req) {
      const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      n += b.length;
      if (n > MAX_BODY_BYTES) throw new ApiError(413, 'Request is too large.');
      chunks.push(b);
    }
    text = Buffer.concat(chunks).toString('utf8');
  }
  if (Buffer.byteLength(text || '', 'utf8') > MAX_BODY_BYTES) throw new ApiError(413, 'Request is too large.');
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
    return data;
  } catch {
    throw new ApiError(400, 'Invalid JSON object.');
  }
}

export function validateMenuText(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 5000) {
    throw new ApiError(400, 'Menu must contain 1 to 5000 characters.');
  }
  return value.trim();
}

export function validateDish(value) {
  if (!value || typeof value !== 'object' ||
      typeof value.name !== 'string' || !value.name.trim() || value.name.length > 120 ||
      typeof value.description !== 'string' || !value.description.trim() || value.description.length > 500) {
    throw new ApiError(400, 'Dish name or description is invalid.');
  }
  return { name: value.name.trim(), description: value.description.trim() };
}

export function styleSuffix(style) {
  if (typeof style !== 'string' || !style.trim() || style.length > 220) {
    throw new ApiError(400, 'Image style is invalid.');
  }
  switch (style) {
    case 'Rustic/Dark':
      return 'dark moody food photography, rustic wooden table, dramatic lighting, cinematic, professional food photography, appetizing, high detail';
    case 'Bright/Modern':
      return 'bright and airy food photography, minimalist white marble background, clean, modern, natural light, professional food photography, appetizing, high detail';
    case 'Social Media':
      return 'top-down flat lay food photography, vibrant colors, popular on instagram, delicious, professional food photography, on a colorful plate';
    default:
      return style.trim() + ', professional food photography, appetizing, high detail';
  }
}

async function googleClient() {
  const { GoogleGenAI, Type } = await import('@google/genai');
  return { ai: new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }), Type };
}

async function parseMenu(body) {
  const menuText = validateMenuText(body.menuText);
  const { ai, Type } = await googleClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: 'Parse this restaurant menu into distinct dishes with name and description. Return only a JSON array of at most ' + MAX_DISHES + ' dishes. Menu: """' + menuText + '"""',
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: { name: { type: Type.STRING }, description: { type: Type.STRING } },
          required: ['name', 'description'],
        },
      },
    },
  });
  let data;
  try { data = JSON.parse(response.text || ''); }
  catch { throw new ApiError(502, 'The model returned invalid menu data.'); }
  if (!Array.isArray(data)) throw new ApiError(502, 'The model returned invalid menu data.');
  const dishes = [];
  for (const entry of data) {
    try { dishes.push(validateDish(entry)); }
    catch { /* discard invalid model results */ }
    if (dishes.length >= MAX_DISHES) break;
  }
  return { dishes };
}

async function generateImage(body) {
  const dish = validateDish(body.dish);
  const suffix = styleSuffix(body.style);
  const { ai } = await googleClient();
  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: 'A single plate of ' + dish.name + ', ' + dish.description + '. ' + suffix,
    config: { numberOfImages: 1, outputMimeType: 'image/jpeg', aspectRatio: '4:3' },
  });
  const imageBytes = response.generatedImages?.[0]?.image?.imageBytes;
  if (!imageBytes || typeof imageBytes !== 'string') {
    throw new ApiError(502, 'The image model did not return a usable image.');
  }
  return { imageUrl: 'data:image/jpeg;base64,' + imageBytes };
}

export async function handleApi(req, res, route) {
  try {
    if (!['/api/session', '/api/parse-menu', '/api/generate-image'].includes(route)) {
      return json(res, 404, { error: 'Not found.' });
    }
    if (!configured()) {
      return json(res, 503, { error: 'Server access not configured. Set APP_ACCESS_PASSWORD and SESSION_SIGNING_SECRET.' });
    }
    if (!sameOrigin(req)) return json(res, 403, { error: 'Cross-origin request denied.' });

    if (route === '/api/session') {
      if (req.method === 'GET') return json(res, 200, { authenticated: authenticated(req) });
      if (req.method === 'DELETE') {
        res.setHeader('Set-Cookie', COOKIE + '=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict' + (process.env.NODE_ENV === 'production' ? '; Secure' : ''));
        return json(res, 200, { authenticated: false });
      }
      if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
      if (limited('login:' + requesterId(req), 8, 15 * 60_000)) {
        return json(res, 429, { error: 'Too many login attempts. Try again later.' });
      }
      const body = await readJson(req);
      if (!passwordMatches(body.password)) return json(res, 401, { error: 'Incorrect access password.' });
      const token = createSession(process.env.SESSION_SIGNING_SECRET);
      res.setHeader('Set-Cookie', COOKIE + '=' + token + '; Path=/; Max-Age=' + (TTL_MS / 1000) + '; HttpOnly; SameSite=Strict' + (process.env.NODE_ENV === 'production' ? '; Secure' : ''));
      return json(res, 200, { authenticated: true });
    }

    if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
    if (!authenticated(req)) return json(res, 401, { error: 'Sign in to generate food photos.' });
    if (!process.env.GEMINI_API_KEY) return json(res, 503, { error: 'Server-side AI key is not configured.' });

    // Best-effort instance-local throttling; production needs a durable distributed limiter.
    const sessionKey = createHash('sha256').update(cookieValue(req)).digest('hex');
    const isImage = route === '/api/generate-image';
    if (limited((isImage ? 'image:' : 'menu:') + sessionKey, isImage ? 12 : 20, 60 * 60_000)) {
      return json(res, 429, { error: 'Hourly generation limit reached. Try again later.' });
    }
    const body = await readJson(req);
    return json(res, 200, isImage ? await generateImage(body) : await parseMenu(body));
  } catch (error) {
    if (error instanceof ApiError) return json(res, error.status, { error: error.message });
    console.error('AI request failed (upstream details suppressed).');
    return json(res, 502, { error: 'AI service temporarily unavailable.' });
  }
}
