import test from 'node:test';
import assert from 'node:assert/strict';
import { createVideoHandler } from '../netlify/lib/video.js';

const STREAMAIN_MP4 = 'https://s3.us-east-1.wasabisys.com/media.sportits.com/guests/38b4cNdTmjAwhy7_1796917505.mp4';
const STREAMIN_MP4 = 'https://w-cdn.streamin.top/uploads/672cd3f3.mp4';
const STREAMFF_MP4 = 'https://cdn.hostedhost.top/1bc27607.mp4';
const share = (clip) => JSON.stringify(clip ? [{ id: 278, path: '1bc27607', ...clip }] : []);
const silent = { error() {} };
const page = (html, status = 200) => async () => new Response(html, { status });
const event = (h, id) => ({ queryStringParameters: { ...(h === undefined ? {} : { h }), ...(id === undefined ? {} : { id }) } });

for (const [h, id, pageUrl, html, mp4] of [
  ['sa', 'ceP2rzrfGwgWKuu', 'https://streamain.com/embed/ceP2rzrfGwgWKuu', `<video src="${STREAMAIN_MP4}"></video>`, STREAMAIN_MP4],
  ['sl', '672cd3f3', 'https://streamin.me/v/672cd3f3',
    `<video poster="https://b-cdn.streamin.top/images/672cd3f3.jpg"><source src="${STREAMIN_MP4}?Yesterday" type="video/mp4"></video>`, STREAMIN_MP4],
  ['ff', '1bc27607', 'https://ffedge.streamff.com/share/1bc27607', share({ external_url: STREAMFF_MP4 }), STREAMFF_MP4],
  ['ff', '1bc27607', 'https://ffedge.streamff.com/share/1bc27607', share({ external_url: null }),
    'https://ffedge.streamff.com/uploads/1bc27607.mp4'],
]) {
  test(`${h}: redirects to the mp4 linked in the clip page`, async () => {
    const urls = [];
    const fetcher = async (url) => { urls.push(url); return new Response(html); };
    const response = await createVideoHandler({ fetcher })(event(h, id));
    assert.equal(response.statusCode, 302);
    assert.equal(response.headers.Location, mp4);
    assert.deepEqual(urls, [pageUrl]);
  });
}

test('rejects unknown hosts and missing or invalid ids without fetching', async () => {
  let calls = 0;
  const handler = createVideoHandler({ fetcher: async () => { calls++; return new Response(''); } });
  for (const id of [undefined, '', '../x', 'a b', 'a/b']) {
    assert.equal((await handler(event('sl', id))).statusCode, 400);
  }
  for (const h of [undefined, '', 'xx', 'toString', '__proto__']) {
    assert.equal((await handler(event(h, 'abc'))).statusCode, 400);
  }
  assert.equal(calls, 0);
});

test('returns 404 when the page has no mp4 from the host\'s own servers', async () => {
  for (const h of ['sa', 'sl']) {
    const handler = createVideoHandler({ fetcher: page('<video src="https://evil.example/uploads/x.mp4"></video>') });
    assert.equal((await handler(event(h, 'abc'))).statusCode, 404);
    const missing = createVideoHandler({ fetcher: page('Not found', 404) });
    assert.equal((await missing(event(h, 'abc'))).statusCode, 404);
  }
});

test('streamff: taken-down clips and unusable addresses return 404', async () => {
  for (const body of [share(null), share({ external_url: 'http://insecure.example/x.mp4', path: '../x' }),
    share({ external_url: 'https://example.com/page.html', path: null })]) {
    assert.equal((await createVideoHandler({ fetcher: page(body) })(event('ff', 'abc'))).statusCode, 404);
  }
});

test('returns 502 when the host fails', async () => {
  const handler = createVideoHandler({ fetcher: page('error', 500), logger: silent });
  assert.equal((await handler(event('sl', 'abc'))).statusCode, 502);
  const throwing = createVideoHandler({ fetcher: async () => { throw new Error('timeout'); }, logger: silent });
  assert.equal((await throwing(event('sa', 'abc'))).statusCode, 502);
  const notJson = createVideoHandler({ fetcher: page('<html>changed</html>'), logger: silent });
  assert.equal((await notJson(event('ff', 'abc'))).statusCode, 502);
});
