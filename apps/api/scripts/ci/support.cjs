const assert = require('node:assert/strict');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');

function guard(env = process.env) {
  assert.ok(fs.existsSync('/.dockerenv'), 'Run tests through npm run test:ci, inside the disposable container.');
  assert.equal(env.SHOWTIME_TEST_ONLY, 'phase3', 'Disposable CI marker required.');
  assert.equal(env.NODE_ENV, 'test', 'Test mode required.');
  assert.equal(env.DOTENV_CONFIG_PATH, '/dev/null', 'Private dotenv loading must be disabled.');
  assert.ok(['0', '1'].includes(env.SHOWTIME_CI_BREAK_CONSTRAINT || '0'), 'Invalid CI demonstration mode.');
  let db, redis;
  try { db = new URL(env.DATABASE_URL); redis = new URL(env.REDIS_URL); }
  catch { throw new Error('Dedicated CI database and Redis URLs required.'); }
  assert.ok(db.protocol === 'postgresql:' && db.hostname === 'postgres-ci' && db.port === '5432' &&
    db.pathname === '/showtime_ci' && db.username === 'showtime_ci_app', 'Refusing non-CI database target.');
  assert.ok(redis.protocol === 'redis:' && redis.hostname === 'redis-ci' && redis.port === '6379' &&
    redis.pathname === '/15', 'Refusing non-CI Redis target.');
  for (const key of ['STRIPE_SECRET_KEY', 'RESEND_API_KEY', 'OMDB_API_KEY', 'GROQ_API_KEY', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY']) {
    assert.ok(!env[key], 'External integrations must be disabled for CI.');
  }
}

async function verifyDatabase(db) {
  const [target] = await db.$queryRawUnsafe(`SELECT current_database() AS name, current_user AS role,
    shobj_description(oid, 'pg_database') AS marker FROM pg_database WHERE datname = current_database()`);
  assert.equal(target.name, 'showtime_ci', 'Unexpected database identity.');
  assert.equal(target.role, 'showtime_ci_app', 'Unexpected database role.');
  assert.equal(target.marker, 'showtime-disposable-ci', 'Disposable database marker missing; refusing migrations/tests.');
}

async function createFixture(db) {
  const id = randomUUID();
  return db.$transaction(async tx => {
    const movie = await tx.movie.create({ data: {
      title: 'CI ' + id, description: 'Disposable CI fixture',
      durationMins: 120, genre: 'Test', releaseDate: new Date('2026-01-01T00:00:00Z'),
    } });
    const theatre = await tx.theatre.create({ data: { name: 'CI ' + id, city: 'Kolkata', address: 'Disposable test venue' } });
    const screen = await tx.screen.create({ data: { theatreId: theatre.id, name: 'Test screen' } });
    const layout = await tx.seatLayout.create({ data: { screenId: screen.id } });
    const seats = [];
    for (let col = 0; col < 3; col++) seats.push(await tx.seat.create({ data: {
      layoutId: layout.id, row: 0, col, label: 'A' + (col + 1), category: 'SILVER',
    } }));
    const startTime = new Date(Date.now() + 86400000);
    const show = await tx.show.create({ data: {
      movieId: movie.id, screenId: screen.id, startTime, endTime: new Date(+startTime + 7200000),
      prices: { create: { category: 'SILVER', price: 150 } },
    } });
    return { id, movie, theatre, show, seats };
  });
}

async function removeFixture(db, fixture) {
  // Cascade only this run's graph. No findFirst, truncate or broad RACE cleanup.
  await db.movie.delete({ where: { id: fixture.movie.id } });
  await db.theatre.delete({ where: { id: fixture.theatre.id } });
}

module.exports = { guard, verifyDatabase, createFixture, removeFixture };
