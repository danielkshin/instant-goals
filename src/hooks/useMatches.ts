import { useEffect, useState } from "react";
import { LeagueData } from "types";
import { LEAGUE_IDS } from "constants/leagues";
import { addDays, formatDate } from "utils/date";
import { fetchMatches, fetchMatchesFallback } from "services/matchesService";

const REFRESH_INTERVAL_MS = 60_000;

const filterLeagues = (leagues: LeagueData[]) =>
    leagues.filter((league) => LEAGUE_IDS.includes(league.primaryId));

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

        const load = async () => {
            const date = formatDate(addDays(new Date(), dayOffset));
            const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            try {
                const json = await fetchMatches(date, timezone);
                if (cancelled) return;
                setLeagues(filterLeagues(json.leagues));
                setLoadedLinks(true);
                setError(false);
                loaded = true;
            } catch (e) {
                console.error(e);
                if (loaded || cancelled) return;
                console.error(
                    'Error fetching matches, falling back to most recent matches data.'
                );
                try {
                    const fallbackJson = await fetchMatchesFallback(date, timezone);
                    if (cancelled) return;
                    setLeagues(filterLeagues(fallbackJson.leagues));
                    setLoadedLinks(true);
                    setError(false);
                    loaded = true;
                } catch (e) {
                    console.error(e);
                    console.error('Error fetching fallback matches data.');
                    if (!cancelled) setError(true);
                }
            }
        };

        load();
        const interval = window.setInterval(() => {
            if (!document.hidden) load();
        }, REFRESH_INTERVAL_MS);
        const onVisible = () => {
            if (!document.hidden) load();
        };
        document.addEventListener('visibilitychange', onVisible);

        return () => {
            cancelled = true;
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [dayOffset]);

    return { leagues, loadedLinks, error };
};
