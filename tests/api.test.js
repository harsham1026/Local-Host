const { spawn } = require('child_process');
const path = require('path');

const PORT = 3002;
const BASE = `http://localhost:${PORT}`;

async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      const d = await r.json();
      if (d.status === 'OK' && d.dbState === 'CONNECTED') return d;
    } catch {}
    await new Promise((res) => setTimeout(res, 1000));
  }
  throw new Error('Test server did not become CONNECTED within 30s');
}

async function req(method, urlPath, token = null, body = null, extraHeaders = {}) {
  const headers = { 'Content-Type': 'application/json', ...extraHeaders };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, ok: res.ok, data };
}

const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name}${detail ? ' — ' + detail : ''}`);
}

async function runTests() {
  const health = await waitForServer();
  check('Health endpoint (/api/health)', health.dbState === 'CONNECTED', JSON.stringify(health));

  // 1. Unauthenticated 401 checks
  for (const p of ['/api/dashboard', '/api/personnel', '/api/roster', '/api/geo/alerts', '/api/payroll/my-salary', '/api/transfers/my']) {
    const r = await req('GET', p);
    check(`Unauth 401 ${p}`, r.status === 401, `got ${r.status}`);
  }

  // 2. Auth, wrong password, and smartphone-only PWA restrictions
  const badPwd = await req('POST', '/api/auth/login', null, { userId: 'PC-1', password: 'wrong' });
  check('Wrong password rejected (401)', badPwd.status === 401, `got ${badPwd.status}`);

  const pwaDesktopBlocked = await req('POST', '/api/auth/login', null, { userId: 'PC-1', password: 'police360', clientMode: 'pwa' }, { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0' });
  check('PWA desktop UA blocked (403)', pwaDesktopBlocked.status === 403, `got ${pwaDesktopBlocked.status}`);

  const pwaHrmsBlocked = await req('POST', '/api/auth/login', null, { userId: 'HRMS', password: 'police360', clientMode: 'pwa' }, { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13; Mobile) Chrome/120.0' });
  check('PWA HRMS blocked on phone (403)', pwaHrmsBlocked.status === 403, `got ${pwaHrmsBlocked.status}`);

  const pwaStationBlocked = await req('POST', '/api/auth/login', null, { userId: 'SMG-VNB-01', password: 'ksp@2026', clientMode: 'pwa' }, { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' });
  check('PWA Station ID blocked on phone (403)', pwaStationBlocked.status === 403, `got ${pwaStationBlocked.status}`);

  const pwaPcAllowed = await req('POST', '/api/auth/login', null, { userId: 'PC-1', password: 'police360', clientMode: 'pwa' }, { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13; Mobile) Chrome/120.0' });
  check('PWA PC-1 allowed on phone (200)', pwaPcAllowed.status === 200 && Boolean(pwaPcAllowed.data?.token), `got ${pwaPcAllowed.status}`);

  // 3. All 7 roles login
  const roles = [
    ['HRMS', 'police360'],
    ['CPI-1', 'police360'],
    ['SI-1', 'police360'],
    ['ASI-1', 'police360'],
    ['HC-1', 'police360'],
    ['PC-1', 'police360'],
    ['WPC-1', 'police360'],
  ];
  const tokens = {};
  for (const [id, pwd] of roles) {
    const r = await req('POST', '/api/auth/login', null, { userId: id, password: pwd, clientMode: 'web' });
    check(`Login ${id}`, r.status === 200 && Boolean(r.data?.token), `role=${r.data?.user?.role}`);
    if (r.ok) tokens[id] = r.data.token;
  }

  // 4. RBAC & Map access (PC blocked from admin roster gen & live-locations; HC allowed on live-locations)
  const pcRosterGen = await req('POST', '/api/roster/generate', tokens['PC-1'], { mode: 'DAILY', startDate: '2026-12-30' });
  check('RBAC: PC-1 blocked from /api/roster/generate (403)', pcRosterGen.status === 403, `got ${pcRosterGen.status}`);

  const pcLiveLoc = await req('GET', '/api/geo/live-locations', tokens['PC-1']);
  check('RBAC: PC-1 blocked from /api/geo/live-locations (403)', pcLiveLoc.status === 403, `got ${pcLiveLoc.status}`);

  const hcLiveLoc = await req('GET', '/api/geo/live-locations', tokens['HC-1']);
  check('RBAC: HC-1 allowed on /api/geo/live-locations (200)', hcLiveLoc.status === 200, `got ${hcLiveLoc.status}`);

  // 5. Core GET endpoints
  const getChecks = [
    ['GET /api/dashboard (HRMS)', 'HRMS', '/api/dashboard'],
    ['GET /api/personnel (HRMS)', 'HRMS', '/api/personnel'],
    ['GET /api/profile/me (PC-1)', 'PC-1', '/api/profile/me'],
    ['GET /api/duty-roles (HRMS)', 'HRMS', '/api/duty-roles'],
    ['GET /api/roster (HRMS)', 'HRMS', '/api/roster'],
    ['GET /api/roster/reports (HRMS)', 'HRMS', '/api/roster/reports'],
    ['GET /api/special-events (HRMS)', 'HRMS', '/api/special-events'],
    ['GET /api/attendance/register (HRMS)', 'HRMS', '/api/attendance/register'],
    ['GET /api/attendance/reports (HRMS)', 'HRMS', '/api/attendance/reports'],
    ['GET /api/leaves (HRMS)', 'HRMS', '/api/leaves'],
    ['GET /api/payroll/dashboard (HRMS)', 'HRMS', '/api/payroll/dashboard'],
    ['GET /api/payroll/my-salary (PC-1)', 'PC-1', '/api/payroll/my-salary'],
    ['GET /api/transfers/dashboard (HRMS)', 'HRMS', '/api/transfers/dashboard'],
    ['GET /api/transfers/my (PC-1)', 'PC-1', '/api/transfers/my'],
    ['GET /api/geo/overview (HRMS)', 'HRMS', '/api/geo/overview'],
    ['GET /api/geo/alerts (HRMS)', 'HRMS', '/api/geo/alerts'],
    ['GET /api/operations/my-portal (PC-1)', 'PC-1', '/api/operations/my-portal'],
    ['GET /api/operations/patrol-reports (HRMS)', 'HRMS', '/api/operations/patrol-reports'],
    ['GET /api/documents (HRMS)', 'HRMS', '/api/documents'],
    ['GET /api/audit (HRMS)', 'HRMS', '/api/audit'],
  ];
  for (const [label, actor, p] of getChecks) {
    const r = await req('GET', p, tokens[actor]);
    check(label, r.status === 200, `got ${r.status}`);
  }

  // 6. Profile persistence
  const profUpd = await req('PUT', '/api/profile/me', tokens['PC-1'], { interests: { hobbies: ['Running', 'Kabaddi'] } });
  const profGet = await req('GET', '/api/profile/me', tokens['PC-1']);
  const savedHobbies = profGet.data?.profile?.interests?.hobbies || [];
  check('Profile update & persistence (PC-1)', profUpd.status === 200 && savedHobbies.includes('Kabaddi'), `put=${profUpd.status}`);

  // 7. Roster generation
  const genDaily = await req('POST', '/api/roster/generate', tokens['HRMS'], { mode: 'DAILY', startDate: '2026-12-30' });
  check('Roster generate DAILY', genDaily.status === 201, `got ${genDaily.status}`);
  const genMonthly = await req('POST', '/api/roster/generate', tokens['HRMS'], { mode: 'MONTHLY', startDate: '2026-12-30' });
  check('Roster generate MONTHLY', genMonthly.status === 201, `got ${genMonthly.status}`);

  // 8. GPS warning -> escalation -> alerts
  const farCheckIn = await req('POST', '/api/operations/check-in', tokens['PC-1'], {
    shift: 'DAY',
    location: 'Far Test Point',
    lat: 14.2,
    lng: 75.9,
  });
  check('GPS outside-limit issues warning first (warningIssued=true)', farCheckIn.status === 201 && farCheckIn.data?.warningIssued === true, `got ${farCheckIn.status}`);

  const escAfterWarn = await req('POST', '/api/operations/escalate-warning', tokens['PC-1'], {});
  check('Escalate after warning creates DUTY_POST_ESCALATION', escAfterWarn.status === 201 && escAfterWarn.data?.escalated === true, `got ${escAfterWarn.status}`);

  // 9. SOS, Beat QR invalid check, Shift Handover, Geotagged Patrol Report
  const sosRes = await req('POST', '/api/operations/sos', tokens['PC-1'], { lat: 13.93, lng: 75.57, location: 'Main Circle', message: 'Need Backup' });
  check('One-tap SOS alert (POST /api/operations/sos)', sosRes.status === 201, `got ${sosRes.status}`);

  const badQr = await req('POST', '/api/operations/check-in', tokens['PC-1'], { shift: 'DAY', beatQrCode: 'INVALID-QR-999' });
  check('Invalid Beat QR rejected (400)', badQr.status === 400, `got ${badQr.status}`);

  const hoRes = await req('POST', '/api/operations/handover', tokens['PC-1'], { shift: 'DAY', location: 'Main Circle', note: 'All clear at shift end.' });
  check('Shift handover note saved (201)', hoRes.status === 201, `got ${hoRes.status}`);

  const prRes = await req('POST', '/api/operations/patrol-report', tokens['PC-1'], { title: 'Traffic Check', notes: 'Cleared junction', lat: 13.93, lng: 75.57 });
  check('Geotagged patrol report saved (201)', prRes.status === 201, `got ${prRes.status}`);

  const alertsAfter = await req('GET', '/api/geo/alerts', tokens['HRMS']);
  const hasSos = (alertsAfter.data?.alerts || []).some((a) => a.action === 'SOS_EMERGENCY_ALERT');
  check('Supervisor /api/geo/alerts receives SOS_EMERGENCY_ALERT', hasSos, `count=${alertsAfter.data?.alerts?.length || 0}`);

  // 10. Invalid ObjectId edge case
  const badId = await req('GET', '/api/personnel/not-an-id/service-register', tokens['HRMS']);
  check('Invalid ObjectId returns 400', badId.status === 400, `got ${badId.status}`);

  const failed = results.filter((r) => !r.pass);
  console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} passed, ${failed.length} failed.`);
  if (failed.length > 0) process.exitCode = 1;
}

(async () => {
  const serverProc = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(PORT), NODE_ENV: 'development', MONGODB_URI: '' },
    stdio: 'pipe',
  });
  try {
    await runTests();
  } catch (err) {
    console.error('TEST_SUITE_ERROR:', err);
    process.exitCode = 1;
  } finally {
    serverProc.kill();
  }
})();
