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

export const highlightPath = (link: LinkData): string => {
    const query = new URLSearchParams({ title: link.title, url: link.url });
    const redditId = redditIdOf(link.permalink);
    if (redditId) query.set('reddit', redditId);
    if (link.ratio) query.set('ratio', String(link.ratio));
    return `/highlight?${query}`;
};

export const parseHighlightQuery = (search: string) => {
    const query = new URLSearchParams(search);
    let url: URL | null = null;
    try {
        url = new URL(query.get('url') ?? '');
        if (url.protocol !== 'https:' && url.protocol !== 'http:') url = null;
    } catch {
        url = null;
    }
    const reddit = query.get('reddit');
    const ratio = Number(query.get('ratio'));
    return {
        ratio: ratio >= 0.2 && ratio <= 5 ? ratio : null,
        title: query.get('title') ?? '',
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
            return { type: 'iframe', src: `https://streamain.com/embed/${id}` };
        }
    }

    if (host === 'v.redd.it' && redditId) {
        return { type: 'iframe', src: `https://www.reddit.com/mediaembed/${redditId}` };
    }

    return null;
};
