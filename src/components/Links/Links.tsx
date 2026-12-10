import { LinkData } from 'types';
import commentIcon from 'assets/commentIcon.png';
import { highlightPath } from 'utils/highlight';
import './Links.css';

interface LinksProps {
  links: LinkData[];
}

const Links = (props: LinksProps) => {
  const links = props.links;
  if (links.length > 0) {
    return links.map((link) => (
      <div className="linkRow" key={link.url}>
        <a
          href={highlightPath(link)}
          target="_blank"
          rel="noreferrer"
          className="link"
        >
          {link.title}
        </a>
        <a
          href={'https://www.reddit.com' + link.permalink}
          target="_blank"
          rel="noreferrer"
          className="comments"
          key={link.permalink}
        >
          <img src={commentIcon} alt="Comments" width={20} height={20} />
        </a>
      </div>
    ));
  } else {
    return <p>Links not found</p>;
  }
};

export default Links;
