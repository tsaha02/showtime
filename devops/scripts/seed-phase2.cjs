#!/usr/bin/env node
// Add a tiny offline fixture once, to the dedicated Compose database only.
// No delete/reset, no external movie API, no production credentials.
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const { randomUUID } = require('node:crypto');

function guard() {
  const url = new URL(process.env.DATABASE_URL || '');
  if (process.env.SHOWTIME_DEMO_ONLY !== 'phase2' || url.hostname !== 'postgres' ||
      url.pathname !== '/showtime_phase2' || url.username !== 'showtime_phase2_app' ||
      (url.port && url.port !== '5432')) {
    throw new Error('Demo job refused: expected the dedicated Phase 2 database.');
  }
  for (const key of ['DEMO_USER_PASSWORD', 'DEMO_ADMIN_PASSWORD']) {
    if (!process.env[key] || process.env[key].length < 24) throw new Error('Private demo passwords are missing or too short.');
  }
}

async function main() {
  guard();
  const db = new PrismaClient({ log: [] });
  const movieId = '22222222-2222-4222-8222-000000000001';
  try {
    const [userHash, adminHash] = await Promise.all([
      bcrypt.hash(process.env.DEMO_USER_PASSWORD, 10),
      bcrypt.hash(process.env.DEMO_ADMIN_PASSWORD, 10),
    ]);
    await db.$transaction(async tx => {
      // Serialize simultaneous demo jobs. Re-running never resets bookings.
      await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(20261209)');
      if (await tx.movie.findUnique({ where: { id: movieId } })) {
        console.log('Phase 2 demo already exists; existing data kept unchanged.');
        return;
      }
      for (const model of ['user', 'movie', 'theatre', 'show', 'booking']) {
        if (await tx[model].count()) throw new Error('Demo job refused: database already contains app data.');
      }
      await tx.user.create({ data: {
        name: 'ShowTime Learner', email: 'learner@showtime.local', passwordHash: userHash,
        role: 'CUSTOMER', emailVerified: true, referralCode: 'PH2-' + randomUUID().slice(0, 8),
      } });
      await tx.user.create({ data: {
        name: 'Local Admin', email: 'admin@showtime.local', passwordHash: adminHash,
        role: 'ADMIN', emailVerified: true, referralCode: 'PH2-' + randomUUID().slice(0, 8),
      } });
      await tx.movie.create({ data: {
        id: movieId, title: 'ShowTime Demo Movie', description: 'Local learning fixture. No real screening or payment.',
        durationMins: 120, genre: 'Adventure', releaseDate: new Date('2026-01-01T00:00:00Z'),
      } });
      const theatre = await tx.theatre.create({ data: {
        name: 'ShowTime Demo Cinema', city: 'Kolkata', address: 'Local demo venue', lat: 22.5726, lon: 88.3639,
      } });
      const screen = await tx.screen.create({ data: { theatreId: theatre.id, name: 'Demo Screen' } });
      const layout = await tx.seatLayout.create({ data: { screenId: screen.id } });
      const seats = [];
      for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++) seats.push({
        layoutId: layout.id, row, col, label: String.fromCharCode(65 + row) + (col + 1), category: 'SILVER',
      });
      await tx.seat.createMany({ data: seats });
      // Several future days keep the fixture useful without changing existing shows.
      for (let day = 1; day <= 7; day++) {
        const startTime = new Date();
        startTime.setUTCDate(startTime.getUTCDate() + day);
        startTime.setUTCHours(12, 30, 0, 0); // 18:00 India time
        await tx.show.create({ data: {
          movieId, screenId: screen.id, startTime, endTime: new Date(startTime.getTime() + 120 * 60000),
          format: '2D', language: 'English',
          prices: { create: ['SILVER', 'GOLD', 'PREMIUM', 'RECLINER'].map(category => ({ category, price: 150 })) },
        } });
      }
      console.log('Phase 2 demo created: two accounts, one movie, 18 seats, seven future shows.');
    }, { timeout: 20000 });
  } finally { await db.$disconnect(); }
}

main().catch(error => {
  // Never log connection strings, SQL, hashes or passwords.
  console.error('Demo seed failed:', error.code || 'check dedicated database settings and migration status');
  process.exitCode = 1;
});
