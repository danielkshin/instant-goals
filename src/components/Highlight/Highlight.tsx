import { useEffect, useState } from 'react';
import commentIcon from 'assets/commentIcon.png';
import { getPlayer, parseHighlightQuery } from 'utils/highlight';
import 'components/Links/Links.css';
import './Highlight.css';

const Highlight = ({ dark }: { dark: boolean }) => {
  const { title, redditId, url } = parseHighlightQuery(window.location.search);
  const player = url && getPlayer(url, redditId, dark);
  const isReddit = player?.type === 'iframe' && player.src.startsWith('https://embed.reddit.com/');
  const [frameHeight, setFrameHeight] = useState<number | null>(null);

  // Reddit's embed reports its height, so fit the frame to it.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://embed.reddit.com') return;
      try {
        const { type, data } = JSON.parse(event.data);
        if (type === 'resize.embed') setFrameHeight(data);
      } catch {
        // Not a resize message.
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <div className="highlightContainer">
      {!isReddit && <h2>{title || 'Highlight'}</h2>}
      {player?.type === 'video' ? (
        <video className="highlightPlayer" src={player.src} controls autoPlay muted playsInline />
      ) : player?.type === 'iframe' ? (
        <iframe
          className="highlightPlayer"
          style={frameHeight ? { height: frameHeight } : undefined}
          src={player.src}
          title={title || 'Highlight'}
          allow="autoplay; fullscreen"
          scrolling={isReddit ? 'no' : undefined}
          sandbox="allow-scripts allow-same-origin"
        />
      ) : (
        <p>{url ? 'This highlight can only be watched on its website.' : 'Highlight not found.'}</p>
      )}
      {!isReddit && (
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
      )}
    </div>
  );
};

export default Highlight;
