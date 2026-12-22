const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { Prisma } = require('@prisma/client');
const { seedDemo, validateSeedTarget, schedule, accounts } = require('./seed.cjs');
const env = { SHOWTIME_DEPLOYMENT: 'phase5', SHOWTIME_SEED: 'phase5-fresh',
  DATABASE_URL: 'postgresql://showtime_phase5_app:fake-test-only@postgres:5432/showtime_phase5?schema=public',
  DEMO_CUSTOMER_PASSWORD: 'c'.repeat(64), DEMO_ADMIN_PASSWORD: 'a'.repeat(64) };

test('accepts isolated Phase 5 with explicit opt-in and distinct passwords', () => {
  assert.doesNotThrow(() => validateSeedTarget(env));
});
test('rejects other DB, missing opt-in, weak/equal/overlong passwords', () => {
  for (const patch of [{ DATABASE_URL: env.DATABASE_URL.replace('showtime_phase5?', 'showtime_phase2?') },
    { SHOWTIME_SEED: '' }, { DEMO_CUSTOMER_PASSWORD: 'short' },
    { DEMO_CUSTOMER_PASSWORD: env.DEMO_ADMIN_PASSWORD }, { DEMO_ADMIN_PASSWORD: 'x'.repeat(73) }]) {
    assert.throws(() => validateSeedTarget({ ...env, ...patch }));
  }
});
test('all future schedule slots have headroom and do not overlap per kind', () => {
  const now = new Date('2026-12-20T18:00:00Z');
  const slots = schedule(now);
  assert.ok(slots.some(s => s.kind === 'MOVIE') && slots.some(s => s.kind === 'EVENT'));
  for (const slot of slots) assert.ok(slot.start.getTime() >= now.getTime() + 3600000);
  for (const kind of ['MOVIE', 'EVENT']) {
    const times = slots.filter(s => s.kind === kind).map(s => s.start.getTime());
    assert.equal(new Set(times).size, times.length);
    for (let i = 1; i < times.length; i++) assert.ok(times[i] - times[i - 1] >= 120 * 60000);
  }
});
test('repeated fixture preserves data without any creates, deletes or password changes', async () => {
  const calls = [];
  const tx = {
    $executeRawUnsafe: async () => calls.push('lock'),
    movie: { findUnique: async () => ({ id: 'fixture' }) },
    user: { findUnique: async ({ where }) => ({ role: where.email === accounts.admin ? 'ADMIN' : 'CUSTOMER' }) },
  };
  const result = await seedDemo({ $transaction: fn => fn(tx) }, env, {});
  assert.equal(result.state, 'existing');
  assert.deepEqual(calls, ['lock']);
});
test('marker without valid demo accounts blocks silent repair', async () => {
  const tx = { $executeRawUnsafe: async () => {}, movie: { findUnique: async () => ({}) },
    user: { findUnique: async () => null } };
  await assert.rejects(seedDemo({ $transaction: fn => fn(tx) }, env, {}), /manual review/);
});
test('nonempty app database without marker is refused before writes', async () => {
  const tx = { $executeRawUnsafe: async () => {}, movie: { findUnique: async () => null },
    user: { count: async () => 1 } };
  await assert.rejects(seedDemo({ $transaction: fn => fn(tx) }, env, {}), /already contains app data/);
});

test('complete fictional fixture respects schema fields, seat ownership, review eligibility and wallet ledger', async () => {
  const records = {};
  const tx = { $executeRawUnsafe: async () => {} };
  for (const model of Prisma.dmmf.datamodel.models) {
    const key = model.name[0].toLowerCase() + model.name.slice(1);
    records[key] = [];
    const fields = new Set(model.fields.map(field => field.name));
    const store = data => {
      for (const key of Object.keys(data)) assert.ok(fields.has(key), `${model.name}: unknown field ${key}`);
      const row = { id: randomUUID(), ...data };
      records[key].push(row);
      return row;
    };
    tx[key] = { count: async () => records[key].length,
      findUnique: async () => null, create: async ({ data }) => store(data),
      createMany: async ({ data }) => { data.forEach(store); return { count: data.length }; } };
  }
  const now = new Date('2026-12-20T02:00:00Z');
  const result = await seedDemo({ $transaction: fn => fn(tx) }, env,
    { customer: 'fake-hash', admin: 'fake-hash', reviewOne: 'fake-hash', reviewTwo: 'fake-hash' }, now);
  assert.equal(result.state, 'created');
  assert.equal(records.seat.length, 144);
  assert.equal(records.movie.length, 4);
  assert.equal(records.booking.length, 4);
  for (const user of records.user) assert.match(user.referralCode, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
  for (const screen of records.screen) {
    const shows = records.show.filter(show => show.screenId === screen.id).sort((a, b) => a.startTime - b.startTime);
    for (let i = 1; i < shows.length; i++) assert.ok(shows[i].startTime >= shows[i - 1].endTime);
  }
  for (const rating of records.rating) {
    assert.ok(records.booking.some(booking => booking.userId === rating.userId &&
      records.show.some(show => show.id === booking.showId && show.movieId === rating.movieId && show.endTime < now)));
  }
  const customer = records.user.find(user => user.email === accounts.customer);
  assert.equal(records.walletTransaction.filter(t => t.userId === customer.id).reduce((sum, t) => sum + t.amount, 0), customer.walletBalance);
  const keys = records.bookingSeat.map(s => `${s.showId}/${s.seatId}`);
  assert.equal(new Set(keys).size, keys.length);
});
