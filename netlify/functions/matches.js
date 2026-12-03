import { connectLambda, getStore } from '@netlify/blobs';
import crypto from 'node:crypto';
import { createMatchesHandler } from '../lib/matches.js';

function generateXmasHeader(url) {
  const body = {
    url,
    code: Date.now(),
    foo: process.env.X_CLIENT_VERSION,
    buildTime: String(Date.now()),
  };
  const signature = crypto
    .createHash('md5')
    .update(JSON.stringify(body) + process.env.X_MAS_SECRET)
    .digest('hex')
    .toUpperCase();
  return Buffer.from(JSON.stringify({ body, signature })).toString('base64');
}

export const handler = createMatchesHandler({
  fetchMatches: ({ date, timezone }) => {
    const path = `/api/data/matches?${new URLSearchParams({ date, timezone })}`;
    return fetch(`https://www.fotmob.com${path}`, {
      headers: { 'X-Mas': generateXmasHeader(path) },
      signal: AbortSignal.timeout(8000),
    });
  },
  openStore: (event) => {
    connectLambda(event);
    return getStore('matches');
  },
});
