import type { LinkData, MatchData } from "types";

const MAX_POST_DELAY_MS = 4 * 60 * 60 * 1000;

export const filterLinks = (data: LinkData, match: MatchData): boolean => {
    const kickoff = Date.parse(match.status.utcTime);
    const posted = data.created * 1000;
    return (
        isHighlight(data) &&
        // posted during the game or within a few hours after kickoff
        posted > kickoff &&
        posted < kickoff + MAX_POST_DELAY_MS
    );
};

const HIGHLIGHT_FLAIRS = ['Goal Clip', 'Great Goal', 'Match Clip'];

export const isHighlight = (data: LinkData & { link_flair_text?: string | null }): boolean => {
    const flair = data.link_flair_text ?? '';
    return (
        // exclude U19, U21, and women's teams
        !(
            data.title.includes('U19') ||
            data.title.includes('U21') ||
            data.title.includes(' W ')
        ) &&
        HIGHLIGHT_FLAIRS.some((clipFlair) => flair.includes(clipFlair)) &&
        // no crossposts
        !Object.prototype.hasOwnProperty.call(data, 'crosspost_parent')
    );
};

export const sortLinks = (links: LinkData[]): LinkData[] => {
    return links.sort((a, b) => a.created - b.created);
}
