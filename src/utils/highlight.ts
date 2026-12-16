import type { LinkData } from "types";

export type Player = { type: 'video' | 'iframe'; src: string };

const ID = /^[\w-]+$/;

const redditIdOf = (permalink: string) => /\/comments\/([a-z0-9]+)\//i.exec(permalink)?.[1];

const HOSTS: Record<string, (id: string) => string> = {
    sl: (id) => `https://streamin.link/v/${id}`,
    ff: (id) => `https://streamff.pro/v/${id}`,
    st: (id) => `https://streamable.com/${id}`,
    sa: (id) => `https://streama.in/${id}/watch`,
    rd: (id) => `https://www.reddit.com/comments/${id}`,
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
    if ((host === 'streamff.pro' || host === 'streamff.com' || host === 'streamff.link') && path[0] === 'v') return shorthand('ff', path[1]);
    if (host === 'streamable.com' && path.length === 1) return shorthand('st', path[0]);
    if ((host === 'streama.in' || host === 'streamain.com') && path.includes('watch')) return shorthand('sa', path[path.indexOf('watch') - 1]);
    if (host === 'v.redd.it' && path.length === 1) return shorthand('rd', path[0]);
    return null;
};

// Highlight link format is /highlight?h={host code}&i={clip id}&r={reddit id}&t={title}
// Unknown hosts use u={clip url} instead of h and i. Reddit clips are just h=rd&i={reddit id}, since the embed shows the rest.
export const highlightPath = (link: LinkData): string => {
    const shorthand = shorthandOf(link.url);
    const redditId = redditIdOf(link.permalink);
    if (shorthand?.[0] === 'rd' && redditId) return `/highlight?${new URLSearchParams([['h', 'rd'], ['i', redditId]])}`;
    const query: [string, string][] = shorthand ? [['h', shorthand[0]], ['i', shorthand[1]]] : [['u', link.url]];
    if (redditId) query.push(['r', redditId]);
    query.push(['t', link.title.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g, '')]);
    return `/highlight?${new URLSearchParams(query)}`;
};

export const parseHighlightQuery = (search: string) => {
    const query = new URLSearchParams(search);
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
    return {
        title: query.get('t') ?? '',
        redditId: reddit && /^[a-z0-9]+$/i.test(reddit) ? reddit : null,
        url,
    };
};

export const getPlayer = (url: URL, dark: boolean): Player | null => {
    const host = url.hostname.replace(/^www\./, '');
    const path = url.pathname.split('/').filter(Boolean);

    if ((host === 'streamin.link' || host === 'streamin.me') && path[0] === 'v' && ID.test(path[1] ?? '')) {
        return { type: 'video', src: `/.netlify/functions/video?h=sl&id=${path[1]}` };
    }

    if ((host === 'streamff.pro' || host === 'streamff.com' || host === 'streamff.link') && path[0] === 'v' && ID.test(path[1] ?? '')) {
        return { type: 'video', src: `/.netlify/functions/video?h=ff&id=${path[1]}` };
    }

    if (host === 'streamable.com' && path.length === 1 && ID.test(path[0])) {
        return { type: 'video', src: `https://api-f.streamable.com/api/v1/videos/${path[0]}/mp4` };
    }

    if (host === 'streama.in' || host === 'streamain.com') {
        const id = path[path.indexOf('watch') - 1];
        if (path.includes('watch') && id && ID.test(id)) {
            // return { type: 'iframe', src: `https://streamain.com/embed/${id}` };
            return { type: 'video', src: `/.netlify/functions/video?h=sa&id=${id}` };
        }
    }

    if (host === 'reddit.com' && path[0] === 'comments' && ID.test(path[1] ?? '')) {
        return { type: 'iframe', src: `https://embed.reddit.com/r/soccer/comments/${path[1]}/?embed=true${dark ? '&theme=dark' : ''}` };
    }

    return null;
};
