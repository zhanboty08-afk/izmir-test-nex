import { useCallback, useEffect, useState } from 'react';
import type { SectionId } from '../data/menu';

export type AppRoute = 'bio' | 'menu' | 'admin';

function detectCurrentRoute(): AppRoute {
  if (typeof window === 'undefined') return 'menu';
  const pathname = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);

  if (
    pathname === '/admin' ||
    pathname.endsWith('/admin') ||
    hash === '#admin' ||
    hash === '#/admin' ||
    params.get('admin') === '1'
  ) {
    return 'admin';
  }

  // Отдельная страница визитки / мультиссылки (/bio или /links)
  if (
    pathname === '/bio' ||
    pathname.endsWith('/bio') ||
    pathname === '/links' ||
    pathname.endsWith('/links') ||
    hash === '#bio' ||
    hash === '#/bio'
  ) {
    return 'bio';
  }

  return 'menu';
}

export function useRoute() {
  const [route, setRoute] = useState<AppRoute>(detectCurrentRoute);
  const [requestedSection, setRequestedSection] = useState<SectionId | null>(null);

  useEffect(() => {
    const sync = () => setRoute(detectCurrentRoute());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  const navigate = useCallback((target: AppRoute, section?: SectionId) => {
    const url = new URL(window.location.href);
    url.searchParams.delete('admin');
    url.hash = '';

    if (target === 'admin') {
      url.pathname = '/admin';
    } else if (target === 'bio') {
      url.searchParams.delete('table');
      url.pathname = '/bio';
    } else {
      url.pathname = '/';
    }

    if (section) {
      setRequestedSection(section);
    }

    window.history.pushState({}, '', url.toString());
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const clearRequestedSection = useCallback(() => {
    setRequestedSection(null);
  }, []);

  return { route, navigate, requestedSection, clearRequestedSection };
}
