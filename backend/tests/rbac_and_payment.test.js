import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import createApp from '../src/app.js';
import { authorizeRoles } from '../src/middleware/authMiddleware.js';
import { verifyRazorpaySignature } from '../src/config/razorpay.js';
import { signToken } from '../src/utils/jwt.js';
import User from '../src/models/User.js';
import Product from '../src/models/Product.js';

const invokeApp = (app, { method = 'GET', url = '/', headers = {}, body = null }) => {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = { ...headers };

    let payload = null;
    if (body !== null) {
      payload = Buffer.from(JSON.stringify(body), 'utf8');
      req.headers['content-type'] = 'application/json';
      req.headers['content-length'] = String(payload.length);
    }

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
    if (payload) req.push(payload);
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

  const rootRes = await invokeApp(app, { method: 'GET', url: '/' });
  assert.equal(rootRes.status, 200);
  assert.equal(rootRes.body.success, true);

  const healthRes = await invokeApp(app, { method: 'GET', url: '/api/health' });
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.body.success, true);
  assert.equal(healthRes.body.status, 'ok');

  const protectedPaths = [
    { method: 'GET', url: '/api/users' },
    { method: 'GET', url: '/api/orders' },
    { method: 'GET', url: '/api/transactions' },
    { method: 'GET', url: '/api/cart' },
    { method: 'GET', url: '/api/wishlist' },
    { method: 'POST', url: '/api/products' },
  ];

  for (const endpoint of protectedPaths) {
    const res = await invokeApp(app, endpoint);
    assert.equal(res.status, 401, `${endpoint.method} ${endpoint.url} should return 401`);
  }

  const corsPreflight = await invokeApp(app, {
    method: 'OPTIONS',
    url: '/api/auth/login',
    headers: {
      origin: 'https://role-based-ecommerce.vercel.app',
      'access-control-request-method': 'POST',
    },
  });
  assert.equal(corsPreflight.status, 204);
});

test('Backend enforces 403 RBAC & ownership rules across routes (not just UI)', async (t) => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_jwt_secret_for_rbac';
  const app = createApp();

  const usersById = {
    user1: { _id: 'user1', role: 'user', name: 'Buyer', email: 'buyer@example.com' },
    sales1: { _id: 'sales1', role: 'sales', name: 'Seller One', email: 's1@example.com' },
    sales2: { _id: 'sales2', role: 'sales', name: 'Seller Two', email: 's2@example.com' },
    admin1: { _id: 'admin1', role: 'admin', name: 'Admin', email: 'admin@example.com' },
  };

  t.mock.method(User, 'findById', (id) => ({
    select: async () => usersById[id] || null,
  }));

  t.mock.method(Product, 'findById', async (id) => {
    if (id === 'prod_of_sales2') {
      return {
        _id: 'prod_of_sales2',
        name: 'Other Seller Item',
        seller: { toString: () => 'sales2' },
      };
    }
    return null;
  });

  const userToken = signToken({ id: 'user1', role: 'user' });
  const sales1Token = signToken({ id: 'sales1', role: 'sales' });

  // 1. Self-registration as admin is blocked with 403
  const adminRegRes = await invokeApp(app, {
    method: 'POST',
    url: '/api/auth/register',
    body: { name: 'Hacker', email: 'h@example.com', password: 'Password123!', role: 'admin' },
  });
  assert.equal(adminRegRes.status, 403);

  // 2. Customer ('user') cannot access admin or sales routes -> 403
  const userBlockedRoutes = [
    { method: 'GET', url: '/api/users' },
    { method: 'PATCH', url: '/api/users/user1/role', body: { role: 'admin' } },
    { method: 'DELETE', url: '/api/users/user1' },
    { method: 'GET', url: '/api/orders' },
    { method: 'GET', url: '/api/orders/stats' },
    { method: 'PATCH', url: '/api/orders/123/status', body: { status: 'shipped' } },
    { method: 'GET', url: '/api/orders/seller-orders' },
    { method: 'GET', url: '/api/products/my-products' },
    { method: 'POST', url: '/api/products', body: { name: 'X' } },
    { method: 'PUT', url: '/api/products/prod_of_sales2', body: { name: 'X' } },
    { method: 'DELETE', url: '/api/products/prod_of_sales2' },
  ];

  for (const endpoint of userBlockedRoutes) {
    const res = await invokeApp(app, {
      ...endpoint,
      headers: { authorization: `Bearer ${userToken}` },
    });
    assert.equal(res.status, 403, `User role must get 403 on ${endpoint.method} ${endpoint.url}`);
  }

  // 3. Sales Person cannot access admin-only routes -> 403
  const salesAdminRoutes = [
    { method: 'GET', url: '/api/users' },
    { method: 'PATCH', url: '/api/users/user1/role', body: { role: 'admin' } },
    { method: 'GET', url: '/api/orders' },
    { method: 'GET', url: '/api/orders/stats' },
    { method: 'PATCH', url: '/api/orders/123/status', body: { status: 'shipped' } },
  ];

  for (const endpoint of salesAdminRoutes) {
    const res = await invokeApp(app, {
      ...endpoint,
      headers: { authorization: `Bearer ${sales1Token}` },
    });
    assert.equal(res.status, 403, `Sales role must get 403 on ${endpoint.method} ${endpoint.url}`);
  }

  // 4. Sales Person ('sales1') cannot update or delete another seller's ('sales2') product -> 403
  const editOtherRes = await invokeApp(app, {
    method: 'PUT',
    url: '/api/products/prod_of_sales2',
    headers: { authorization: `Bearer ${sales1Token}` },
    body: { name: 'Hijacked' },
  });
  assert.equal(editOtherRes.status, 403);

  const deleteOtherRes = await invokeApp(app, {
    method: 'DELETE',
    url: '/api/products/prod_of_sales2',
    headers: { authorization: `Bearer ${sales1Token}` },
  });
  assert.equal(deleteOtherRes.status, 403);
});
