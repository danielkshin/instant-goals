import type { LinkData } from "types";

export type Player = { type: 'video' | 'iframe'; src: string };

const ID = /^[\w-]+$/;

const redditIdOf = (permalink: string) => /\/comments\/([a-z0-9]+)\//i.exec(permalink)?.[1];

const HOSTS: Record<string, (id: string) => string> = {
    sl: (id) => `https://streamin.link/v/${id}`,
    ff: (id) => `https://streamff.pro/v/${id}`,
    st: (id) => `https://streamable.com/${id}`,
    sa: (id) => `https://streama.in/${id}/watch`,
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
    return null;
};

// Highlight link format is /highlight?h={host code}&i={clip id}&r={reddit id}.
// Reddit's own clips are just r={reddit id}, since its card plays them. 
// Other hosts we can't play use u={clip url} instead of h and i, because the card doesn't show the link.
export const highlightPath = (link: LinkData): string => {
    const shorthand = shorthandOf(link.url);
    const redditId = redditIdOf(link.permalink);
    const query: [string, string][] = shorthand ? [['h', shorthand[0]], ['i', shorthand[1]]]
        : /^https:\/\/v\.redd\.it\//.test(link.url) ? [] : [['u', link.url]];
    if (redditId) query.push(['r', redditId]);
    return `/highlight?${new URLSearchParams(query)}`;
};

export const parseHighlightQuery = (search: string) => {
    const query = new URLSearchParams(search);
    const code = query.get('h') ?? '';
    const id = query.get('i') ?? '';
    const reddit = query.get('r');
    let external: URL | null = null;
    try {
        external = new URL(query.get('u') ?? '');
    } catch {
        // Not a URL.
    }
    return {
        redditId: reddit && /^[a-z0-9]+$/i.test(reddit) ? reddit : null,
        url: Object.prototype.hasOwnProperty.call(HOSTS, code) && ID.test(id) ? new URL(HOSTS[code](id))
            : external?.protocol === 'https:' || external?.protocol === 'http:' ? external : null,
    };
};

export const redditEmbedUrl = (postId: string, dark: boolean, showMedia = true) =>
    `https://embed.reddit.com/r/soccer/comments/${postId}/?embed=true&style=subreddit-first${showMedia ? '' : '&showmedia=false'}${dark ? '&theme=dark' : ''}`;

export const getPlayer = (url: URL): Player | null => {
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

    return null;
};
