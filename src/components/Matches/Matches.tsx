import { useCallback, useEffect, useState } from 'react';
import { DateNav, Error, Match } from 'components';
import { useMatches } from 'hooks/useMatches';
import './Matches.css';

const Matches = () => {
  const [dayOffset, setDayOffset] = useState(0);
  const { leagues, loadedLinks, error } = useMatches(dayOffset);
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const showLinksError = useCallback((message: string) => setToast({ message }), []);

  useEffect(() => {
    if (!toast) return;
    setToastVisible(true);
    const fadeTimeout = window.setTimeout(() => setToastVisible(false), 2500);
    const clearTimeout = window.setTimeout(() => setToast(null), 2750);
    return () => {
      window.clearTimeout(fadeTimeout);
      window.clearTimeout(clearTimeout);
    };
  }, [toast]);

  return (
    <div className="matches">
      <DateNav offset={dayOffset} setOffset={setDayOffset} />
      {error ? (
        <Error key={dayOffset} />
      ) : leagues.length > 0 ? (
        leagues.map((league) => (
          <div className="leagueContainer" key={league.primaryId + league.name}>
            <div className="league">
              <img
                className="logoLight"
                src={`https://images.fotmob.com/image_resources/logo/leaguelogo/${league.primaryId}.png`}
                alt={`${league.name} Logo`}
              />
              <img
                className="logoDark"
                src={`https://images.fotmob.com/image_resources/logo/leaguelogo/dark/${league.primaryId}.png`}
                alt={`${league.name} Logo`}
              />
              <h2>{league.name}</h2>
            </div>
            {league.matches.map((match) => (
              <Match match={match} onLinksError={showLinksError} key={match.id} />
            ))}
          </div>
        ))
      ) : !loadedLinks ? (
        <p>Loading leagues and matches...</p>
      ) : (
        <p>No matches available</p>
      )}
      <div className={`linksToast${toastVisible ? ' visible' : ''}`} role="status" aria-live="polite" aria-atomic="true">
        {toast?.message}
      </div>
    </div>
  );
};

export default Matches;
