/**
 * Assertion-based CI races. Run only through the disposable test stack:
 * npm run test:ci (repo root). Direct live/demo database use is refused.
 * Redis tests the actual hold service; DB deliberately bypasses holds to
 * prove the PostgreSQL constraint independently. Cleanup is scoped by UUID.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient, Prisma } from "@prisma/client";

const { guard, verifyDatabase, createFixture, removeFixture } = require("./ci/support.cjs");
guard(); // No dotenv loading or client construction before target checks.

async function runDbRaceScenario() {
  const prisma = new PrismaClient({ log: [] });
  let fixture;
  try {
    await verifyDatabase(prisma);
    if (process.env.SHOWTIME_CI_BREAK_CONSTRAINT === "1") {
      // Negative proof only after container/URL/database-marker guards passed.
      // Never modify schema.prisma or real migration history for this demo.
      await prisma.$executeRawUnsafe('DROP INDEX "BookingSeat_showId_seatId_key"');
      console.log("DEMO: removed the unique seat index only in the disposable CI database; this race must fail.");
    }
    fixture = await createFixture(prisma);
    const showId = fixture.show.id;
    const seatId = fixture.seats[0].id;
    const attempt = async (label: string) => {
      try {
        await prisma.$transaction(async tx => {
          const booking = await tx.booking.create({ data: {
            reference: `CI-RACE-${randomUUID()}`,
            status: "CONFIRMED", showId, totalAmount: 150,
            guestName: `CI racer ${label}`, guestEmail: `racer-${label}@example.com`,
            seatsSnapshot: [{ seatId, label: "A1", category: "SILVER", price: 150 }],
          } });
          // Let both transactions reach the same seat concurrently.
          await new Promise(resolve => setTimeout(resolve, 100));
          await tx.bookingSeat.createMany({ data: [{
            bookingId: booking.id, showId, seatId, category: "SILVER", price: 150,
          }] });
        });
        return "committed";
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          return "rejected";
        }
        throw error;
      }
    };
    const results = await Promise.all([attempt("A"), attempt("B")]);
    assert.deepEqual(results.sort(), ["committed", "rejected"], "One DB race winner and one unique-constraint rejection required.");
    assert.equal(await prisma.bookingSeat.count({ where: { showId, seatId } }), 1, "Seat must have exactly one booking row.");
    assert.equal(await prisma.booking.count({ where: { showId } }), 1, "Losing transaction must roll back its booking.");
    console.log("PASS: PostgreSQL race has one winner, one rejection and one persisted booking.");
  } finally {
    try { if (fixture) await removeFixture(prisma, fixture); }
    finally { await prisma.$disconnect(); }
  }
}

async function runRedisRaceScenario() {
  // Exercise the compiled production hold service, not a copy of SET NX.
  const { acquireHold, releaseHold, holdKey } = require("../dist/services/seatHoldService");
  const { redis, pubClient, subClient } = require("../dist/lib/redis");
  const showId = randomUUID();
  const seatId = randomUUID();
  const sessions = [randomUUID(), randomUUID()];
  const key = holdKey(showId, seatId);
  try {
    const results = await Promise.all(sessions.map(session => acquireHold(showId, seatId, session)));
    assert.equal(results.filter(result => result.ok).length, 1, "Exactly one session may acquire the hold.");
    const winner = results.findIndex(result => result.ok);
    const loser = 1 - winner;
    assert.equal(await redis.get(key), sessions[winner], "Stored hold must belong to the winner.");
    const ttl = await redis.ttl(key);
    assert.ok(ttl > 0 && ttl <= 300, "Hold must expire within the configured window.");
    assert.equal(await releaseHold(showId, seatId, sessions[loser]), false, "Loser cannot release the hold.");
    assert.equal(await redis.get(key), sessions[winner]);
    assert.equal(await releaseHold(showId, seatId, sessions[winner]), true);
    assert.equal(await redis.get(key), null);
    console.log("PASS: Redis race permits one holder and enforces release ownership/expiry.");
  } finally {
    try { await redis.del(key); }
    finally { await Promise.allSettled([redis.quit(), pubClient.quit(), subClient.quit()]); }
  }
}

(async () => {
  if (process.argv[2] === "redis") await runRedisRaceScenario();
  else if (process.argv[2] === "db") await runDbRaceScenario();
  else throw new Error("Expected redis or db scenario inside the disposable CI stack.");
})().catch(error => {
  console.error("FAIL:", error.message);
  process.exitCode = 1;
});
