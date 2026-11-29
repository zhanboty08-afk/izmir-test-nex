import { memo } from 'react';
import { Moon, Search, ShieldCheck, SlidersHorizontal, Sun } from 'lucide-react';
import { useMenuData } from '../context/MenuDataContext';
import { useLanguage } from '../i18n/translations';
import { useTheme } from '../hooks/useTheme';
import { LanguageSwitcher } from './LanguageSwitcher';

interface TopBarProps {
  searchOpen: boolean;
  hasActiveFilters: boolean;
  onToggleSearch: () => void;
  onOpenProfile: () => void;
}

export const TopBar = memo(function TopBar({
  searchOpen,
  hasActiveFilters,
  onToggleSearch,
  onOpenProfile,
}: TopBarProps) {
  const { t } = useLanguage();
  const { settings } = useMenuData();
  const { theme, toggleTheme } = useTheme();
  const searchHighlighted = searchOpen || hasActiveFilters;

  return (
    <div className="container-app flex items-center justify-between gap-2 pt-[calc(12px+env(safe-area-inset-top,0px))] pb-2">
      <button
        type="button"
        onClick={onOpenProfile}
        className="press apple-glass-floating liquid-glass-interactive inline-flex h-9 min-w-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold tracking-[0.015em] text-ink tabular sm:px-3.5 sm:text-[12px]"
      >
        <ShieldCheck size={15} strokeWidth={1.75} aria-hidden className="shrink-0 opacity-85" />
        <span className="truncate sm:hidden">QMDB HALAL · {settings.servicePercent}%</span>
        <span className="hidden truncate sm:inline">
          {t.halalServicePill(settings.servicePercent)}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          aria-label={t.toggleSearch}
          aria-expanded={searchOpen}
          onClick={onToggleSearch}
          className={[
            'press inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium',
            searchHighlighted
              ? 'apple-glass-active-pill font-semibold'
              : 'apple-glass-floating liquid-glass-interactive text-ink',
          ].join(' ')}
        >
          <Search size={15} strokeWidth={1.7} aria-hidden />
          <SlidersHorizontal
            size={14}
            strokeWidth={1.7}
            aria-hidden
            className="hidden opacity-75 sm:block"
          />
        </button>

        <button
          type="button"
          aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
          onClick={toggleTheme}
          className="press apple-glass-floating liquid-glass-interactive grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink"
        >
          {theme === 'dark' ? (
            <Sun size={15} strokeWidth={1.7} aria-hidden />
          ) : (
            <Moon size={15} strokeWidth={1.7} aria-hidden />
          )}
        </button>

        <LanguageSwitcher />
      </div>
    </div>
  );
});
