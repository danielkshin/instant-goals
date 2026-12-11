import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchEspnMatches, toMatch } from '../netlify/lib/espn.js';
import { LEAGUES } from '../netlify/lib/leagues.js';
import { isMatchesResponse } from '../netlify/lib/matches.js';

const competitor = (homeAway, id, name, shortName, score) => ({
  homeAway, score, team: { id: String(id), displayName: name, shortDisplayName: shortName, logo: `https://a.espncdn.com/${id}.png` },
});
const event = (id, date, name, state, scores = ['2', '1'], leagueId = 700) => ({
  id: String(id), uid: `s:600~l:${leagueId}~e:${id}`, date,
  status: { type: { name, state, completed: state === 'post' && !['STATUS_POSTPONED', 'STATUS_CANCELED', 'STATUS_SUSPENDED'].includes(name) } },
  competitions: [{ competitors: [competitor('away', 2, 'Crystal Palace', 'C Palace', scores[1]), competitor('home', 1, 'Chelsea', 'Chelsea', scores[0])] }],
});

test('events convert to the match shape', () => {
  assert.deepEqual(toMatch(event(10, '2026-12-02T19:30Z', 'STATUS_SECOND_HALF', 'in')), {
    id: 10,
    home: { id: 1, name: 'Chelsea', shortName: 'Chelsea', logo: 'https://a.espncdn.com/1.png', score: 2 },
    away: { id: 2, name: 'Crystal Palace', shortName: 'C Palace', logo: 'https://a.espncdn.com/2.png', score: 1 },
    status: { utcTime: '2026-12-02T19:30:00.000Z', started: true, finished: false, ended: false },
  });
  const scheduled = toMatch(event(11, '2026-12-02T19:30Z', 'STATUS_SCHEDULED', 'pre', ['0', '0']));
  assert.deepEqual(scheduled.status, { utcTime: '2026-12-02T19:30:00.000Z', started: false, finished: false, ended: false });
  assert.equal(scheduled.home.score, undefined);
  assert.deepEqual(toMatch(event(12, '2026-12-02T19:30Z', 'STATUS_FINAL_PEN', 'post')).status.finished, true);
  const suspended = toMatch(event(15, '2026-12-02T19:30Z', 'STATUS_SUSPENDED', 'post', ['1', '0']));
  assert.deepEqual([suspended.status.started, suspended.status.finished, suspended.home.score], [false, false, undefined]);
  for (const name of ['STATUS_POSTPONED', 'STATUS_CANCELED']) {
    const match = toMatch(event(13, '2026-12-02T19:30Z', name, 'post'));
    assert.equal(match.status.started, false);
    assert.equal(match.status.finished, false);
    assert.equal(match.status.ended, true);
  }
  assert.equal(suspended.status.ended, true);
  assert.equal(toMatch({ id: '14', date: '2026-12-02T19:30Z', competitions: [{ competitors: [] }] }), null);
});

function fakeFetch(boards) {
  const calls = [];
  const fetcher = async (url) => {
    calls.push(url);
    const { pathname, searchParams } = new URL(url);
    assert.equal(pathname.split('/').at(-2), 'all');
    assert.equal(searchParams.get('limit'), '1000');
    const body = boards[`${searchParams.get('dates')} ${searchParams.get('tz')}`] ?? { events: [] };
    return body === 500 ? { ok: false, status: 500 } : { ok: true, json: async () => structuredClone(body) };
  };
  return { fetcher, calls };
}

test('one request with tz; groups matches by configured league, in league order', async () => {
  const { fetcher, calls } = fakeFetch({
    '20261202 America/Los_Angeles': { events: [
      event(5, '2026-12-02T20:00Z', 'STATUS_FULL_TIME', 'post', ['1', '0'], 740),
      event(3, '2026-12-03T03:00Z', 'STATUS_SCHEDULED', 'pre'),
      event(2, '2026-12-02T19:30Z', 'STATUS_FULL_TIME', 'post'),
      event(6, '2026-12-02T19:30Z', 'STATUS_FULL_TIME', 'post', ['1', '0'], 99999),
    ] },
  });
  const data = await fetchEspnMatches({ date: '20261202', timezone: 'America/Los_Angeles' }, fetcher);
  assert.equal(calls.length, 1);
  assert.ok(isMatchesResponse(data));
  assert.deepEqual(data.leagues.map((l) => l.primaryId), [47, 87]);
  assert.equal(data.leagues[0].name, LEAGUES.find((league) => league.id === 700).name);
  assert.deepEqual(data.leagues[0].matches.map((m) => m.id), [2, 3]);
  assert.deepEqual(data.leagues[1].matches.map((m) => m.id), [5]);
});

test('league table entries are unique and complete', () => {
  assert.equal(new Set(LEAGUES.map((l) => l.id)).size, LEAGUES.length);
  assert.equal(new Set(LEAGUES.map((l) => l.fotmobId)).size, LEAGUES.length);
  for (const league of LEAGUES) {
    assert.ok(Number.isInteger(league.id) && Number.isInteger(league.fotmobId) && league.name, JSON.stringify(league));
  }
});

test('a failed request fails the fetch', async () => {
  const { fetcher } = fakeFetch({ '20261202 UTC': 500 });
  await assert.rejects(fetchEspnMatches({ date: '20261202', timezone: 'UTC' }, fetcher), /20261202 returned 500/);
});
