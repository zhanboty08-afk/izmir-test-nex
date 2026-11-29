import { memo, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { Search } from 'lucide-react';
import type { Category } from '../data/menu';
import { useLanguage } from '../i18n/translations';
import { sectionDomId } from '../hooks/useScrollSpy';
import type { FilterValue, SortValue } from '../lib/menu';
import { SearchFilterSheet } from './SearchFilterSheet';

interface StickyCategoryBarProps {
  categories: Category[];
  activeCategoryId: string | null;
  onSelectCategory: (id: string) => void;
  searchOpen: boolean;
  onToggleSearch: () => void;
  onCloseSearch: () => void;
  query: string;
  onQueryChange: (value: string) => void;
  filter: FilterValue;
  onFilterChange: (value: FilterValue) => void;
  sort: SortValue;
  onSortChange: (value: SortValue) => void;
  filterCounts: Record<FilterValue, number>;
  onHeightChange: (height: number) => void;
}

export const StickyCategoryBar = memo(function StickyCategoryBar({
  categories,
  activeCategoryId,
  onSelectCategory,
  searchOpen,
  onToggleSearch,
  onCloseSearch,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  filterCounts,
  onHeightChange,
}: StickyCategoryBarProps) {
  const { lang, t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const navRef = useRef<HTMLElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const observer = new ResizeObserver(() => {
      const topInset = Number.parseFloat(getComputedStyle(nav).top) || 0;
      const height = Math.round(nav.getBoundingClientRect().height + topInset);
      document.documentElement.style.setProperty('--nav-h', `${height}px`);
      onHeightChange(height);
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, [onHeightChange]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setStuck(!entry.isIntersecting);
      },
      { rootMargin: '-8px 0px 0px 0px', threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || !activeCategoryId) return;
    const pill = rail.querySelector<HTMLElement>(`[data-cat-pill="${activeCategoryId}"]`);
    if (!pill) return;
    const max = rail.scrollWidth - rail.clientWidth;
    if (max <= 0) return;
    const target = pill.offsetLeft - (rail.clientWidth - pill.offsetWidth) / 2;
    rail.scrollTo({
      left: Math.max(0, Math.min(max, target)),
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }, [activeCategoryId, reduceMotion, categories.length, lang]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = rail.scrollWidth - rail.clientWidth;
      rail.dataset.atStart = String(rail.scrollLeft <= 2);
      rail.dataset.atEnd = String(rail.scrollLeft >= max - 2);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    rail.addEventListener('scroll', onScroll, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(rail);
    if (rail.firstElementChild) ro.observe(rail.firstElementChild);
    return () => {
      rail.removeEventListener('scroll', onScroll);
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [categories.length, lang]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const pills = Array.from(
      railRef.current?.querySelectorAll<HTMLElement>('[data-cat-pill]') ?? [],
    );
    const index = pills.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    const next =
      event.key === 'ArrowRight'
        ? index + 1
        : event.key === 'ArrowLeft'
          ? index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? pills.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    pills[(next + pills.length) % pills.length]?.focus();
  };

  const hasActiveControls = query.trim().length > 0 || filter !== 'all' || sort !== 'default';
  const glassDockActive = stuck || searchOpen;
  const showDockedSearchOrb = stuck && !searchOpen;

  return (
    <>
      {/* Плавное верхнее затемнение под челкой/статус-баром — меняется только GPU opacity */}
      <div
        aria-hidden
        className={[
          'pointer-events-none fixed inset-x-0 top-0 z-20 h-[calc(20px+env(safe-area-inset-top,0px))] bg-gradient-to-b from-canvas/85 via-canvas/45 to-transparent transition-opacity duration-300 ease-out',
          stuck ? 'opacity-100' : 'opacity-0',
        ].join(' ')}
      />
      <div ref={sentinelRef} aria-hidden className="h-px" />

      <nav
        ref={navRef}
        data-stuck={stuck}
        aria-label="Подкатегории меню"
        className="apple-floating-nav-shell sticky top-[calc(8px+env(safe-area-inset-top,0px))] z-30 py-1"
      >
        <div className="container-app">
          <div
            data-glass={glassDockActive}
            className="apple-glass-dock px-1.5 py-1.5 sm:px-2"
          >
            {/* Постоянный GPU-слой усиленного стекла (анимируется только opacity, без reflow) */}
            <div aria-hidden className="apple-glass-dock__elevated" />

            <div className="relative z-10">
              <div className="relative flex items-center">
                {categories.length > 0 && (
                  <LayoutGroup id="subcategory-pills">
                    <div
                      ref={railRef}
                      data-search-orb={showDockedSearchOrb}
                      onKeyDown={handleKeyDown}
                      className="carousel-fade scrollbar-none min-w-0 flex-1 overflow-x-auto"
                    >
                      <ul className="flex w-max items-center gap-1.5 py-0.5 pr-16">
                        {categories.map((category) => {
                          const active = category.id === activeCategoryId;
                          return (
                            <li key={category.id}>
                              <a
                                href={`#${sectionDomId(category.id)}`}
                                data-cat-pill={category.id}
                                aria-current={active ? 'location' : undefined}
                                onClick={(event) => {
                                  event.preventDefault();
                                  onSelectCategory(category.id);
                                }}
                                className={[
                                  'press relative flex h-9 items-center rounded-full px-4 text-[13.5px] whitespace-nowrap select-none',
                                  active
                                    ? 'font-semibold text-active-ink'
                                    : 'dock-pill-idle font-medium text-ink/85',
                                ].join(' ')}
                              >
                                {!active && <span aria-hidden className="dock-pill-shell" />}
                                {active && (
                                  <motion.span
                                    layoutId="active-category-pill"
                                    aria-hidden
                                    transition={
                                      reduceMotion
                                        ? { duration: 0 }
                                        : { type: 'spring', stiffness: 420, damping: 36 }
                                    }
                                    className="apple-glass-active-pill absolute inset-0 rounded-full"
                                  />
                                )}
                                <span className="relative z-10">{category.name[lang]}</span>
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </LayoutGroup>
                )}

                {/* Стеклянная кнопка поиска появляется плавно по GPU (opacity + scale) без скачка ширины */}
                <button
                  type="button"
                  aria-label={t.toggleSearch}
                  aria-hidden={!showDockedSearchOrb}
                  tabIndex={showDockedSearchOrb ? 0 : -1}
                  onClick={onToggleSearch}
                  className={[
                    'absolute right-0.5 z-20 grid size-9 shrink-0 cursor-pointer place-items-center rounded-full transition-[opacity,transform,background-color,border-color] duration-200 ease-out active:scale-95',
                    showDockedSearchOrb
                      ? 'pointer-events-auto scale-100 opacity-100'
                      : 'pointer-events-none scale-75 opacity-0',
                    hasActiveControls
                      ? 'apple-glass-active-pill'
                      : 'liquid-glass liquid-glass-interactive text-ink',
                  ].join(' ')}
                >
                  <Search size={15} strokeWidth={1.85} aria-hidden />
                </button>
              </div>

              <SearchFilterSheet
                open={searchOpen}
                query={query}
                onQueryChange={onQueryChange}
                filter={filter}
                onFilterChange={onFilterChange}
                sort={sort}
                onSortChange={onSortChange}
                filterCounts={filterCounts}
                onClose={onCloseSearch}
              />
            </div>
          </div>
        </div>
      </nav>
    </>
  );
});
