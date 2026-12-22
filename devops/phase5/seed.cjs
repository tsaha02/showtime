#!/usr/bin/env node
// Synthetic offline fixture. No deletes, external provider calls or real payments.
const { randomUUID, randomBytes } = require('node:crypto');
const { validateTarget } = require('../scripts/migrate-phase5.cjs');
const marker = '55555555-5555-4555-8555-000000000001';
const accounts = { customer: 'demo@showtime.example', admin: 'admin@showtime.example' };
const categories = ['SILVER', 'GOLD', 'PREMIUM', 'RECLINER'];
const prices = { SILVER: 150, GOLD: 250, PREMIUM: 400, RECLINER: 600 };
const models = ['user', 'pushSubscription', 'refreshToken', 'walletTransaction', 'movie', 'event',
  'theatre', 'screen', 'seatLayout', 'seat', 'show', 'showSeatPrice', 'booking', 'bookingSeat',
  'rating', 'ratingVote', 'coupon', 'waitlist', 'foodItem', 'bookingFoodItem', 'giftCard'];
class SeedGuardError extends Error {}

function validateSeedTarget(env) {
  try { validateTarget(env); } catch { throw new SeedGuardError('Expected the isolated Phase 5 database and app role.'); }
  if (env.SHOWTIME_SEED !== 'phase5-fresh') throw new SeedGuardError('Explicit Phase 5 fresh-demo opt-in required.');
  for (const key of ['DEMO_CUSTOMER_PASSWORD', 'DEMO_ADMIN_PASSWORD']) {
    const length = Buffer.byteLength(env[key] || '', 'utf8');
    if (length < 24 || length > 72) throw new SeedGuardError('Private demo passwords must be 24-72 bytes.');
  }
  if (env.DEMO_CUSTOMER_PASSWORD === env.DEMO_ADMIN_PASSWORD) throw new SeedGuardError('Use separate demo account passwords.');
}

function schedule(now) {
  const result = [];
  for (let day = 0; day <= 7; day++) {
    for (const [kind, hours] of [['MOVIE', [4, 8, 12]], ['EVENT', [6, 12]]]) {
      hours.forEach((hour, index) => {
        const start = new Date(now);
        start.setUTCDate(start.getUTCDate() + day);
        start.setUTCHours(hour, 0, 0, 0);
        if (start.getTime() >= now.getTime() + 3600000) result.push({ kind, index, start });
      });
    }
  }
  return result;
}

