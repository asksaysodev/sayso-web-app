type PreloadErrorEvent = Event & { payload?: unknown };

interface PreloadErrorDeps {
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  reload: () => void;
  report: (error: unknown) => void;
}

/**
 * Handles Vite's `vite:preloadError`: after a deploy, old chunk hashes 404, so reload once to pick
 * up fresh assets. The sessionStorage flag stops an infinite loop if the new build is also broken
 * (main.tsx clears it on a successful load).
 *
 * One stale import can fire several events in the same page: Vite dispatches one per failed CSS
 * preload and one more when the module itself fails. Once this page has started the reload, the
 * later events are part of the same failure, so they are cancelled and not reported. Otherwise they
 * would read the flag we just set as "the reload already failed" (SAYSO-APP-E8).
 *
 * preventDefault() is only called when a reload is coming. Cancelling makes Vite resolve the import
 * with undefined (see lazyView); on the report path we let Vite rethrow so error boundaries handle it.
 */
export function createPreloadErrorHandler({ storage, reload, report }: PreloadErrorDeps) {
  let reloading = false;
  return (event: PreloadErrorEvent) => {
    if (reloading) {
      event.preventDefault();
      return;
    }
    if (!storage.getItem('vite_reload')) {
      storage.setItem('vite_reload', '1');
      reloading = true;
      event.preventDefault();
      reload();
      return;
    }
    // Reload already tried and the chunk still failed: the deploy is genuinely broken.
    report(event.payload ?? event);
  };
}
