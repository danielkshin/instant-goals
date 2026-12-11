import { LEAGUES } from './leagues.js';

const BASE_URL = 'https://site.api.espn.com/apis/site/v2/sports/soccer';

function toTeam(competitor, started) {
  const score = Number.parseInt(competitor.score, 10);
  return {
    id: Number(competitor.team.id),
    name: competitor.team.displayName,
    shortName: competitor.team.shortDisplayName,
    logo: competitor.team.logo,
    score: started && Number.isFinite(score) ? score : undefined,
  };
}

export function toMatch(event) {
  const competitors = event.competitions?.[0]?.competitors ?? [];
  const home = competitors.find((c) => c.homeAway === 'home');
  const away = competitors.find((c) => c.homeAway === 'away');
  if (!home?.team || !away?.team) return null;
  const { state, completed } = event.status?.type ?? {};
  const finished = completed === true;
  const started = state === 'in' || finished;
  return {
    id: Number(event.id),
    home: toTeam(home, started),
    away: toTeam(away, started),
    status: {
      utcTime: new Date(event.date).toISOString(),
      started,
      finished,
      ended: state === 'post',
    },
  };
}

async function fetchScoreboard(date, timezone, fetcher) {
  const query = new URLSearchParams({ dates: date, tz: timezone, limit: '1000' });
  const response = await fetcher(`${BASE_URL}/all/scoreboard?${query}`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`ESPN ${date} returned ${response.status}`);
  return response.json();
}

const leagueIdOf = (event) => Number(/~l:(\d+)~/.exec(event.uid ?? '')?.[1]);

export async function fetchEspnMatches({ date, timezone }, fetcher = fetch) {
  const board = await fetchScoreboard(date, timezone, fetcher);
  const matchesByLeague = new Map(LEAGUES.map((league) => [league.id, new Map()]));
  for (const event of board.events ?? []) {
    const matches = matchesByLeague.get(leagueIdOf(event));
    const match = matches && toMatch(event);
    if (match) matches.set(match.id, match);
  }
  return {
    leagues: LEAGUES.map(({ id, fotmobId, name }) => ({
      primaryId: fotmobId,
      name,
      matches: [...matchesByLeague.get(id).values()]
        .sort((a, b) => Date.parse(a.status.utcTime) - Date.parse(b.status.utcTime)),
    })).filter((league) => league.matches.length > 0),
  };
}
