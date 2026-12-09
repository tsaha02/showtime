#!/usr/bin/env node
// Creates private settings only. Does not read secrets, start Docker or run SQL.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const dir = path.resolve(__dirname, '../local/phase2');
const names = ['postgres.env', 'api.env', 'demo.env', 'demo-login.txt'];

function main() {
  const existing = names.filter(name => fs.existsSync(path.join(dir, name)));
  if (existing.length === names.length) {
    console.log('Existing Phase 2 private settings kept unchanged.');
    return;
  }
  if (existing.length) throw new Error('Partial Phase 2 settings found. Nothing changed; report this message only.');
  const random = () => crypto.randomBytes(24).toString('hex');
  const adminPassword = random();
  const appPassword = random();
  const demoPassword = random();
  const demoAdminPassword = random();
  const files = {
    'postgres.env': 'POSTGRES_USER=postgres\nPOSTGRES_DB=showtime_phase2\nPOSTGRES_PASSWORD=' + adminPassword + '\nAPP_DB_PASSWORD=' + appPassword + '\n',
    'api.env': 'DATABASE_URL=postgresql://showtime_phase2_app:' + appPassword + '@postgres:5432/showtime_phase2?schema=public\nREDIS_URL=redis://redis:6379\nJWT_SECRET=' + random() + '\n',
    'demo.env': 'SHOWTIME_DEMO_ONLY=phase2\nDEMO_USER_PASSWORD=' + demoPassword + '\nDEMO_ADMIN_PASSWORD=' + demoAdminPassword + '\n',
    'demo-login.txt': 'LOCAL PHASE 2 ONLY. Keep private; never commit or paste.\n\nCustomer: learner@showtime.local\nPassword: ' + demoPassword + '\n\nAdmin: admin@showtime.local\nPassword: ' + demoAdminPassword + '\n\nAccounts exist only after the explicit demo seed job succeeds.\n',
  };
  const created = [];
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  try {
    for (const name of names) {
      const file = path.join(dir, name);
      const fd = fs.openSync(file, 'wx', 0o600);
      created.push(file);
      try { fs.writeFileSync(fd, files[name]); } finally { fs.closeSync(fd); }
    }
  } catch (error) {
    for (const file of created.reverse()) { try { fs.unlinkSync(file); } catch {} }
    throw error;
  }
  console.log('Phase 2 private settings prepared. No secret values printed.');
  console.log('No containers, roles, migrations or demo records were created.');
}

try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
