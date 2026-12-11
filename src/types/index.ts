export interface TeamData {
    id: number;
    name: string;
    shortName?: string;
    longName?: string;
    logo?: string;
    score?: number;
}

export interface MatchData {
    id: number;
    home: TeamData;
    away: TeamData;
    status: {
        utcTime: string;
        started: boolean;
        finished: boolean;
        ended?: boolean;
    };
}

export interface LinkData {
    title: string;
    url: string;
    permalink: string;
    created: number;
    ratio?: number;
}

export interface LeagueData {
    primaryId: number;
    name: string;
    matches: MatchData[];
}
