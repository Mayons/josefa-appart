import { useCallback, useEffect, useState } from 'react';
import { config } from '../config/env';
import type { PublicSite } from '../domain/types';
import { visibleSite } from '../lib/visibility';
import { propertyApi, type PropertyApi } from '../services/property-api';

type SiteState = { status: 'loading' } | { status: 'error'; retry: () => void } | { status: 'ready'; site: PublicSite };

/** Loads the public site once and exposes it already filtered by what visitors may see. */
export function useSiteLoader(api: PropertyApi = propertyApi, showPlaceholders = config.showPlaceholders) {
  const [state, setState] = useState<SiteState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    api.getSite().then(
      (site) => !cancelled && setState({ status: 'ready', site: visibleSite(site, showPlaceholders) }),
      () => !cancelled && setState({ status: 'error', retry }),
    );
    return () => {
      cancelled = true;
    };
  }, [api, showPlaceholders, attempt, retry]);

  return state;
}
