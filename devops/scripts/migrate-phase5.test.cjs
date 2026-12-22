const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateTarget } = require('./migrate-phase5.cjs');
const valid = { SHOWTIME_DEPLOYMENT: 'phase5',
  DATABASE_URL: 'postgresql://showtime_phase5_app:fake-test-only@postgres:5432/showtime_phase5?schema=public' };

test('accepts only the isolated Phase 5 target', () => {
  assert.doesNotThrow(() => validateTarget(valid));
});
test('requires explicit Phase 5 opt-in', () => {
  assert.throws(() => validateTarget({ ...valid, SHOWTIME_DEPLOYMENT: 'phase2' }));
});
test('rejects other hosts, databases, privileged roles and ports', () => {
  for (const [from, to] of [['@postgres:', '@remote:'], ['/showtime_phase5', '/showtime_phase2'],
    ['showtime_phase5_app:', 'postgres:'], [':5432/', ':5433/']]) {
    assert.throws(() => validateTarget({ ...valid, DATABASE_URL: valid.DATABASE_URL.replace(from, to) }));
  }
});
test('rejects schema overrides and unsafe connection options', () => {
  for (const suffix of ['?schema=other', '?host=remote', '?options=override', '?schema=public&schema=other']) {
    assert.throws(() => validateTarget({ ...valid, DATABASE_URL: valid.DATABASE_URL.split('?')[0] + suffix }));
  }
});
test('invalid URL errors do not echo credentials', () => {
  assert.throws(() => validateTarget({ ...valid, DATABASE_URL: 'fake-private-value' }),
    error => !error.message.includes('fake-private-value'));
});
