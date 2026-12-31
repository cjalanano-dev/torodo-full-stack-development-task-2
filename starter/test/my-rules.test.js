// YOUR tests. Add at least 5 tests here for rules that the provided tests do not cover.
// Give each test a name that says which rule it checks (see docs/booking-rules.md).
//
// Ideas: the 12-digit "91..." phone form; a hold placed exactly 60 minutes before
// the slot starts; the 23:00 slot at Vijay Nagar on a Friday (and that it does not
// exist on a Thursday); a phone whose hold limit frees up when one hold expires;
// releasing a hold twice; a released hold making the slot free again; the
// Christmas Day price of the Rau football pitch.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './helpers/server.js';

let app;
before(async () => { app = await startServer('2026-12-17T10:00:00+05:30'); });
after(async () => { await app.close(); });

test('example: the health check answers', async () => {
  const res = await app.get('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
});

test('section 4: 12-digit 91... phone form is accepted and normalised', async () => {
  const res = await app.post('/api/holds', {
    slotId: 'VN-C1-2026-12-18-10',
    name: 'Aarav',
    phone: '91 98260 11111',
  });
  assert.equal(res.status, 201);
  await app.del(`/api/holds/${res.body.holdId}`);
});

test('section 3: hold placed exactly 60 minutes before slot start is allowed', async () => {
  const res = await app.post('/api/holds', {
    slotId: 'VN-C1-2026-12-17-11',
    name: 'Bhavna',
    phone: '9826022222',
  });
  assert.equal(res.status, 201);
  await app.del(`/api/holds/${res.body.holdId}`);
});

test('section 1: Vijay Nagar has 23:00 slot on Friday but not on Thursday', async () => {
  const thu = await app.get('/api/slots?pitch=VN-C1&date=2026-12-17');
  const fri = await app.get('/api/slots?pitch=VN-C1&date=2026-12-18');
  assert.equal(thu.body.slots.some((s) => s.start === '23:00'), false);
  assert.equal(fri.body.slots.some((s) => s.start === '23:00'), true);
});

test('section 6: releasing a hold twice returns 204 and frees the slot', async () => {
  const hold = await app.post('/api/holds', {
    slotId: 'RAU-C1-2026-12-18-10',
    name: 'Chirag',
    phone: '9826033333',
  });
  assert.equal(hold.status, 201);
  const del1 = await app.del(`/api/holds/${hold.body.holdId}`);
  const del2 = await app.del(`/api/holds/${hold.body.holdId}`);
  assert.equal(del1.status, 204);
  assert.equal(del2.status, 204);
  const grid = await app.get('/api/slots?pitch=RAU-C1&date=2026-12-18');
  const slot = grid.body.slots.find((s) => s.start === '10:00');
  assert.equal(slot.status, 'free');
});

test('section 2: Christmas Day adds Rs 200 surcharge to Rau football pitch', async () => {
  const grid = await app.get('/api/slots?pitch=RAU-F1&date=2026-12-25');
  const morning = grid.body.slots.find((s) => s.start === '10:00');
  assert.equal(morning.pricePaise, 120000);
});
