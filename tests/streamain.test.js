import test from 'node:test';
import assert from 'node:assert/strict';
import { createStreamainHandler } from '../netlify/lib/streamain.js';

const MP4 = 'https://s3.us-east-1.wasabisys.com/media.sportits.com/guests/38b4cNdTmjAwhy7_1796917505.mp4';
const silent = { error() {} };
const page = (html, status = 200) => async () => new Response(html, { status });
const event = (id) => ({ queryStringParameters: id === undefined ? {} : { id } });

test('redirects to the mp4 linked in the embed page', async () => {
  const urls = [];
  const fetcher = async (url) => { urls.push(url); return new Response(`<video src="${MP4}"></video>`); };
  const response = await createStreamainHandler({ fetcher })(event('ceP2rzrfGwgWKuu'));
  assert.equal(response.statusCode, 302);
  assert.equal(response.headers.Location, MP4);
  assert.deepEqual(urls, ['https://streamain.com/embed/ceP2rzrfGwgWKuu']);
});

test('rejects missing or invalid ids without fetching', async () => {
  let calls = 0;
  const handler = createStreamainHandler({ fetcher: async () => { calls++; return new Response(''); } });
  for (const id of [undefined, '', '../x', 'a b', 'a/b']) {
    assert.equal((await handler(event(id))).statusCode, 400);
  }
  assert.equal(calls, 0);
});

test('returns 404 when the page has no mp4 from the expected bucket', async () => {
  const handler = createStreamainHandler({ fetcher: page('<video src="https://evil.example/x.mp4"></video>') });
  assert.equal((await handler(event('abc'))).statusCode, 404);
  const missing = createStreamainHandler({ fetcher: page('Not found', 404) });
  assert.equal((await missing(event('abc'))).statusCode, 404);
});

test('returns 502 when streamain fails', async () => {
  const handler = createStreamainHandler({ fetcher: page('error', 500), logger: silent });
  assert.equal((await handler(event('abc'))).statusCode, 502);
  const throwing = createStreamainHandler({ fetcher: async () => { throw new Error('timeout'); }, logger: silent });
  assert.equal((await throwing(event('abc'))).statusCode, 502);
});
