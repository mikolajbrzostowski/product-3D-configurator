import { useEffect, useState } from 'react';
import { ConfiguratorPage } from './ConfiguratorPage';
import { CustomUiPage } from './CustomUiPage';

type Route = 'configurator' | 'custom';

function currentRoute(): Route {
  return window.location.hash === '#/custom' ? 'custom' : 'configurator';
}

export function App() {
  const [route, setRoute] = useState<Route>(currentRoute);
  useEffect(() => {
    const onHash = () => setRoute(currentRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return (
    <div className="app">
      <header className="app__header">
        <a className="app__brand" href="#/">
          <span className="app__logo" aria-hidden="true" />
          Product Configurator
          <span className="app__tag">playground</span>
        </a>
        <nav className="app__nav" aria-label="Demos">
          <a href="#/" aria-current={route === 'configurator' ? 'page' : undefined}>
            Configurator
          </a>
          <a href="#/custom" aria-current={route === 'custom' ? 'page' : undefined}>
            Custom UI
          </a>
        </nav>
      </header>
      <main className="app__main">{route === 'configurator' ? <ConfiguratorPage /> : <CustomUiPage />}</main>
    </div>
  );
}
