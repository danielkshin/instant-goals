import logo from 'assets/logo.png';
import './Header.css';

const Header = () => {
  return (
    <header>
      <a href="/">
        <img src={logo} alt="website logo" />
        <span>
          <h1>instant goals</h1>
          <p>goals and highlights on demand</p>
        </span>
      </a>
    </header>
  );
};

export default Header;
