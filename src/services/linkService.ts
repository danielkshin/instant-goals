import type { LinkData, MatchData } from '../types/index.ts';
import { filterLinks, isHighlight, sortLinks } from '../utils/links.ts';
import { removeAccents, teamSearchQuery } from '../utils/string.ts';

export const mergeLinks = (previous: LinkData[], incoming: LinkData[]) =>
    sortLinks([...new Map([...previous, ...incoming].map(link => [link.url, link])).values()]);

export async function loadMatchLinks(match: MatchData, fetcher = fetch) {
    const { home, away, status } = match;
    const requests: { url: string; filterTeam: boolean }[] = [];
    const teamNames = [home.name, home.shortName, home.longName, away.name, away.shortName, away.longName]
        .map(name => removeAccents(name?.trim().toLowerCase() ?? '')).filter(Boolean);

    if (status.started && !status.finished) {
        requests.push({ url: '/.netlify/functions/redditNew', filterTeam: true });
    }
    if (status.started || status.finished) {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const range = Date.parse(status.utcTime) < startOfToday.getTime() ? 'week' : 'day';
        for (const team of [home, away]) {
            const query = teamSearchQuery(team.name, team.shortName, team.longName);
            const params = new URLSearchParams({ query, range });
            requests.push({ url: `/.netlify/functions/reddit?${params}`, filterTeam: false });
        }
    }

    const fetchLinks = async (request: { url: string; filterTeam: boolean }): Promise<LinkData[]> => {
        const response = await fetcher(request.url, { signal: AbortSignal.timeout(10_000) });
        if (!response.ok) throw new Error(`Reddit request failed (${response.status})`);
        const json = await response.json();
        if (!Array.isArray(json?.data?.children)) throw new Error('Invalid Reddit listing');
        const found: LinkData[] = [];
        for (const child of json.data.children) {
            const post = child?.data;
            if (!post || typeof post.title !== 'string' || typeof post.url !== 'string'
                || typeof post.permalink !== 'string' || !Number.isFinite(post.created)) {
                throw new Error('Invalid Reddit post');
            }
            if (filterLinks(post, match) && (!request.filterTeam
                || teamNames.some(name => removeAccents(post.title.toLowerCase()).includes(name)))) {
                found.push({ title: post.title, url: post.url, permalink: post.permalink, created: post.created });
            }
        }
        return found;
    };

    const results = await Promise.allSettled(requests.map(fetchLinks));
    let links: LinkData[] = [];
    let failures = 0;
    for (const result of results) {
        if (result.status === 'fulfilled') {
            links = mergeLinks(links, result.value);
        } else {
            console.error(result.reason);
            failures++;
        }
    }
    return { links, failures, requestCount: requests.length };
}

export async function searchLinks(query: string, fetcher = fetch): Promise<LinkData[]> {
    const words = removeAccents(query.toLowerCase()).split(/\s+/).filter(Boolean);
    const params = new URLSearchParams({ query });

    const fetchLinks = async (url: string, filterWords: boolean): Promise<LinkData[]> => {
        const response = await fetcher(url, { signal: AbortSignal.timeout(10_000) });
        if (!response.ok) throw new Error(`Reddit request failed (${response.status})`);
        const json = await response.json();
        if (!Array.isArray(json?.data?.children)) throw new Error('Invalid Reddit listing');
        return json.data.children
            .map((child: { data?: LinkData }) => child?.data)
            .filter((post: LinkData | undefined): post is LinkData => !!post && typeof post.title === 'string'
                && typeof post.url === 'string' && typeof post.permalink === 'string' && isHighlight(post)
                && (!filterWords || words.every(word => removeAccents(post.title.toLowerCase()).includes(word))))
            .map(({ title, url, permalink, created }: LinkData) => ({ title, url, permalink, created }));
    };

    const results = await Promise.allSettled([
        fetchLinks(`/.netlify/functions/reddit?${params}`, false),
        fetchLinks('/.netlify/functions/redditNew', true),
    ]);
    let links: LinkData[] = [];
    for (const result of results) {
        if (result.status === 'fulfilled') links = mergeLinks(links, result.value);
        else console.error(result.reason);
    }
    if (results.every(result => result.status === 'rejected')) throw new Error('All Reddit requests failed');
    return links;
}
