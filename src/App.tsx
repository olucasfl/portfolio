import { lazy, Suspense, useCallback, useState, Component, type ReactNode } from 'react';
import { I18nProvider, useI18n } from './i18n';
import { useMotion } from './useMotion';
import Cursor from './components/Cursor';
import Preloader from './components/Preloader';
import Nav from './components/Nav';
import Hero from './components/Hero';
import About from './components/About';
import Stack from './components/Stack';
import Projects from './components/Projects';
import Journey from './components/Journey';
import Contact from './components/Contact';

const Scene = lazy(() => import('./components/Scene'));

/** Sem WebGL o site continua inteiro, só sem o 3D. */
class SceneGuard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? <div className="scene fallback" /> : this.props.children; }
}

function Page() {
  const { lang } = useI18n();
  const [sceneReady, setSceneReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const [layout, setLayout] = useState(0);
  const ready = useCallback(() => setSceneReady(true), []);
  useMotion([lang, layout]);

  return (
    <div className={entered ? 'app entered' : 'app'}>
      <Preloader sceneReady={sceneReady} onDone={() => setEntered(true)} />
      <SceneGuard onFail={ready}>
        <Suspense fallback={null}><Scene onReady={ready} /></Suspense>
      </SceneGuard>
      <Nav />
      <main>
        <Hero />
        <About />
        <Stack />
        <Projects onChange={() => setLayout((n) => n + 1)} />
        <Journey />
        <Contact />
      </main>
      <button type="button" className="focus-close" aria-label={lang === 'pt' ? 'Fechar' : 'Close'} onClick={() => dispatchEvent(new Event('closefocus'))}>×</button>
      <Cursor />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <Page />
    </I18nProvider>
  );
}
