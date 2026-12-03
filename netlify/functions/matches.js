import { connectLambda, getStore } from '@netlify/blobs';
import { fetchEspnMatches } from '../lib/espn.js';
import { createMatchesHandler } from '../lib/matches.js';

export const handler = createMatchesHandler({
  fetchMatches: async (query) => Response.json(await fetchEspnMatches(query)),
  openStore: (event) => {
    connectLambda(event);
    return getStore('matches');
  },
});
