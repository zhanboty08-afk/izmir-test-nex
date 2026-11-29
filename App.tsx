import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, SearchX } from 'lucide-react';
import type { SectionId } from './data/menu';
import { useMenuData } from './context/MenuDataContext';
import { useNotepad } from './context/NotepadContext';
import { useRoute } from './hooks/useRoute';
import { sectionDomId, useScrollSpy } from './hooks/useScrollSpy';
import { useLanguage, type Lang } from './i18n/translations';
import {
  buildMenuView,
  createMenuSearchIndex,
  preloadModalImages,
  type FilterValue,
  type MenuGroup,
  type SortValue,
} from './lib/menu';
import { trackMenuOpenOnce } from './services/analyticsService';
import { BrandHeader } from './components/BrandHeader';
import { DishDetailModal } from './components/DishDetailModal';
import { DishRow } from './components/DishRow';
import { FloatingNotepadPill, GuestNotepadSheet } from './components/GuestNotepadSheet';
import { RestaurantProfileModal } from './components/RestaurantProfileModal';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { SectionCarousel } from './components/SectionCarousel';
import { StickyCategoryBar } from './components/StickyCategoryBar';
import { TopBar } from './components/TopBar';
import { BioLandingPage } from './pages/BioLandingPage';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((mod) => ({ default: mod.AdminPage })),
);

