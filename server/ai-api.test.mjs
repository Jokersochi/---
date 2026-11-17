import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ApiError,
  createSession,
  isValidSession,
  validateMenuText,
  validateDish,
  styleSuffix,
  handleApi,
} from './ai-api.mjs';

const secret = 'a'.repeat(64);

function request(method, body = undefined, cookie = '') {
  return {
    method,
    body,
    headers: {
      host: 'localhost:3000',
      origin: 'http://localhost:3000',
      'content-type': 'application/json',
      cookie,
    },
    socket: { remoteAddress: '127.0.0.1' },
  };
}

function response() {
  return {
    statusCode: 200,
    headers: {},
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(value) { this.body = JSON.parse(value); },
  };
}

async function call(route, req) {
  const res = response();
  await handleApi(req, res, route);
  return res;
}

test('signed sessions expire and cannot be modified', () => {
  const now = 1_700_000_000_000;
  const token = createSession(secret, now);
  assert.equal(isValidSession(token, secret, now + 5000), true);
  assert.equal(isValidSession(token, secret, now + 8 * 60 * 60 * 1000), false);
  assert.equal(isValidSession(token + 'x', secret, now + 5000), false);
  assert.equal(isValidSession(token, 'b'.repeat(64), now + 5000), false);
});

test('bounded menu, dish and custom style validation', () => {
  assert.equal(validateMenuText(' soup '), 'soup');
  assert.throws(() => validateMenuText('x'.repeat(5001)), ApiError);
  assert.throws(() => validateDish({ name: '', description: 'ok' }), ApiError);
  assert.throws(() => styleSuffix('x'.repeat(221)), ApiError);
  assert.match(styleSuffix('Bright/Modern'), /bright and airy/);
});

test('API fails closed when access secrets are unset', async () => {
  const oldPass = process.env.APP_ACCESS_PASSWORD;
  const oldSign = process.env.SESSION_SIGNING_SECRET;
  delete process.env.APP_ACCESS_PASSWORD;
  delete process.env.SESSION_SIGNING_SECRET;
  try {
    const res = await call('/api/session', request('GET'));
    assert.equal(res.statusCode, 503);
    assert.equal(res.headers['cache-control'], 'no-store');
  } finally {
    if (oldPass === undefined) delete process.env.APP_ACCESS_PASSWORD;
    else process.env.APP_ACCESS_PASSWORD = oldPass;
    if (oldSign === undefined) delete process.env.SESSION_SIGNING_SECRET;
    else process.env.SESSION_SIGNING_SECRET = oldSign;
  }
});

test('wrong password is denied; correct password creates HttpOnly cookie; AI API is gated', async () => {
  const oldPass = process.env.APP_ACCESS_PASSWORD;
  const oldSign = process.env.SESSION_SIGNING_SECRET;
  const oldAi = process.env.GEMINI_API_KEY;
  process.env.APP_ACCESS_PASSWORD = 'correct-horse-battery-staple';
  process.env.SESSION_SIGNING_SECRET = secret;
  delete process.env.GEMINI_API_KEY;
  try {
    const guest = await call('/api/parse-menu', request('POST', { menuText: 'pizza' }));
    assert.equal(guest.statusCode, 401);
    const denied = await call('/api/session', request('POST', { password: 'incorrect' }));
    assert.equal(denied.statusCode, 401);
    const loggedIn = await call('/api/session', request('POST', { password: process.env.APP_ACCESS_PASSWORD }));
    assert.equal(loggedIn.statusCode, 200);
    assert.equal(loggedIn.body.authenticated, true);
    const cookie = loggedIn.headers['set-cookie'];
    assert.match(cookie, /HttpOnly; SameSite=Strict/);
    const current = await call('/api/session', request('GET', undefined, cookie.split(';')[0]));
    assert.equal(current.body.authenticated, true);
    const noAi = await call('/api/parse-menu', request('POST', { menuText: 'pizza' }, cookie.split(';')[0]));
    assert.equal(noAi.statusCode, 503);
    const loggedOut = await call('/api/session', request('DELETE', undefined, cookie.split(';')[0]));
    assert.equal(loggedOut.body.authenticated, false);
    assert.match(loggedOut.headers['set-cookie'], /Max-Age=0/);
  } finally {
    if (oldPass === undefined) delete process.env.APP_ACCESS_PASSWORD;
    else process.env.APP_ACCESS_PASSWORD = oldPass;
    if (oldSign === undefined) delete process.env.SESSION_SIGNING_SECRET;
    else process.env.SESSION_SIGNING_SECRET = oldSign;
    if (oldAi === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = oldAi;
  }
});

test('cross-origin requests are rejected without any SDK call', async () => {
  const oldPass = process.env.APP_ACCESS_PASSWORD;
  const oldSign = process.env.SESSION_SIGNING_SECRET;
  process.env.APP_ACCESS_PASSWORD = 'correct-horse-battery-staple';
  process.env.SESSION_SIGNING_SECRET = secret;
  try {
    const req = request('POST', { password: 'correct-horse-battery-staple' });
    req.headers.origin = 'https://attacker.example';
    assert.equal((await call('/api/session', req)).statusCode, 403);
  } finally {
    if (oldPass === undefined) delete process.env.APP_ACCESS_PASSWORD;
    else process.env.APP_ACCESS_PASSWORD = oldPass;
    if (oldSign === undefined) delete process.env.SESSION_SIGNING_SECRET;
    else process.env.SESSION_SIGNING_SECRET = oldSign;
  }
});
