import { IoChevronBack, IoChevronForward } from 'react-icons/io5';
import { formatDayLabel } from 'utils/date';
import './DateNav.css';

export const MAX_DAYS_BACK = 3;

interface DateNavProps {
  offset: number;
  setOffset: (offset: number) => void;
}

const DateNav = ({ offset, setOffset }: DateNavProps) => {
  const canGoBack = offset > -MAX_DAYS_BACK;
  const canGoForward = offset < 0;

  return (
    <nav className="dateNav">
      <button
        className="dateArrow"
        onClick={() => setOffset(offset - 1)}
        disabled={!canGoBack}
        aria-label="Previous day"
      >
        <IoChevronBack />
      </button>
      <h2>{formatDayLabel(offset)}</h2>
      <button
        className="dateArrow"
        onClick={() => setOffset(offset + 1)}
        disabled={!canGoForward}
        aria-label="Next day"
      >
        <IoChevronForward />
      </button>
    </nav>
  );
};

export default DateNav;
