// Run only via the disposable Compose stack, never against developer data.
const { guard, verifyDatabase, createFixture, removeFixture } = require('./support.cjs');
guard(); // Before constructing clients, migrating, reading dotenv or starting API.

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const Redis = require('ioredis');
const bcrypt = require('bcrypt');
const path = require('node:path');
const cwd = path.resolve(__dirname, '../..');
const db = new PrismaClient({ log: [] });
const redis = new Redis(process.env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1, connectTimeout: 3000 });
const base = 'http://127.0.0.1:4000';
let server;
let startupError;

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd, stdio: 'inherit' });
    const timer = setTimeout(() => child.kill('SIGKILL'), 60000);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', code => {
      clearTimeout(timer);
      code === 0 ? resolve() : reject(new Error('CI subprocess failed; see output above.'));
    });
  });
}

async function request(route, { method = 'GET', body, cookie, session } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  if (session) headers['x-session-id'] = session;
  const response = await fetch(base + route, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  const data = response.status === 204 ? null : await response.json();
  return { status: response.status, data, headers: response.headers };
}

function accessCookie(result, name) {
  const header = result.headers.getSetCookie().find(item => item.startsWith(name + '='));
  assert.ok(header, 'Login must issue the expected access cookie.');
  assert.match(header, /HttpOnly/i, 'Access cookie must be HttpOnly.');
  return header.split(';')[0];
}

async function waitForApi() {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (startupError || server.exitCode !== null) throw new Error('Test API failed to start.');
    try { if ((await request('/health')).status === 200) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error('Test API readiness timed out.');
}

async function stopApi() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  await new Promise(resolve => {
    const timer = setTimeout(() => server.kill('SIGKILL'), 5000);
    server.once('exit', () => { clearTimeout(timer); resolve(); });
    server.kill('SIGTERM');
  });
}

async function httpChecks(fixture, users, password) {
  const login = async (user, admin = false, suppliedPassword = password) => request(
    admin ? '/api/admin/auth/login' : '/api/auth/login',
    { method: 'POST', body: { email: user.email, password: suppliedPassword } },
  );
  assert.equal((await request('/api/auth/me')).status, 401, 'Anonymous customer access rejected.');
  assert.equal((await request('/api/admin/auth/me')).status, 401, 'Anonymous admin access rejected.');
  assert.equal((await login(users[0], false, 'wrong-password')).status, 401, 'Wrong password rejected.');
  const cookies = [];
  for (const user of users.slice(0, 2)) {
    const result = await login(user);
    assert.equal(result.status, 200, 'Customer login succeeds.');
    assert.equal(result.data.user.id, user.id, 'Login identifies the correct customer.');
    assert.ok(!('passwordHash' in result.data.user), 'Passwords must not be returned.');
    const cookie = accessCookie(result, 'st_customer_token');
    assert.equal((await request('/api/auth/me', { cookie })).data.user.id, user.id);
    cookies.push(cookie);
  }
  assert.equal((await request('/api/auth/me', { cookie: 'st_customer_token=invalid' })).status, 401);
  assert.equal((await login(users[0], true)).status, 403, 'Customer cannot log into admin.');
  const customerAsAdmin = cookies[0].replace('st_customer_token=', 'st_admin_token=');
  assert.equal((await request('/api/admin/auth/me', { cookie: customerAsAdmin })).status, 403, 'Customer token cannot grant admin role.');
  const admin = await login(users[2], true);
  assert.equal(admin.status, 200, 'Real admin login succeeds.');
  const adminCookie = accessCookie(admin, 'st_admin_token');
  assert.equal((await request('/api/admin/auth/me', { cookie: adminCookie })).data.user.role, 'ADMIN');
  console.log('PASS: login, invalid credentials, cookie validation and admin role boundaries.');

  const showId = fixture.show.id;
  const seatId = fixture.seats[0].id;
  const sessions = [randomUUID(), randomUUID()];
  const hold = session => request('/api/seats/hold', { method: 'POST', session, body: { showId, seatId } });
  assert.equal((await hold(undefined)).status, 400, 'Hold requires a session.');
  const holds = await Promise.all(sessions.map(hold));
  assert.deepEqual(holds.map(item => item.status).sort(), [200, 409], 'Exactly one customer holds A1.');
  const winner = holds.findIndex(item => item.status === 200);
  const loser = 1 - winner;
  const confirm = index => request('/api/bookings/confirm', {
    method: 'POST', session: sessions[index], cookie: cookies[index], body: { showId, seatIds: [seatId] },
  });
  assert.equal((await confirm(loser)).status, 409, 'Other customer cannot confirm the winner\'s hold.');
  const payment = await request('/api/bookings/create-payment-intent', {
    method: 'POST', session: sessions[winner], cookie: cookies[winner], body: { showId, seatIds: [seatId] },
  });
  assert.equal(payment.status, 200);
  assert.equal(payment.data.stripeConfigured, false, 'CI uses the explicit mock payment path.');
  const booked = await confirm(winner);
  assert.equal(booked.status, 201, 'Owner completes booking.');
  assert.equal(booked.data.booking.status, 'CONFIRMED');
  assert.equal(booked.data.booking.totalAmount, 150, 'Server computes fixture seat price.');
  assert.equal(booked.data.booking.seats[0].seatId, seatId);
  const stored = await db.booking.findUnique({ where: { id: booked.data.booking.id } });
  assert.equal(stored.userId, users[winner].id, 'Database records the correct customer.');
  assert.equal(await db.bookingSeat.count({ where: { showId, seatId } }), 1, 'One durable booked-seat record.');
  assert.equal(await db.booking.count({ where: { showId } }), 1, 'Rejected attempt left no booking.');
  assert.equal((await hold(sessions[loser])).status, 409, 'Booked seat cannot be held again.');
  assert.equal(await redis.get(`seat:${showId}:${seatId}`), null, 'Successful booking released its hold.');
  const mine = await request('/api/bookings/mine', { cookie: cookies[winner] });
  assert.equal(mine.status, 200);
  assert.ok(mine.data.bookings.some(item => item.id === stored.id), 'Owner sees their booking.');
  const others = await request('/api/bookings/mine', { cookie: cookies[loser] });
  assert.equal(others.status, 200);
  assert.ok(!others.data.bookings.some(item => item.id === stored.id), 'Other customer cannot list it.');
  assert.equal((await request(`/api/bookings/${stored.id}/cancel`, {
    method: 'POST', cookie: cookies[loser], body: {},
  })).status, 403, 'Another customer cannot cancel this booking.');
  assert.equal((await db.booking.findUnique({ where: { id: stored.id } })).status, 'CONFIRMED');
  console.log('PASS: competing customers, authenticated booking, durable records and ownership.');

  const guestSeat = fixture.seats[1].id;
  const guestSession = randomUUID();
  const guestDetails = { guestName: 'CI Guest', guestEmail: `guest-${fixture.id}@example.com` };
  const guestBody = { showId, seatIds: [guestSeat], guestDetails };
  assert.equal((await request('/api/seats/hold', {
    method: 'POST', session: guestSession, body: { showId, seatId: guestSeat },
  })).status, 200);
  const failed = await request('/api/bookings/confirm', {
    method: 'POST', session: guestSession, body: { ...guestBody, simulatePaymentFailure: true },
  });
  assert.equal(failed.status, 402, 'Simulated failed payment rejected.');
  assert.equal(await db.booking.count({ where: { showId } }), 1, 'Failed payment wrote no booking.');
  assert.equal(await db.bookingSeat.count({ where: { showId, seatId: guestSeat } }), 0);
  assert.equal(await redis.get(`seat:${showId}:${guestSeat}`), guestSession, 'Failure retains the owner\'s hold for retry.');
  await request('/api/seats/release', {
    method: 'POST', session: randomUUID(), body: { showId, seatId: guestSeat },
  });
  assert.equal(await redis.get(`seat:${showId}:${guestSeat}`), guestSession, 'Other session cannot release a hold.');
  const guest = await request('/api/bookings/confirm', { method: 'POST', session: guestSession, body: guestBody });
  assert.equal(guest.status, 201, 'Guest can retry and book after mock failure.');
  assert.equal(await db.bookingSeat.count({ where: { showId, seatId: guestSeat } }), 1);
  const find = email => request('/api/bookings/find', {
    method: 'POST', body: { reference: guest.data.booking.reference, email },
  });
  assert.equal((await find(guestDetails.guestEmail)).status, 200, 'Guest lookup works with correct email.');
  assert.equal((await find('wrong@example.com')).status, 404, 'Wrong-email lookup rejected.');
  console.log('PASS: failed-payment rollback, hold ownership, guest booking and lookup.');
}

(async () => {
  let fixture;
  const users = [];
  const watchdog = setTimeout(() => {
    server?.kill('SIGKILL');
    console.error('CI behaviour suite exceeded its time limit.');
    process.exit(1);
  }, 150000);
  try {
    const legacy = require('./legacy-bcrypt.json');
    assert.equal(await bcrypt.compare(legacy.password, legacy.hash), true,
      'New bcrypt must verify an existing bcrypt 5 hash without a password reset.');
    assert.equal(await bcrypt.compare('wrong-legacy-password', legacy.hash), false);
    console.log('PASS: bcrypt verifies the legacy v5 synthetic hash and rejects a wrong password.');
    await verifyDatabase(db); // Identity check precedes even migrate deploy.
    await run(['/app/node_modules/prisma/build/index.js', 'migrate', 'deploy']);
    await redis.connect();
    fixture = await createFixture(db);
    const password = randomUUID() + randomUUID();
    const passwordHash = await bcrypt.hash(password, 10);
    for (const role of ['CUSTOMER', 'CUSTOMER', 'ADMIN']) {
      const id = randomUUID();
      users.push(await db.user.create({ data: {
        id, name: 'CI ' + role, email: id + '@example.com', passwordHash, role,
        emailVerified: true, referralCode: id,
      } }));
    }
    server = spawn(process.execPath, ['dist/index.js'], { cwd, stdio: 'ignore' });
    server.once('error', error => { startupError = error; });
    await waitForApi();
    await httpChecks(fixture, users, password);
    await stopApi();
    await run(['/app/node_modules/tsx/dist/cli.mjs', 'scripts/race-test.ts', 'redis']);
    await run(['/app/node_modules/tsx/dist/cli.mjs', 'scripts/race-test.ts', 'db']);
    console.log('PASS: all isolated Phase 3 auth/booking/concurrency checks.');
  } finally {
    await stopApi();
    try {
      if (fixture) {
        await redis.del(...fixture.seats.map(seat => `seat:${fixture.show.id}:${seat.id}`));
        await removeFixture(db, fixture);
      }
      if (users.length) await db.user.deleteMany({ where: { id: { in: users.map(user => user.id) } } });
    } finally {
      redis.disconnect();
      await db.$disconnect();
      clearTimeout(watchdog);
    }
  }
})().catch(error => {
  console.error('FAIL:', error.message);
  process.exitCode = 1;
});
