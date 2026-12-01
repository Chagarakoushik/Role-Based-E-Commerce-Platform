import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import createApp from '../src/app.js';
import { authorizeRoles } from '../src/middleware/authMiddleware.js';
import { verifyRazorpaySignature } from '../src/config/razorpay.js';
import User from '../src/models/User.js';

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

  // Trigger mongoose pre-save hook directly without DB connection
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
  const server = app.listen(0);

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.success, true);
    assert.equal(healthBody.status, 'ok');

    const protectedPaths = [
      { method: 'GET', path: '/api/users' },
      { method: 'GET', path: '/api/orders' },
      { method: 'GET', path: '/api/cart' },
      { method: 'GET', path: '/api/wishlist' },
      { method: 'POST', path: '/api/products' },
    ];

    for (const endpoint of protectedPaths) {
      const res = await fetch(`${baseUrl}${endpoint.path}`, { method: endpoint.method });
      assert.equal(res.status, 401, `${endpoint.method} ${endpoint.path} should return 401`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
