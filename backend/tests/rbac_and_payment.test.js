import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import createApp from '../src/app.js';
import { authorizeRoles } from '../src/middleware/authMiddleware.js';
import { verifyRazorpaySignature } from '../src/config/razorpay.js';
import User from '../src/models/User.js';

const invokeApp = (app, { method = 'GET', url = '/', headers = {} }) => {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = headers;

    const res = new http.ServerResponse(req);
    const chunks = [];
    res.write = (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const rawBody = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        json = rawBody;
      }
      resolve({ status: res.statusCode, body: json });
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });
    req.push(null);
  });
};

test('verifyRazorpaySignature validates genuine HMAC-SHA256 signature and rejects tampered payloads', () => {
  const secret = 'rzp_test_secret_12345';
  const orderId = 'order_Test123';
  const paymentId = 'pay_Test456';

  const validSig = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  assert.equal(verifyRazorpaySignature(orderId, paymentId, validSig, secret), true);
  assert.equal(verifyRazorpaySignature(orderId, paymentId, 'tampered_sig', secret), false);
  assert.equal(verifyRazorpaySignature('order_Other', paymentId, validSig, secret), false);
  assert.equal(verifyRazorpaySignature(orderId, paymentId, validSig, 'wrong_secret'), false);
});

test('authorizeRoles blocks unauthorized roles with 403 and allows permitted roles', () => {
  const adminOnly = authorizeRoles('admin');

  let capturedErr = null;
  adminOnly({ user: { role: 'user' } }, {}, (err) => {
    capturedErr = err;
  });
  assert.ok(capturedErr);
  assert.equal(capturedErr.statusCode, 403);

  capturedErr = null;
  adminOnly({ user: { role: 'sales' } }, {}, (err) => {
    capturedErr = err;
  });
  assert.ok(capturedErr);
  assert.equal(capturedErr.statusCode, 403);

  let passed = false;
  adminOnly({ user: { role: 'admin' } }, {}, (err) => {
    if (!err) passed = true;
  });
  assert.equal(passed, true);
});

test('User model hashes password with bcrypt before saving', async () => {
  const user = new User({
    name: 'Test Shopper',
    email: 'test@example.com',
    password: 'PlainPassword123!',
    role: 'user',
  });

  await new Promise((resolve, reject) => {
    user.constructor.schema.s.hooks.execPre('save', user, [], (err) => {
      if (err) return reject(err);
      resolve();
    });
  });

  assert.notEqual(user.password, 'PlainPassword123!');
  assert.ok(user.password.startsWith('$2'));
  assert.equal(await user.comparePassword('PlainPassword123!'), true);
  assert.equal(await user.comparePassword('WrongPassword'), false);
});

test('Express API exposes /api/health and enforces 401 on protected routes without token', async () => {
  process.env.NODE_ENV = 'test';
  const app = createApp();

  const healthRes = await invokeApp(app, { method: 'GET', url: '/api/health' });
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.body.success, true);
  assert.equal(healthRes.body.status, 'ok');

  const protectedPaths = [
    { method: 'GET', url: '/api/users' },
    { method: 'GET', url: '/api/orders' },
    { method: 'GET', url: '/api/cart' },
    { method: 'GET', url: '/api/wishlist' },
    { method: 'POST', url: '/api/products' },
  ];

  for (const endpoint of protectedPaths) {
    const res = await invokeApp(app, endpoint);
    assert.equal(res.status, 401, `${endpoint.method} ${endpoint.url} should return 401`);
  }
});
