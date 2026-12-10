import type { LinkData } from "types";

export type Player = { type: 'video' | 'iframe'; src: string };

const ID = /^[\w-]+$/;

type RedditVideo = { width?: unknown; height?: unknown };
type RedditPost = { secure_media?: { reddit_video?: RedditVideo } | null; media?: { reddit_video?: RedditVideo } | null };

export const videoRatioOf = (post: RedditPost): number | undefined => {
    const { width, height } = post.secure_media?.reddit_video ?? post.media?.reddit_video ?? {};
    if (typeof width !== 'number' || typeof height !== 'number' || !(width > 0) || !(height > 0)) return undefined;
    return Math.round((width / height) * 1000) / 1000;
};

export const toLink = (post: LinkData & RedditPost): LinkData => {
    const { title, url, permalink, created } = post;
    const ratio = videoRatioOf(post);
    return ratio ? { title, url, permalink, created, ratio } : { title, url, permalink, created };
};

const redditIdOf = (permalink: string) => /\/comments\/([a-z0-9]+)\//i.exec(permalink)?.[1];

// Use _ for spaces and leave readable characters like + and [ ] alone.
const encodeValue = (value: string) =>
    encodeURIComponent(value)
        .replace(/_/g, '%5F')
        .replace(/%20/g, '_')
        .replace(/%(5B|5D|2C|3A|2F|40|2B)/g, decodeURIComponent);

const HOSTS: Record<string, (id: string) => string> = {
    sl: (id) => `https://streamin.link/v/${id}`,
    ff: (id) => `https://streamff.pro/v/${id}`,
    st: (id) => `https://streamable.com/${id}`,
    sa: (id) => `https://streama.in/${id}/watch`,
    rd: (id) => `https://v.redd.it/${id}`,
};

const shorthandOf = (value: string): [string, string] | null => {
    let url: URL;
    try {
        url = new URL(value);
    } catch {
        return null;
    }
    const host = url.hostname.replace(/^www\./, '');
    const path = url.pathname.split('/').filter(Boolean);
    const shorthand = (code: string, id: string | undefined): [string, string] | null => (id && ID.test(id) ? [code, id] : null);

    if ((host === 'streamin.link' || host === 'streamin.me') && path[0] === 'v') return shorthand('sl', path[1]);
    if ((host === 'streamff.pro' || host === 'streamff.com') && path[0] === 'v') return shorthand('ff', path[1]);
    if (host === 'streamable.com' && path.length === 1) return shorthand('st', path[0]);
    if ((host === 'streama.in' || host === 'streamain.com') && path.includes('watch')) return shorthand('sa', path[path.indexOf('watch') - 1]);
    if (host === 'v.redd.it' && path.length === 1) return shorthand('rd', path[0]);
    return null;
};

// Highlight link format is /highlight?h={host code}&i={clip id}&r={reddit id}&a={ratio}&t={title}
// Unknown hosts use u={clip url} instead of h and i.
export const highlightPath = (link: LinkData): string => {
    const shorthand = shorthandOf(link.url);
    const query: [string, string][] = shorthand ? [['h', shorthand[0]], ['i', shorthand[1]]] : [['u', link.url]];
    const redditId = redditIdOf(link.permalink);
    if (redditId) query.push(['r', redditId]);
    if (link.ratio && Math.abs(link.ratio / (16 / 9) - 1) > 0.01) {
        query.push(['a', String(link.ratio)]);
    }
    query.push(['t', link.title.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g, '')]);
    return `/highlight?${query.map(([key, value]) => `${key}=${encodeValue(value)}`).join('&')}`;
};

export const parseHighlightQuery = (search: string) => {
    // Swap _ and + back to standard form for URLSearchParams.
    const query = new URLSearchParams(search.replace(/\+/g, '%2B').replace(/_/g, '+'));
    const code = query.get('h') ?? '';
    const id = query.get('i') ?? '';
    let url: URL | null = null;
    try {
        url = new URL(Object.prototype.hasOwnProperty.call(HOSTS, code) && ID.test(id) ? HOSTS[code](id) : query.get('u') ?? '');
        if (url.protocol !== 'https:' && url.protocol !== 'http:') url = null;
    } catch {
        url = null;
    }
    const reddit = query.get('r');
    const ratio = Number(query.get('a'));
    return {
        ratio: ratio >= 0.2 && ratio <= 5 ? ratio : null,
        title: query.get('t') ?? '',
        redditId: reddit && /^[a-z0-9]+$/i.test(reddit) ? reddit : null,
        url,
    };
};

export const getPlayer = (url: URL, redditId: string | null): Player | null => {
    const host = url.hostname.replace(/^www\./, '');
    const path = url.pathname.split('/').filter(Boolean);

    if ((host === 'streamin.link' || host === 'streamin.me') && path[0] === 'v' && ID.test(path[1] ?? '')) {
        return { type: 'video', src: `https://c-cdn.streamin.top/uploads/${path[1]}.mp4` };
    }

    if ((host === 'streamff.pro' || host === 'streamff.com') && path[0] === 'v' && ID.test(path[1] ?? '')) {
        return { type: 'video', src: `https://cdn.hostedhost.top/${path[1]}.mp4` };
    }

    if (host === 'streamable.com' && path.length === 1 && ID.test(path[0])) {
        return { type: 'video', src: `https://api-f.streamable.com/api/v1/videos/${path[0]}/mp4` };
    }

    if (host === 'streama.in' || host === 'streamain.com') {
        const id = path[path.indexOf('watch') - 1];
        if (path.includes('watch') && id && ID.test(id)) {
            // return { type: 'iframe', src: `https://streamain.com/embed/${id}` };
            return { type: 'video', src: `/.netlify/functions/streamain?id=${id}` };
        }
    }

    if (host === 'v.redd.it' && redditId) {
        return { type: 'iframe', src: `https://www.reddit.com/mediaembed/${redditId}` };
    }

    return null;
};
