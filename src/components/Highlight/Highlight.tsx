import { getPlayer, parseHighlightQuery } from 'utils/highlight';
import './Highlight.css';

const Highlight = () => {
  const { title, redditId, url, ratio } = parseHighlightQuery(window.location.search);
  const player = url && getPlayer(url, redditId);

  return (
    <div className="highlightContainer">
      <h2>{title || 'Highlight'}</h2>
      {player?.type === 'video' ? (
        <video className="highlightPlayer" src={player.src} controls playsInline />
      ) : player?.type === 'iframe' ? (
        <iframe
          className="highlightPlayer"
          style={ratio ? { aspectRatio: ratio } : undefined}
          src={player.src}
          title={title || 'Highlight'}
          allow="fullscreen"
          sandbox="allow-scripts allow-same-origin"
        />
      ) : (
        <p>{url ? 'This highlight can only be watched on its website.' : 'Highlight not found.'}</p>
      )}
    </div>
  );
};

export default Highlight;
