import { LinkData } from 'types';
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
      </div>
    ));
  } else {
    return <p>No highlights found</p>;
  }
};

export default Links;
