import { useEffect, useState } from 'react';
import { getPlayer, parseHighlightQuery, redditEmbedUrl } from 'utils/highlight';
import 'components/Links/Links.css';
import './Highlight.css';

const Highlight = ({ dark }: { dark: boolean }) => {
  const { redditId, url } = parseHighlightQuery(window.location.search);
  const player = url && getPlayer(url);
  const card = redditId && redditEmbedUrl(redditId, dark, !player);
  const [cardHeight, setCardHeight] = useState<number | null>(null);

  // Reddit's embed reports its height, so fit the frame to it.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://embed.reddit.com') return;
      try {
        const { type, data } = JSON.parse(event.data);
        if (type === 'resize.embed') setCardHeight(data);
      } catch {
        // Not a resize message.
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <div className="highlightContainer">
      {card && (
        <iframe
          className="redditCard"
          style={cardHeight ? { height: cardHeight } : undefined}
          src={card}
          title="Reddit post"
          allow="autoplay; fullscreen"
          scrolling="no"
          sandbox="allow-scripts allow-same-origin allow-popups"
        />
      )}
      {player?.type === 'video' ? (
        <video className="highlightPlayer" src={player.src} controls autoPlay muted playsInline />
      ) : player?.type === 'iframe' ? (
        <iframe
          className="highlightPlayer"
          src={player.src}
          title="Highlight"
          allow="autoplay; fullscreen"
          sandbox="allow-scripts allow-same-origin"
        />
      ) : (
        !card && !url && <p>Highlight not found.</p>
      )}
      {url && (
        <a href={url.href} target="_blank" rel="noreferrer" className="link">
          Watch on {url.hostname.replace(/^www\./, '')}
        </a>
      )}
    </div>
  );
};

export default Highlight;
