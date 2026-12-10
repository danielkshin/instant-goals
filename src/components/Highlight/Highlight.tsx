import commentIcon from 'assets/commentIcon.png';
import { getPlayer, parseHighlightQuery } from 'utils/highlight';
import 'components/Links/Links.css';
import './Highlight.css';

const Highlight = () => {
  const { title, redditId, url, ratio } = parseHighlightQuery(window.location.search);
  const player = url && getPlayer(url, redditId);

  return (
    <div className="highlightContainer">
      <h2>{title || 'Highlight'}</h2>
      {player?.type === 'video' ? (
        <video className="highlightPlayer" src={player.src} controls autoPlay muted playsInline />
      ) : player?.type === 'iframe' ? (
        <iframe
          className="highlightPlayer"
          style={ratio ? { aspectRatio: ratio } : undefined}
          src={player.src}
          title={title || 'Highlight'}
          allow="autoplay; fullscreen"
          sandbox="allow-scripts allow-same-origin"
        />
      ) : (
        <p>{url ? 'This highlight can only be watched on its website.' : 'Highlight not found.'}</p>
      )}
      <div className="linkRow">
        {url && (
          <a href={url.href} target="_blank" rel="noreferrer" className="link">
            Open original clip
          </a>
        )}
        {redditId && (
          <a
            href={`https://www.reddit.com/comments/${redditId}`}
            target="_blank"
            rel="noreferrer"
            className="comments"
          >
            <img src={commentIcon} alt="Comments" width={20} height={20} />
          </a>
        )}
      </div>
    </div>
  );
};

export default Highlight;
