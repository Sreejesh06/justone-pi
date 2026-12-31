import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/fraunces/600.css';
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/500.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles/tokens.css';
import { App } from './App';
import { LandingPage } from './components/LandingPage';
import { shouldShowLanding } from './routes';
import { getCircleRefFromUrl } from './services/piSdk';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {shouldShowLanding(window.location.pathname, getCircleRefFromUrl()) ? <LandingPage /> : <App />}
  </StrictMode>
);