function poster(title, color) {
  const safe = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900"><rect width="600" height="900" fill="#0f172a"/><circle cx="450" cy="280" r="240" fill="${color}" opacity=".65"/><circle cx="100" cy="480" r="180" fill="${color}" opacity=".25"/><text x="44" y="100" fill="#fff" font-family="sans-serif" font-size="26">SHOWTIME · DEMO</text><text x="44" y="720" fill="#fff" font-family="sans-serif" font-size="38">${safe}</text><text x="44" y="780" fill="#cbd5e1" font-family="sans-serif" font-size="22">Fictional interview fixture</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

async function seedDemo(db, env, hashes, now = new Date()) {
  validateSeedTarget(env);
  return db.$transaction(async tx => {
    await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(20261220)');
    if (await tx.movie.findUnique({ where: { id: marker } })) {
      for (const [email, role] of [[accounts.admin, 'ADMIN'], [accounts.customer, 'CUSTOMER']]) {
        const user = await tx.user.findUnique({ where: { email } });
        if (!user || user.role !== role) throw new SeedGuardError('Fixture marker exists but demo accounts need manual review; existing data preserved.');
      }
      return { state: 'existing', note: 'Existing bookings, passwords and schedules preserved.' };
    }
    for (const model of models) {
      if (await tx[model].count()) throw new SeedGuardError('Database already contains app data. Seed refused; nothing reset.');
    }
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    const users = [];
    for (const [name, email, role, passwordHash, walletBalance] of [
      ['Demo Customer', accounts.customer, 'CUSTOMER', hashes.customer, 500],
      ['Demo Admin', accounts.admin, 'ADMIN', hashes.admin, 0],
      ['Demo Reviewer One', 'reviewer.one@showtime.example', 'CUSTOMER', hashes.reviewOne, 0],
      ['Demo Reviewer Two', 'reviewer.two@showtime.example', 'CUSTOMER', hashes.reviewTwo, 0],
    ]) {
      users.push(await tx.user.create({ data: { name, email, role, passwordHash, walletBalance,
        emailVerified: true,
        referralCode: Array.from(randomBytes(8), byte => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[byte % 32]).join(''),
        createdAt: weekAgo } }));
    }
    const customer = users[0];
    await tx.walletTransaction.create({ data: { userId: customer.id, amount: 500, reason: 'ADMIN_ADJUSTMENT' } });
    const movies = [];
    for (const [i, [title, genre, color]] of [
      ['Orbit', 'Sci-Fi', '#7c3aed'], ['City Lights', 'Comedy', '#db2777'],
      ['Night Shift', 'Thriller', '#0891b2'], ['Tomorrow', 'Fantasy', '#d97706'],
    ].entries()) {
      movies.push(await tx.movie.create({ data: { ...(i === 0 ? { id: marker } : {}), title,
        genre, durationMins: 120, description: 'Phase 5 fictional demo movie. No real screening or payment.',
        posterUrl: poster(title, color), releaseDate: new Date(now.getTime() + (i === 3 ? 60 : -30) * 86400000) } }));
    }
    const events = [];
    for (const [title, category, color] of [['Demo Comedy Night', 'COMEDY', '#be123c'], ['Demo Live Music', 'CONCERT', '#4f46e5']]) {
      events.push(await tx.event.create({ data: { title, category, durationMins: 90,
        description: 'Fictional Phase 5 event fixture; no real admission.', posterUrl: poster(title, color) } }));
    }
    const venues = [];
    for (const [city, lat, lon] of [['Mumbai', 19.076, 72.8777], ['Kolkata', 22.5726, 88.3639], ['Bengaluru', 12.9716, 77.5946]]) {
      const theatre = await tx.theatre.create({ data: { name: 'ShowTime Demo ' + city, city,
        address: 'Fictional demo venue, ' + city, lat, lon } });
      const screens = [];
      for (const name of ['Cinema Screen', 'Event Stage']) {
        const screen = await tx.screen.create({ data: { theatreId: theatre.id, name } });
        const layout = await tx.seatLayout.create({ data: { screenId: screen.id } });
        const seats = categories.flatMap((category, row) => Array.from({ length: 6 }, (_, col) => ({
          id: randomUUID(), layoutId: layout.id, row, col, label: String.fromCharCode(65 + row) + (col + 1),
          category, wheelchairAccessible: row === 0 && col < 2,
        })));
        await tx.seat.createMany({ data: seats });
        screens.push({ ...screen, seats });
      }
      venues.push({ theatre, screens });
    }
    async function createShow(screen, kind, item, startTime) {
      return tx.show.create({ data: { screenId: screen.id, kind,
        ...(kind === 'MOVIE' ? { movieId: item.id } : { eventId: item.id }),
        startTime, endTime: new Date(startTime.getTime() + item.durationMins * 60000),
        format: kind === 'MOVIE' ? '2D' : 'Live', language: 'English',
        prices: { create: categories.map(category => ({ category, price: prices[category] })) } } });
    }
    let firstMovieShow;
    let futureShows = 0;
    for (const venue of venues) for (const slot of schedule(now)) {
      const screen = venue.screens[slot.kind === 'MOVIE' ? 0 : 1];
      const item = (slot.kind === 'MOVIE' ? movies : events)[slot.index];
      const show = await createShow(screen, slot.kind, item, slot.start);
      if (!firstMovieShow && slot.kind === 'MOVIE') firstMovieShow = { show, screen };
      futureShows++;
    }
    async function createBooking(show, seat, data) {
      const snapshot = [{ seatId: seat.id, label: seat.label, category: seat.category, price: prices[seat.category] }];
      const booking = await tx.booking.create({ data: { ...data, showId: show.id, status: 'CONFIRMED',
        totalAmount: prices[seat.category], seatsSnapshot: snapshot } });
      await tx.bookingSeat.create({ data: { bookingId: booking.id, showId: show.id,
        seatId: seat.id, category: seat.category, price: prices[seat.category] } });
    }
    const pastStart = new Date(now.getTime() - 3 * 86400000);
    const past = await createShow(venues[0].screens[0], 'MOVIE', movies[0], pastStart);
    for (const [i, user] of [customer, users[2], users[3]].entries()) {
      await createBooking(past, venues[0].screens[0].seats[i], { userId: user.id,
        reference: 'SHOW-PH5-PAST' + (i + 1), createdAt: new Date(pastStart.getTime() - 3600000) });
      await tx.rating.create({ data: { movieId: movies[0].id, userId: user.id, stars: 5 - i,
        comment: ['A fun fictional demo story with a strong ending.', 'Good visuals; the middle could be shorter.',
          'Interesting idea, but the plot was hard to follow.'][i], createdAt: new Date(past.endTime.getTime() + 3600000) } });
    }
    await createBooking(firstMovieShow.show, firstMovieShow.screen.seats[4], {
      guestName: 'Demo Guest', guestEmail: 'guest@showtime.example', reference: 'SHOW-PH5-GUEST',
    });
    await tx.coupon.createMany({ data: [
      { code: 'WELCOME10', type: 'PERCENT', value: 10, active: true },
      { code: 'FLAT50', type: 'FLAT', value: 50, active: true, maxUses: 100 },
    ] });
    await tx.foodItem.createMany({ data: [
      { name: 'Demo Popcorn', price: 150, category: 'SNACK' },
      { name: 'Demo Lemonade', price: 80, category: 'DRINK' },
      { name: 'Demo Snack Combo', price: 200, category: 'COMBO' },
    ] });
    return { state: 'created', movies: 4, events: 2, cities: 3, screens: 6, seats: 144,
      futureShows, pastShows: 1, fixtureBookings: 4, reviews: 3, coupons: 2, foodItems: 3,
      note: 'Synthetic fixtures only; not evidence of booking/payment/email/provider feature acceptance.' };
  }, { maxWait: 30000, timeout: 180000 });
}

async function main() {
  validateSeedTarget(process.env);
  const bcrypt = require('bcrypt');
  const { PrismaClient } = require('@prisma/client');
  const hashes = {};
  for (const [key, password] of [['customer', process.env.DEMO_CUSTOMER_PASSWORD],
    ['admin', process.env.DEMO_ADMIN_PASSWORD], ['reviewOne', randomBytes(32).toString('hex')],
    ['reviewTwo', randomBytes(32).toString('hex')]]) hashes[key] = await bcrypt.hash(password, 10);
  const db = new PrismaClient({ log: [] });
  try {
    const result = await seedDemo(db, process.env, hashes);
    console.log('Fixture summary:', JSON.stringify(result));
    console.log('PASS: Phase 5 demo fixture ready; existing data preserved on repeat runs.');
  } finally { await db.$disconnect(); }
}
module.exports = { validateSeedTarget, seedDemo, schedule, marker, accounts, SeedGuardError };
if (require.main === module) main().catch(error => {
  console.error('FAIL:', error instanceof SeedGuardError ? error.message :
    'Phase 5 demo seed failed. Preserve data; check settings/migration status.');
  process.exitCode = 1;
});
