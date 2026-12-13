import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatchesHandler, isFinalDay } from '../netlify/lib/matches.js';

const time = Date.parse('2026-10-28T20:00:00Z');
const event = { queryStringParameters: { date: '20261028', timezone: 'America/Los_Angeles' } };
const data = { leagues: [{ primaryId: 47, name: 'Premier League', matches: [{
  id: 123,
  home: { id: 1, name: 'Home', longName: 'Home FC', score: 1 },
  away: { id: 2, name: 'Away', longName: 'Away FC', score: 0 },
  status: { utcTime: '2026-10-28T19:00:00Z', started: true, finished: false },
}] }] };

function fixture() {
  const deps = {
    fetchMatches: async () => ({ ok: true, json: async () => structuredClone(data) }),
    now: () => time,
    logger: { error() {} },
  };
  return { deps };
}

for (const [name, fetchMatches] of [
  ['HTTP error', async () => ({ ok: false, status: 429, json: async () => ({ error: 'limited' }) })],
  ['network error', async () => { throw new Error('offline'); }],
  ['invalid JSON', async () => ({ ok: true, json: async () => { throw new SyntaxError('invalid'); } })],
  ['invalid payload', async () => ({ ok: true, json: async () => ({ leagues: [{}] }) })],
  ['invalid nested match', async () => ({ ok: true, json: async () => ({ leagues: [{ ...data.leagues[0], matches: [{ id: 1 }] }] }) })],
]) {
  test(`${name} returns a controlled failure`, async () => {
    const { deps } = fixture();
    const response = await createMatchesHandler({ ...deps, fetchMatches })(event);
    assert.equal(response.statusCode, 502);
    assert.equal(response.headers['Cache-Control'], 'no-store');
  });
}

test('valid results are returned as they are', async () => {
  const { deps } = fixture();
  const response = await createMatchesHandler(deps)(event);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body), data);
});

test('teams without long names are accepted', async () => {
  const { deps } = fixture();
  const payload = structuredClone(data);
  delete payload.leagues[0].matches[0].home.longName;
  delete payload.leagues[0].matches[0].away.longName;
  deps.fetchMatches = async () => ({ ok: true, json: async () => payload });
  const response = await createMatchesHandler(deps)(event);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body).leagues, payload.leagues);
});

test('non-string long names are still rejected', async () => {
  const { deps } = fixture();
  const payload = structuredClone(data);
  payload.leagues[0].matches[0].home.longName = 123;
  deps.fetchMatches = async () => ({ ok: true, json: async () => payload });
  assert.equal((await createMatchesHandler(deps)(event)).statusCode, 502);
});

test('invalid parameters are rejected before calling upstream', async () => {
  const { deps } = fixture();
  deps.fetchMatches = () => assert.fail('must not be called');
  for (const query of [null, {}, { date: '20260230', timezone: 'UTC' }, { date: '20261028', timezone: 'invalid' }]) {
    assert.equal((await createMatchesHandler(deps)({ queryStringParameters: query })).statusCode, 400);
  }
});

test('an empty valid schedule is accepted', async () => {
  const { deps } = fixture();
  deps.fetchMatches = async () => ({ ok: true, json: async () => ({ leagues: [] }) });
  assert.equal((await createMatchesHandler(deps)(event)).statusCode, 200);
});

const withStatuses = (...ended) => ({ leagues: [{ ...data.leagues[0], matches: ended.map((value, i) => ({
  ...data.leagues[0].matches[0], id: i, status: { ...data.leagues[0].matches[0].status, ended: value },
})) }] });

test('a past day with every match ended is cached on the CDN and in the browser', async () => {
  const { deps } = fixture();
  deps.fetchMatches = async () => ({ ok: true, json: async () => withStatuses(true, true) });
  deps.now = () => Date.parse('2026-10-29T20:00:00Z');
  const { headers } = await createMatchesHandler(deps)(event);
  assert.equal(headers['Cache-Control'], 'public, max-age=86400');
  assert.equal(headers['Netlify-CDN-Cache-Control'], 'public, s-maxage=604800, durable');
});

test('today, unfinished days, and empty days are not cached', async () => {
  const { deps } = fixture();
  const later = () => Date.parse('2026-10-29T20:00:00Z');
  for (const [payload, now] of [
    [withStatuses(true, true), deps.now],
    [withStatuses(true, false), later],
    [withStatuses(true, undefined), later],
    [{ leagues: [] }, later],
  ]) {
    const { headers } = await createMatchesHandler({ ...deps, now, fetchMatches: async () => ({ ok: true, json: async () => payload }) })(event);
    assert.equal(headers['Cache-Control'], 'no-store');
    assert.equal(headers['Netlify-CDN-Cache-Control'], undefined);
  }
});

test('a day is only past once it has ended in the requested time zone', () => {
  const ended = withStatuses(true);
  const time = Date.parse('2026-10-29T03:00:00Z');
  assert.equal(isFinalDay(ended, { date: '20261028', timezone: 'UTC' }, time), true);
  assert.equal(isFinalDay(ended, { date: '20261028', timezone: 'America/Los_Angeles' }, time), false);
});
