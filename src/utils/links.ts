import type { LinkData, MatchData } from "types";

export const filterLinks = (data: LinkData, match: MatchData): boolean => {
    return (
        isHighlight(data) &&
        // posted during or after the game
        data.created * 1000 > Date.parse(match.status.utcTime)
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
