import { useEffect, useState } from "react";
import { LeagueData } from "types";
import { LEAGUE_IDS } from "constants/leagues";
import { addDays, formatDate } from "utils/date";
import { fetchMatches, fetchMatchesFallback } from "services/matchesService";

const REFRESH_INTERVAL_MS = 60_000;

const filterLeagues = (leagues: LeagueData[]) =>
    leagues.filter((league) => LEAGUE_IDS.includes(league.primaryId));

const finalDays = new Map<string, LeagueData[]>();

const isFinalDay = (leagues: LeagueData[], dayOffset: number) => {
    const matches = leagues.flatMap((league) => league.matches);
    return dayOffset < 0 && matches.length > 0 && matches.every((match) => match.status.ended === true);
};

export const useMatches = (dayOffset = 0) => {
    const [leagues, setLeagues] = useState<LeagueData[]>([]);
    const [loadedLinks, setLoadedLinks] = useState(false);
    const [error, setError] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let loaded = false;
        setLeagues([]);
        setLoadedLinks(false);
        setError(false);

        const show = (all: LeagueData[], key: string) => {
            const filtered = filterLeagues(all);
            setLeagues(filtered);
            setLoadedLinks(true);
            setError(false);
            loaded = true;
            if (isFinalDay(all, dayOffset)) {
                finalDays.set(key, filtered);
                stopRefreshing();
            }
        };

        const load = async () => {
            const date = formatDate(addDays(new Date(), dayOffset));
            const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            const key = `${date}/${timezone}`;
            const cached = finalDays.get(key);
            if (cached) {
                setLeagues(cached);
                setLoadedLinks(true);
                setError(false);
                stopRefreshing();
                return;
            }
            try {
                const json = await fetchMatches(date, timezone);
                if (cancelled) return;
                show(json.leagues, key);
            } catch (e) {
                console.error(e);
                if (loaded || cancelled) return;
                console.error(
                    'Error fetching matches, falling back to most recent matches data.'
                );
                try {
                    const fallbackJson = await fetchMatchesFallback(date, timezone);
                    if (cancelled) return;
                    show(fallbackJson.leagues, key);
                } catch (e) {
                    console.error(e);
                    console.error('Error fetching fallback matches data.');
                    if (!cancelled) setError(true);
                }
            }
        };

        const interval = window.setInterval(() => {
            if (!document.hidden) load();
        }, REFRESH_INTERVAL_MS);
        const onVisible = () => {
            if (!document.hidden) load();
        };
        document.addEventListener('visibilitychange', onVisible);
        function stopRefreshing() {
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisible);
        }
        load();

        return () => {
            cancelled = true;
            stopRefreshing();
        };
    }, [dayOffset]);

    return { leagues, loadedLinks, error };
};