const MenuSections = memo(function MenuSections({
  groups,
  lang,
  dishQtyMap,
  onSelectDish,
}: {
  groups: MenuGroup[];
  lang: Lang;
  dishQtyMap: Map<string, number>;
  onSelectDish: (id: string) => void;
}) {
  const { t } = useLanguage();
  let runningRowIndex = 0;

  return (
    <div>
      {groups.map((group) => (
        <section
          key={group.category.id}
          id={sectionDomId(group.category.id)}
          data-category={group.category.id}
          aria-labelledby={`cat-heading-${group.category.id}`}
          className="menu-section mt-8 first:mt-4"
        >
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2
              id={`cat-heading-${group.category.id}`}
              className="text-[20px] leading-[1.2] font-semibold tracking-[-0.022em] text-ink md:text-[22px]"
            >
              {group.category.name[lang]}
            </h2>
            <span className="shrink-0 text-[12px] text-subtle tabular">
              {t.itemsCount(group.dishes.length)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-y-[22px] lg:grid-cols-2 lg:gap-x-10 lg:gap-y-6">
            {group.dishes.map((dish) => {
              const rowIndex = runningRowIndex++;
              return (
                <DishRow
                  key={dish.id}
                  dish={dish}
                  rowIndex={rowIndex}
                  qty={dishQtyMap.get(dish.id) ?? 0}
                  onSelect={onSelectDish}
                />
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
});

function GuestMenuScreen({
  initialSection,
  onConsumedSection,
}: {
  initialSection: SectionId | null;
  onConsumedSection: () => void;
}) {
  const { lang, t } = useLanguage();
  const { settings, categories, dishes, dishMap } = useMenuData();
  const { dishQtyMap, totalCount, notepadOpen, waiterModeOpen } = useNotepad();

  const [activeSection, setActiveSection] = useState<SectionId>(initialSection ?? 'breakfast');

  useEffect(() => {
    if (initialSection) {
      setActiveSection(initialSection);
      onConsumedSection();
    }
  }, [initialSection, onConsumedSection]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterValue>('all');
  const [sort, setSort] = useState<SortValue>('default');
  const [selectedDishId, setSelectedDishId] = useState<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [navHeight, setNavHeight] = useState(60);

  const bottomSentinelRef = useRef<HTMLDivElement>(null);

  // Фиксация открытия QR-меню (1 раз за сессию)
  useEffect(() => {
    trackMenuOpenOnce(lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== '/' ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      if (active && (/^(input|textarea|select)$/i.test(active.tagName) || active.isContentEditable)) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      setSearchOpen(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const fuse = useMemo(() => createMenuSearchIndex(lang, dishes), [lang, dishes]);

  const menu = useMemo(
    () =>
      buildMenuView({
        fuse,
        lang,
        section: activeSection,
        query,
        filter,
        sort,
        dishes,
        categories,
      }),
    [fuse, lang, activeSection, query, filter, sort, dishes, categories],
  );

  // Фоновый прогрев HD-фотографий первых блюд активного раздела
  useEffect(() => {
    const topImages: string[] = [];
    for (const group of menu.groups) {
      for (const dish of group.dishes) {
        if (dish.image) topImages.push(dish.image);
        if (topImages.length >= 8) break;
      }
      if (topImages.length >= 8) break;
    }
    const timer = window.setTimeout(() => {
      preloadModalImages(topImages);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [menu.groups]);

  const visibleCategories = useMemo(
    () => menu.groups.map((group) => group.category),
    [menu.groups],
  );

  const categoryIds = useMemo(
    () => visibleCategories.map((category) => category.id),
    [visibleCategories],
  );

  const { activeId, scrollToCategory } = useScrollSpy({
    ids: categoryIds,
    offset: navHeight,
    bottomSentinel: bottomSentinelRef,
  });

  const selectedDish = useMemo(
    () => (selectedDishId ? (dishMap.get(selectedDishId) ?? null) : null),
    [selectedDishId, dishMap],
  );

  const hasActiveFilters = query.trim().length > 0 || filter !== 'all' || sort !== 'default';
  const anyModalOpen = Boolean(selectedDish) || profileOpen || notepadOpen || waiterModeOpen;

  const handleSelectSection = useCallback(
    (nextSection: SectionId) => {
      setActiveSection(nextSection);
      if (query.trim().length > 0) {
        setQuery('');
      }
      if (filter !== 'all') {
        setFilter('all');
      }
    },
    [query, filter],
  );

  const handleReset = useCallback(() => {
    setQuery('');
    setFilter('all');
    setSort('default');
  }, []);

  const handleToggleSearch = useCallback(() => {
    setSearchOpen((prev) => !prev);
  }, []);

  const handleCloseSearch = useCallback(() => {
    if (!query.trim() && filter === 'all' && sort === 'default') {
      setSearchOpen(false);
    }
  }, [query, filter, sort]);

  const handleOpenDish = useCallback((id: string) => {
    setSelectedDishId(id);
  }, []);

  const handleCloseDish = useCallback(() => {
    setSelectedDishId(null);
  }, []);

  const handleOpenProfile = useCallback(() => {
    setProfileOpen(true);
  }, []);

  const handleCloseProfile = useCallback(() => {
    setProfileOpen(false);
  }, []);

  return (
    <div className="app-canvas flex flex-col text-ink">
      <a href="#menu-content" className="skip-link">
        {t.skipToMenu}
      </a>

      <TopBar
        searchOpen={searchOpen}
        hasActiveFilters={hasActiveFilters}
        onToggleSearch={handleToggleSearch}
        onOpenProfile={handleOpenProfile}
      />

      <BrandHeader onOpenProfile={handleOpenProfile} />

      <SectionCarousel
        activeSection={activeSection}
        dimmed={menu.isGlobalSearch}
        onSelectSection={handleSelectSection}
      />

      <StickyCategoryBar
        categories={visibleCategories}
        activeCategoryId={activeId}
        onSelectCategory={scrollToCategory}
        searchOpen={searchOpen || hasActiveFilters}
        onToggleSearch={handleToggleSearch}
        onCloseSearch={handleCloseSearch}
        query={query}
        onQueryChange={setQuery}
        filter={filter}
        onFilterChange={setFilter}
        sort={sort}
        onSortChange={setSort}
        filterCounts={menu.filterCounts}
        onHeightChange={setNavHeight}
      />

      <main id="menu-content" className="container-app flex-1 pt-2 pb-28">
        <AnimatePresence initial={false}>
          {hasActiveFilters && menu.total > 0 && (
            <motion.div
              key="active-filter-bar"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="mt-2 flex items-center justify-between gap-3 border-b border-hairline pb-3 text-[12.5px] text-muted"
            >
              <span className="tabular">
                {menu.isGlobalSearch ? t.allSectionsSearchHint(menu.total) : t.foundCount(menu.total)}
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="press liquid-glass cursor-pointer rounded-full px-3 py-1 text-[12px] font-medium text-ink"
              >
                {t.reset}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {menu.groups.length === 0 ? (
          <section
            aria-live="polite"
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <span className="liquid-glass grid size-11 place-items-center rounded-full text-muted">
              <SearchX size={18} strokeWidth={1.6} aria-hidden />
            </span>
            <h2 className="mt-4 text-[17px] font-semibold tracking-[-0.02em] text-ink">
              {t.nothingFound}
            </h2>
            <p className="mt-1.5 max-w-[34ch] text-[13px] leading-[1.5] text-muted">
              {t.nothingFoundHint}
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="press mt-5 inline-flex h-9 cursor-pointer items-center rounded-full bg-active-bg px-4 text-[13px] font-semibold text-active-ink"
            >
              {t.resetFilters}
            </button>
          </section>
        ) : (
          <MenuSections
            groups={menu.groups}
            lang={lang}
            dishQtyMap={dishQtyMap}
            onSelectDish={handleOpenDish}
          />
        )}

        <div ref={bottomSentinelRef} aria-hidden className="h-px" />
      </main>

      <footer className="border-t border-hairline">
        <div className="container-app flex flex-col items-center justify-between gap-2 pt-6 pb-[calc(32px+env(safe-area-inset-bottom,0px))] text-center">
          <button
            type="button"
            onClick={handleOpenProfile}
            className="cursor-pointer text-[12px] leading-[1.5] text-subtle transition-colors hover:text-ink"
          >
            {t.footerLine(settings.servicePercent)}
          </button>
        </div>
      </footer>

      <FloatingNotepadPill hidden={anyModalOpen} />

      <ScrollToTopButton hidden={anyModalOpen} notepadVisible={totalCount > 0} />

      <GuestNotepadSheet />

      <DishDetailModal
        dish={selectedDish}
        onClose={handleCloseDish}
        onSelectDish={handleOpenDish}
      />

      <RestaurantProfileModal open={profileOpen} onClose={handleCloseProfile} />
    </div>
  );
}

export function App() {
  const { route, navigate, requestedSection, clearRequestedSection } = useRoute();

  if (route === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="app-canvas grid min-h-[100svh] place-items-center text-ink">
            <Loader2 size={22} className="animate-spin text-muted" />
          </div>
        }
      >
        <AdminPage onBackToMenu={() => navigate('menu')} />
      </Suspense>
    );
  }

  if (route === 'bio') {
    return (
      <BioLandingPage
        onOpenMenu={(section) => navigate('menu', section)}
      />
    );
  }

  return (
    <GuestMenuScreen
      initialSection={requestedSection}
      onConsumedSection={clearRequestedSection}
    />
  );
}
