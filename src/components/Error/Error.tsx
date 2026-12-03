import { FormEvent, useState } from 'react';
import { Links } from 'components';
import searchIcon from 'assets/searchIcon.png';
import { searchLinks } from 'services/linkService';
import { LinkData } from 'types';
import './Error.css';

const Error = () => {
  const [query, setQuery] = useState('');
  const [links, setLinks] = useState<LinkData[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (!query.trim() || loading) return;
    setLoading(true);
    setSearchError(false);
    try {
      setLinks(await searchLinks(query.trim()));
    } catch (error) {
      console.error(error);
      setSearchError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="errorContainer">
      <div className="errorMessage">
        <h2>Matches unavailable</h2>
        <p>The list of matches for today could not be loaded.</p>
      </div>
      <form className="search" onSubmit={search}>
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search for highlights"
        />
        <button type="submit" disabled={loading}>
          <img src={searchIcon} alt="Search" width={20} height={20} />
        </button>
      </form>
      {loading ? (
        <div className="links active">
          <p>Searching...</p>
        </div>
      ) : searchError ? (
        <p>Search failed. Please retry.</p>
      ) : (
        links && (
          <div className="links active">
            <Links links={links} />
          </div>
        )
      )}
    </div>
  );
};

export default Error;
