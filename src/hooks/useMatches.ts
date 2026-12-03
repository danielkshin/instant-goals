import { useEffect, useState } from "react";
import { LeagueData } from "types";
import { LEAGUE_IDS } from "constants/leagues";
import { formatDate } from "utils/date";
import { fetchMatches, fetchMatchesFallback } from "services/matchesService";

export const useMatches = (displayError: () => void) => {
    const [leagues, setLeagues] = useState<LeagueData[]>([]);
    const [loadedLinks, setLoadedLinks] = useState(false);
    const [cachedAt, setCachedAt] = useState<string | null>(null);

    useEffect(() => {
        const date = formatDate(new Date());
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

        (async () => {
            try {
                const json = await fetchMatches(date, timezone);
                setCachedAt(json.cache.cachedAt);
                setLeagues(
                    json.leagues.filter((league: LeagueData) =>
                        LEAGUE_IDS.includes(league.primaryId)
                    )
                );
                setLoadedLinks(true);
            } catch (e) {
                console.error(e);
                console.error(
                    'Error fetching matches, falling back to most recent matches data.'
                );
                try {
                    const fallbackJson = await fetchMatchesFallback(date, timezone);
                    setCachedAt(fallbackJson.cache.cachedAt);
                    setLeagues(
                        fallbackJson.leagues.filter((league: LeagueData) =>
                            LEAGUE_IDS.includes(league.primaryId)
                        )
                    );
                    setLoadedLinks(true);
                } catch (e) {
                    console.error(e);
                    console.error('Error fetching fallback matches data.');
                    displayError();
                }
            }
        })();
    }, [displayError]);

    return { leagues, loadedLinks, cachedAt };
};
