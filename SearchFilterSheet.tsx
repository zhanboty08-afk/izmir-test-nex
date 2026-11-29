import { useEffect, useRef } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpDown, Check, Search, X } from 'lucide-react';
import { useLanguage } from '../i18n/translations';
import {
  FILTER_KEYS,
  SORT_KEYS,
  type FilterValue,
  type SortValue,
} from '../lib/menu';
import { ChiliIcon } from './SpicyBadge';

interface SearchFilterSheetProps {
  open: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  filter: FilterValue;
  onFilterChange: (value: FilterValue) => void;
  sort: SortValue;
  onSortChange: (value: SortValue) => void;
  filterCounts: Record<FilterValue, number>;
  onClose: () => void;
}

export function SearchFilterSheet({
  open,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  filterCounts,
  onClose,
}: SearchFilterSheetProps) {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  const filterLabels: Record<FilterValue, string> = {
    all: t.filters.all,
    spicy: t.filters.spicy,
    nonSpicy: t.filters.nonSpicy,
  };

  const sortLabels: Record<SortValue, string> = {
    default: t.sorts.default,
    'price-asc': t.sorts.priceAsc,
    'price-desc': t.sorts.priceDesc,
  };

  const sortActive = sort !== 'default';

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="search-filter-panel"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="pt-2.5"
        >
          <div className="flex items-center gap-2">
            {/* Поле поиска fuse.js */}
            <div
              role="search"
              className="liquid-glass flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-full pr-2 pl-3.5 transition-colors focus-within:border-hairline-strong"
            >
              <Search size={16} strokeWidth={1.6} aria-hidden className="shrink-0 text-muted" />
              <input
                ref={inputRef}
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                maxLength={60}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchAria}
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.preventDefault();
                    if (query) onQueryChange('');
                    else onClose();
                  } else if (event.key === 'Enter') {
                    event.currentTarget.blur();
                  }
                }}
                className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-subtle"
              />
              {query && (
                <button
                  type="button"
                  aria-label={t.clearSearch}
                  onClick={() => {
                    onQueryChange('');
                    inputRef.current?.focus();
                  }}
                  className="press hit-area grid size-6 shrink-0 cursor-pointer place-items-center rounded-full bg-hairline-strong text-ink"
                >
                  <X size={13} strokeWidth={2.2} aria-hidden />
                </button>
              )}
            </div>

            {/* Dropdown сортировки по цене */}
            <DropdownMenu.Root modal={false}>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  aria-label={`${t.sortLabel}: ${sortLabels[sort]}`}
                  className={[
                    'press inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium',
                    sortActive
                      ? 'apple-glass-active-pill font-semibold'
                      : 'liquid-glass liquid-glass-interactive text-ink',
                  ].join(' ')}
                >
                  <ArrowUpDown size={15} strokeWidth={1.7} aria-hidden />
                  <span className="hidden sm:inline">{sortLabels[sort]}</span>
                </button>
              </DropdownMenu.Trigger>

              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  collisionPadding={14}
                  className="dd-content apple-glass-popover z-50 min-w-[212px] rounded-[20px] p-1.5 text-ink outline-none"
                >
                  <DropdownMenu.Label className="px-3 pt-1 pb-1.5 text-[11px] font-medium text-subtle">
                    {t.sortLabel}
                  </DropdownMenu.Label>
                  <DropdownMenu.RadioGroup
                    value={sort}
                    onValueChange={(next) => onSortChange(next as SortValue)}
                  >
                    {SORT_KEYS.map((key) => {
                      const checked = key === sort;
                      return (
                        <DropdownMenu.RadioItem
                          key={key}
                          value={key}
                          className={[
                            'flex h-9 cursor-pointer items-center justify-between gap-3 rounded-[13px] px-3 text-[13px] outline-none transition-colors select-none',
                            checked
                              ? 'apple-glass-active-pill font-semibold'
                              : 'dropdown-item-highlight text-ink/90',
                          ].join(' ')}
                        >
                          <span>{sortLabels[key]}</span>
                          <span className="grid size-4 place-items-center">
                            <DropdownMenu.ItemIndicator>
                              <Check size={14} strokeWidth={2.2} aria-hidden />
                            </DropdownMenu.ItemIndicator>
                          </span>
                        </DropdownMenu.RadioItem>
                      );
                    })}
                  </DropdownMenu.RadioGroup>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>

          {/* Быстрые пилюли фильтрации по остроте */}
          <div className="scrollbar-none -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
            {FILTER_KEYS.map((key) => {
              const active = filter === key;
              const isSpicyPill = key === 'spicy';
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onFilterChange(active && key !== 'all' ? 'all' : key)}
                  className={[
                    'press inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium whitespace-nowrap',
                    isSpicyPill && active
                      ? 'border border-spicy-border bg-spicy-bg font-semibold text-spicy'
                      : active
                        ? 'apple-glass-active-pill font-semibold'
                        : 'liquid-glass liquid-glass-interactive text-ink/85',
                  ].join(' ')}
                >
                  {isSpicyPill && (
                    <ChiliIcon size={12} className="shrink-0 text-spicy" />
                  )}
                  <span>{filterLabels[key]}</span>
                  <span
                    className={[
                      'text-[11px] tabular',
                      isSpicyPill && active
                        ? 'opacity-80'
                        : active
                          ? 'opacity-65'
                          : 'text-subtle',
                    ].join(' ')}
                  >
                    {filterCounts[key]}
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
