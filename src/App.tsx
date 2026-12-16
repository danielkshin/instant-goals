import { flushSync } from 'react-dom';
import useLocalStorage from 'use-local-storage';
import 'App.css';
import { Header, ThemeButton, Matches, Footer, Highlight } from 'components';

const isHighlightPage = window.location.pathname.replace(/\/+$/, '') === '/highlight';

const App = () => {
  const [dark, setDark] = useLocalStorage('dark', false);

  const changeTheme = () => {
    if (!('startViewTransition' in document)) {
      setDark(!dark);
      return;
    }
    const root = document.documentElement;
    root.classList.add('themeChange');
    document
      .startViewTransition(() => flushSync(() => setDark(!dark)))
      .finished.finally(() => root.classList.remove('themeChange'));
  };

  return (
    <div className="App" data-theme={dark ? 'dark' : 'light'}>
      <Header />
      <ThemeButton dark={dark} changeTheme={changeTheme} />
      {isHighlightPage ? (
        <Highlight dark={dark} />
      ) : (
        <Matches />
      )}
      <Footer />
    </div>
  );
};

export default App;
