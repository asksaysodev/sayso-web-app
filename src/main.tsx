import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import './styles/App.css';
import './styles/Colors.css';
import './styles/tokens.css';
import './styles/Skeleton.css';
import * as Sentry from "@sentry/react";
import { sentryConfig } from '@/config/sentry';
import { createPreloadErrorHandler } from '@/utils/preloadErrorHandler';

Sentry.init(sentryConfig);

// After a new deploy, old chunk hashes 404 — reload once to pick up fresh assets.
// sessionStorage flag prevents an infinite loop if the new build is also broken;
// cleared on successful load so future deploys can recover too.
//
// preventDefault() must only be called when a reload is coming. Vite's preload helper
// swallows the error when the event is cancelled, which makes the dynamic import
// *resolve with undefined* rather than reject (SAYSO-APP-9W, see lazyView). On the
// report path we let Vite rethrow so Suspense/error boundaries handle it.
// Events fired after this page started its reload are not reported (SAYSO-APP-E8).
window.addEventListener(
  'vite:preloadError',
  createPreloadErrorHandler({
    storage: sessionStorage,
    reload: () => window.location.reload(),
    report: (error) => Sentry.captureException(error, { tags: { source: 'vite-preload-error' } }),
  }),
);
window.addEventListener('load', () => sessionStorage.removeItem('vite_reload'));

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
