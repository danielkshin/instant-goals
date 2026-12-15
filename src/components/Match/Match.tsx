import { useEffect, useState } from 'react';
import { Links } from 'components';
import reloadIcon from 'assets/reloadIcon.png';
import { useLinks } from 'hooks/useLinks';
import { MatchData, TeamData } from 'types';
import './Match.css';

const TeamName = ({ team }: { team: TeamData }) => (
  <>
    <span className="fullName">{team.name}</span>
    <span className="shortName">{team.shortName?.trim() || team.name}</span>
  </>
);

const DEFAULT_TEAM_LOGO = 'https://a.espncdn.com/i/teamlogos/soccer/500/default-team-logo-500.png';

const TeamLogo = ({ team }: { team: TeamData }) => {
  const logo = team.logo || DEFAULT_TEAM_LOGO;
  return (
    <>
      <img className="logoLight" src={logo} alt={`${team.name} Logo`} />
      <img
        className="logoDark"
        src={logo.replace('/500/', '/500-dark/')}
        alt={`${team.name} Logo`}
        onError={(e) => {
          if (e.currentTarget.src !== logo) {
            e.currentTarget.src = logo;
          }
        }}
      />
    </>
  );
};

interface MatchProps {
  match: MatchData;
  onLinksError: (message: string) => void;
}

const Match = ({ match, onLinksError }: MatchProps) => {
  const [show, setShow] = useState(false);
  const { links, loadingLinks, linksError, loadLinks } = useLinks(match);

  useEffect(() => {
    if (linksError) onLinksError(linksError);
  }, [linksError, onLinksError]);

  const { home, away } = match;
  const { started } = match.status;
  const kickoff = new Date(match.status.utcTime).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  const showLinks = (): void => {
    if (!show) {
      loadLinks();
    }
    setShow((show) => !show);
  };

  return (
    <div>
      <div
        onClick={started ? showLinks : undefined}
        className={!show ? 'match' : 'match active'}
      >
        <TeamLogo team={home} />
        <span className="home"><TeamName team={home} /></span>
        {started ? (
          <span className="score">
            <span>{home.score}</span>
            <span>-</span>
            <span>{away.score}</span>
          </span>
        ) : (
          <span>{match.status.ended ? 'x' : kickoff}</span>
        )}
        <span className="away"><TeamName team={away} /></span>
        <TeamLogo team={away} />
      </div>
      <div className={!show ? 'links' : 'links active'}>
        <button type="button" onClick={loadLinks} className="reload" disabled={loadingLinks}>
          {loadingLinks ? 'Loading highlights...' : 'Refresh highlights'}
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
