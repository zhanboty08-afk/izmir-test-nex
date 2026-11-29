import { memo } from 'react';
import { ChevronRight } from 'lucide-react';
import { useMenuData } from '../context/MenuDataContext';
import { useLanguage } from '../i18n/translations';

interface BrandHeaderProps {
  onOpenProfile: () => void;
}

export const BrandHeader = memo(function BrandHeader({ onOpenProfile }: BrandHeaderProps) {
  const { lang, t } = useLanguage();
  const { settings } = useMenuData();

  return (
    <header className="container-app pt-2 pb-3.5">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          aria-label={t.aboutRestaurantBtn}
          onClick={onOpenProfile}
          className="press apple-glass-emblem liquid-glass-interactive grid size-[54px] shrink-0 cursor-pointer place-items-center rounded-full text-ink md:size-[58px]"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden
          >
            <path
              d="M17.5 6.2A8.5 8.5 0 1 0 22.8 18a6.8 6.8 0 1 1-5.3-11.8Z"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M19.5 10.5v7M17.8 10.5h3.4M17.8 17.5h3.4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h1 className="text-[23px] leading-[1.08] font-semibold tracking-[-0.028em] text-ink md:text-[26px]">
              <button
                type="button"
                onClick={onOpenProfile}
                className="press cursor-pointer text-left transition-opacity hover:opacity-80"
              >
                {settings.name}
              </button>
            </h1>

            <button
              type="button"
              onClick={onOpenProfile}
              className="press apple-glass-floating liquid-glass-interactive inline-flex h-6 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium text-ink/90"
            >
              <span>{t.aboutRestaurantBtn}</span>
              <ChevronRight size={13} strokeWidth={1.8} aria-hidden />
            </button>
          </div>

          <p className="mt-1 truncate text-[12.5px] text-muted">
            {settings.tagline[lang] || t.brandSubtitle}
          </p>
        </div>
      </div>
    </header>
  );
});
