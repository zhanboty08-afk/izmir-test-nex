import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { prefersReducedMotion } from './useMediaQuery';

export const sectionDomId = (categoryId: string) => `cat-${categoryId}`;

interface ScrollSpyOptions {
  /** Категории в порядке отображения */
  ids: string[];
  /** Высота липкой панели, px */
  offset: number;
  /** Сторож в конце меню: короткая последняя секция не доходит до линии чтения */
  bottomSentinel: RefObject<HTMLElement | null>;
}

/**
 * Scroll-spy на IntersectionObserver без scroll-листенеров.
 *
 * Активной считается секция, пересекающая тонкую «линию чтения» на 24px ниже
 * липкой панели. Клик по вкладке ставит замок: пилюля сразу перелетает к цели,
 * а промежуточные секции во время плавной прокрутки её не дёргают.
 */
export function useScrollSpy({ ids, offset, bottomSentinel }: ScrollSpyOptions) {
  const [activeId, setActiveId] = useState<string | null>(ids[0] ?? null);
  const [viewportHeight, setViewportHeight] = useState(() => window.innerHeight);

  const idsKey = ids.join('|');
  const lockRef = useRef<string | null>(null);
  const lockTokenRef = useRef(0);
  const releaseRef = useRef<(() => void) | null>(null);
  const bandRef = useRef<string | null>(null);
  const atBottomRef = useRef(false);

  useEffect(() => {
    const onResize = () => setViewportHeight(window.innerHeight);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const commit = useCallback(() => {
    if (lockRef.current) return;
    const list = idsKey ? idsKey.split('|') : [];
    if (!list.length) return;
    const next = atBottomRef.current ? list[list.length - 1] : (bandRef.current ?? list[0]);
    setActiveId((prev) => (prev === next ? prev : next));
  }, [idsKey]);

  // Секции, пересекающие линию чтения
  useEffect(() => {
    const list = idsKey ? idsKey.split('|') : [];
    bandRef.current = null;
    if (!list.length) {
      setActiveId(null);
      return;
    }

    const visible = new Set<string>();
    const top = Math.min(Math.round(offset + 24), Math.max(0, viewportHeight - 2));
    const bottom = Math.max(0, viewportHeight - top - 2);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.category;
          if (!id) continue;
          if (entry.isIntersecting) visible.add(id);
          else visible.delete(id);
        }
        bandRef.current = list.find((id) => visible.has(id)) ?? null;
        commit();
      },
      { rootMargin: `-${top}px 0px -${bottom}px 0px`, threshold: 0 },
    );

    for (const id of list) {
      const element = document.getElementById(sectionDomId(id));
      if (element) observer.observe(element);
    }

    // Активная категория могла исчезнуть после фильтрации
    setActiveId((prev) => (prev && list.includes(prev) ? prev : list[0]));

    return () => observer.disconnect();
  }, [idsKey, offset, viewportHeight, commit]);

  // Конец страницы
  useEffect(() => {
    const sentinel = bottomSentinel.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => {
      atBottomRef.current = entry.isIntersecting && window.scrollY > 0;
      commit();
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [bottomSentinel, commit, idsKey]);

  useEffect(() => () => releaseRef.current?.(), []);

  const scrollToCategory = useCallback((id: string) => {
    const element = document.getElementById(sectionDomId(id));
    if (!element) return;

    releaseRef.current?.();
    const token = ++lockTokenRef.current;
    const reduce = prefersReducedMotion();

    lockRef.current = id;
    setActiveId(id);

    let timer = 0;
    const release = () => {
      window.removeEventListener('scrollend', release);
      window.removeEventListener('wheel', release);
      window.removeEventListener('touchstart', release);
      window.clearTimeout(timer);
      if (lockTokenRef.current === token) lockRef.current = null;
      if (releaseRef.current === release) releaseRef.current = null;
    };
    releaseRef.current = release;
    timer = window.setTimeout(release, reduce ? 80 : 1200);
    window.addEventListener('scrollend', release, { once: true });
    window.addEventListener('wheel', release, { passive: true, once: true });
    window.addEventListener('touchstart', release, { passive: true, once: true });

    element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, []);

  return { activeId, scrollToCategory };
}
