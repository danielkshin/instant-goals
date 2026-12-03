import { useEffect, useState } from 'react';
import { Links } from 'components';
import reloadIcon from 'assets/reloadIcon.png';
import { useLinks } from 'hooks/useLinks';
import { MatchData, TeamData } from 'types';
import './Match.css';

const DEFAULT_TEAM_LOGO = 'https://a.espncdn.com/i/teamlogos/soccer/500/default-team-logo-500.png';

const TeamLogo = ({ team, dark }: { team: TeamData; dark: boolean }) => {
  const logo = team.logo || DEFAULT_TEAM_LOGO;
  return (
    <img
      src={dark ? logo.replace('/500/', '/500-dark/') : logo}
      alt={`${team.name} Logo`}
      onError={(e) => {
        if (e.currentTarget.src !== logo) {
          e.currentTarget.src = logo;
        }
      }}
    />
  );
};

interface MatchProps {
  match: MatchData;
  dark: boolean;
  onLinksError: (message: string) => void;
}

const Match = ({ match, dark, onLinksError }: MatchProps) => {
  const [show, setShow] = useState(false);
  const { links, loadingLinks, linksError, loadLinks } = useLinks(match);

  useEffect(() => {
    if (linksError) onLinksError(linksError);
  }, [linksError, onLinksError]);

  const { home, away } = match;

  const showLinks = (): void => {
    if (!show) {
      loadLinks();
    }
    setShow((show) => !show);
  };

  return (
    <div>
      <div
        onClick={() => showLinks()}
        className={!show ? 'match' : 'match active'}
      >
        <TeamLogo team={home} dark={dark} />
        <span className="home">{home.name}</span>
        {match.status.started ? (
          <span className="score">
            <span>{home.score}</span>
            <span>-</span>
            <span>{away.score}</span>
          </span>
        ) : (
          <span>v</span>
        )}
        <span className="away">{away.name}</span>
        <TeamLogo team={away} dark={dark} />
      </div>
      <div className={!show ? 'links' : 'links active'}>
        <button type="button" onClick={loadLinks} className="reload" disabled={loadingLinks}>
          {loadingLinks ? 'Loading links...' : 'Reload Links'}
          {!loadingLinks && <img src={reloadIcon} alt="" width={20} height={20} />}
        </button>
        {(links.length > 0 || !loadingLinks) && (
          <Links links={links} />
        )}
      </div>
    </div>
  );
};

export default Match;
