import { memo, useMemo, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Gift,
  MapPin,
  MessageCircle,
  Moon,
  ShieldCheck,
  Sun,
  UtensilsCrossed,
} from 'lucide-react';
import type { SectionId } from '../data/menu';
import { useMenuData } from '../context/MenuDataContext';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../i18n/translations';
import { imageUrl, sanitizeHttpUrl } from '../lib/menu';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

interface BioLandingPageProps {
  onOpenMenu: (section?: SectionId) => void;
}

function formatKzPhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (digits.length === 11 && digits.startsWith('7')) {
    return `+7 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
  }
  return raw;
}

const POPULAR_SLIDE_CONFIG: {
  id: 'breakfast' | 'doner' | 'oriental' | 'desserts';
  section: SectionId;
  image: string;
}[] = [
  { id: 'breakfast', section: 'breakfast', image: '1504754524776-8f4f37790ca0' },
  { id: 'doner', section: 'doner-combos', image: '1555939594-58d7cb561ad1' },
  { id: 'oriental', section: 'main-oriental', image: '1600891964092-4316c288032e' },
  { id: 'desserts', section: 'desserts', image: '1519676867240-f03562e64548' },
];

export const BioLandingPage = memo(function BioLandingPage({ onOpenMenu }: BioLandingPageProps) {
  const { lang, t } = useLanguage();
  const { settings, dishes } = useMenuData();
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();

  const bio = settings.bio;
  const branches = bio.branches;
  const [activeBranchIdx, setActiveBranchIdx] = useState(0);

  const activeBranch = branches[activeBranchIdx] ?? branches[0] ?? null;

  const bullets = useMemo(
    () =>
      (bio.heroBullets[lang] || '')
        .split(/\n+/)
        .map((line) => line.replace(/^[\s◦•-]+/, '').trim())
        .filter(Boolean),
    [bio.heroBullets, lang],
  );

  const heroSrc = bio.heroImage ? imageUrl(bio.heroImage, 960, 0.62) : '';
  const birthdaySrc = bio.birthdayImage ? imageUrl(bio.birthdayImage, 960, 0.62) : '';
  const safeInstagramUrl = sanitizeHttpUrl(settings.instagramUrl);

  const activeWhatsappHref = useMemo(() => {
    const phone = (activeBranch?.whatsappPhone || settings.whatsappPhone).replace(/[^\d]/g, '');
    if (!phone) return null;
    return `https://wa.me/${phone}?text=${encodeURIComponent(
      t.touchpoints.whatsappMessage(settings.name),
    )}`;
  }, [activeBranch, settings.whatsappPhone, settings.name, t.touchpoints]);

  const activeTwogisHref = sanitizeHttpUrl(activeBranch?.twogisUrl);
  const deliveryLinks = useMemo(() => {
    if (!activeBranch) return [];
    const list: { key: string; label: string; href: string }[] = [];
    const yandex = sanitizeHttpUrl(activeBranch.yandexUrl);
    const glovo = sanitizeHttpUrl(activeBranch.glovoUrl);
    const wolt = sanitizeHttpUrl(activeBranch.woltUrl);
    if (yandex) list.push({ key: 'yandex', label: 'Яндекс Еда', href: yandex });
    if (glovo) list.push({ key: 'glovo', label: 'Glovo', href: glovo });
    if (wolt) list.push({ key: 'wolt', label: 'Wolt', href: wolt });
    return list;
  }, [activeBranch]);

  return (
    <div className="app-canvas min-h-[100svh] text-ink">
      {/* Верхняя компактная панель управления */}
      <div className="mx-auto flex w-full max-w-[500px] items-center justify-between gap-2 px-4 pt-[calc(12px+env(safe-area-inset-top,0px))] pb-2">
        <span className="liquid-glass inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold tracking-[0.015em] text-ink tabular">
          <ShieldCheck size={14} strokeWidth={1.8} aria-hidden className="shrink-0 opacity-85" />
          <span>QMDB HALAL</span>
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
            onClick={toggleTheme}
            className="press liquid-glass liquid-glass-interactive grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink"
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

      <main className="mx-auto w-full max-w-[500px] space-y-7 px-4 pt-3 pb-[calc(36px+env(safe-area-inset-bottom,0px))]">
        {/* 1. HERO БРЕНДА + БАННЕР + ГЛАВНАЯ КНОПКА МЕНЮ */}
        <section className="text-center">
          <div className="mx-auto flex flex-col items-center">
            <div
              aria-hidden
              className="liquid-glass grid size-[64px] place-items-center rounded-full text-ink"
            >
              <svg width="30" height="30" viewBox="0 0 28 28" fill="none">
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
            </div>

            <h1 className="mt-3 text-[30px] leading-[1.05] font-semibold tracking-[-0.03em] text-ink">
              {settings.name}
            </h1>
            <p className="mt-1 text-[13px] text-muted">
              {settings.profileEyebrow[lang] || t.brandSubtitle}
            </p>
          </div>

          {/* Фото-баннер */}
          {heroSrc && (
            <div className="photo-frame mt-4 aspect-[16/10] w-full overflow-hidden rounded-[24px] border border-hairline">
              <img
                src={heroSrc}
                width={960}
                height={600}
                alt={settings.name}
                loading="eager"
                fetchPriority="high"
                className="size-full object-cover"
              />
            </div>
          )}

          {/* Тезисы бренда */}
          {bullets.length > 0 && (
            <ul className="liquid-glass mt-3.5 space-y-1.5 rounded-[20px] px-4 py-3.5 text-left text-[13px] leading-[1.45] text-ink/90">
              {bullets.map((line, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    aria-hidden
                    className="mt-[7px] size-1.5 shrink-0 rounded-full bg-ink/55"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Главная кнопка перехода в интерактивное меню */}
          <button
            type="button"
            onClick={() => onOpenMenu()}
            className="press mt-3.5 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-active-bg px-5 text-[14.5px] font-semibold text-active-ink shadow-[0_10px_30px_rgba(0,0,0,0.28)]"
          >
            <UtensilsCrossed size={16} strokeWidth={2.1} aria-hidden />
            <span>{t.bio.openMenuBtn}</span>
            <ArrowRight size={16} strokeWidth={2.1} aria-hidden />
          </button>
        </section>

        {/* 2. ФИЛИАЛЫ (WHATSAPP + ДОСТАВКА ЯНДЕКС / GLOVO / WOLT + 2GIS) */}
        {branches.length > 0 && activeBranch && (
          <section aria-labelledby="bio-branches-heading">
            <h2
              id="bio-branches-heading"
              className="text-[19px] leading-tight font-semibold tracking-[-0.022em] text-ink"
            >
              {t.bio.branchesTitle}
            </h2>

            {/* Компактный переключатель 3 филиалов */}
            <LayoutGroup id="bio-branch-tabs">
              <div className="scrollbar-none -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-0.5">
                {branches.map((branch, idx) => {
                  const active = idx === activeBranchIdx;
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => setActiveBranchIdx(idx)}
                      className={[
                        'press relative flex h-9 shrink-0 cursor-pointer items-center rounded-full px-3.5 text-[13px] whitespace-nowrap select-none',
                        active
                          ? 'font-semibold text-active-ink'
                          : 'liquid-glass liquid-glass-interactive font-medium text-ink/85',
                      ].join(' ')}
                    >
                      {active && (
                        <motion.span
                          layoutId="active-bio-branch"
                          aria-hidden
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 420, damping: 36 }
                          }
                          className="absolute inset-0 rounded-full bg-active-bg"
                        />
                      )}
                      <span className="relative z-10">{branch.title}</span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>

            {/* Карточка выбранного филиала */}
            <div className="liquid-glass mt-3 rounded-[22px] p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
                    {activeBranch.address}
                  </p>
                  {activeBranch.whatsappPhone && (
                    <p className="mt-0.5 font-mono text-[12.5px] text-muted tabular">
                      {formatKzPhone(activeBranch.whatsappPhone)}
                    </p>
                  )}
                </div>
              </div>

              {/* Основные кнопки связи: WhatsApp + 2GIS */}
              <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeWhatsappHref && (
                  <a
                    href={activeWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press flex h-10 items-center justify-center gap-2 rounded-full bg-active-bg px-4 text-[13px] font-semibold text-active-ink"
                  >
                    <MessageCircle size={15} strokeWidth={2.1} aria-hidden />
                    <span>{t.bio.writeWhatsapp}</span>
                  </a>
                )}

                {activeTwogisHref && (
                  <a
                    href={activeTwogisHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press liquid-glass liquid-glass-interactive flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-medium text-ink"
                  >
                    <MapPin size={15} strokeWidth={1.9} aria-hidden />
                    <span>{t.bio.route2gis}</span>
                  </a>
                )}
              </div>

              {/* Кнопки доставки выбранного филиала */}
              {deliveryLinks.length > 0 && (
                <div className="mt-3.5 border-t border-hairline pt-3">
                  <p className="text-[11px] font-medium text-subtle">{t.bio.deliveryLabel}</p>
                  <div
                    className={[
                      'mt-2 grid gap-1.5',
                      deliveryLinks.length === 3
                        ? 'grid-cols-3'
                        : deliveryLinks.length === 2
                          ? 'grid-cols-2'
                          : 'grid-cols-1',
                    ].join(' ')}
                  >
                    {deliveryLinks.map((item) => (
                      <a
                        key={item.key}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="press liquid-glass liquid-glass-interactive flex h-9 items-center justify-center gap-1 rounded-full px-2.5 text-[12px] font-medium text-ink"
                      >
                        <span className="truncate">{item.label}</span>
                        <ArrowUpRight size={13} strokeWidth={1.9} aria-hidden className="shrink-0 opacity-65" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 3. СОВРЕМЕННЫЙ ИНТЕРЬЕР */}
        {(bio.interiorTitle[lang] || bio.interiorDesc[lang]) && (
          <section>
            {bio.interiorTitle[lang] && (
              <h2 className="text-[19px] leading-tight font-semibold tracking-[-0.022em] text-ink">
                {bio.interiorTitle[lang]}
              </h2>
            )}
            {bio.interiorDesc[lang] && (
              <p className="mt-2 text-[13.5px] leading-[1.55] text-muted">
                {bio.interiorDesc[lang]}
              </p>
            )}

            {bio.interiorImages.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {bio.interiorImages.slice(0, 2).map((imgId, idx) => (
                  <div
                    key={`${imgId}-${idx}`}
                    className="photo-frame aspect-[4/5] overflow-hidden rounded-[20px] border border-hairline"
                  >
                    <img
                      src={imageUrl(imgId, 520, 1.25)}
                      width={520}
                      height={650}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 4. БЛОК ИНТЕРАКТИВНОГО МЕНЮ (ВМЕСТО PDF НА GOOGLE ДИСКЕ) */}
        <section className="liquid-glass rounded-[24px] p-4.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] leading-tight font-semibold tracking-[-0.02em] text-ink">
                {t.bio.menuBlockTitle}
              </h2>
              <p className="mt-1 text-[13px] leading-[1.45] text-muted">
                {t.bio.menuBlockDesc(dishes.length)}
              </p>
            </div>
            <span className="liquid-glass grid size-10 shrink-0 place-items-center rounded-full text-ink">
              <UtensilsCrossed size={17} strokeWidth={1.85} aria-hidden />
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOpenMenu()}
            className="press mt-3.5 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-active-bg px-4 text-[13.5px] font-semibold text-active-ink"
          >
            <span>{t.bio.openMenuBtn}</span>
            <ArrowRight size={15} strokeWidth={2.2} aria-hidden />
          </button>
        </section>

        {/* 5. ПОПУЛЯРНЫЕ БЛЮДА В НАШЕМ МЕНЮ (ИНТЕРАКТИВНАЯ КАРУСЕЛЬ) */}
        <section>
          <h2 className="text-[19px] leading-tight font-semibold tracking-[-0.022em] text-ink">
            {t.bio.popularTitle}
          </h2>
          <p className="mt-1.5 text-[13px] leading-[1.5] text-muted">{t.bio.popularDesc}</p>

          <div className="scrollbar-none -mx-4 mt-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-1">
            {POPULAR_SLIDE_CONFIG.map((slide) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => onOpenMenu(slide.section)}
                className="press liquid-glass liquid-glass-interactive flex w-[220px] shrink-0 snap-start cursor-pointer flex-col overflow-hidden rounded-[20px] text-left"
              >
                <div className="photo-frame aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={imageUrl(slide.image, 440, 0.75)}
                    width={440}
                    height={330}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-3">
                  <p className="text-[13px] leading-[1.35] font-medium text-ink">
                    {t.bio.popularSlides[slide.id]}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-muted">
                    <span>{t.bio.openMenuShort}</span>
                    <ArrowRight size={12} strokeWidth={2.1} aria-hidden />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 6. АКЦИЯ: ДЕНЬ РОЖДЕНИЯ В IZMIR (−10%) */}
        {(bio.birthdayTitle[lang] || bio.birthdayDesc[lang]) && (
          <section className="liquid-glass overflow-hidden rounded-[24px]">
            {birthdaySrc && (
              <div className="photo-frame aspect-[16/9] w-full overflow-hidden">
                <img
                  src={birthdaySrc}
                  width={960}
                  height={540}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover"
                />
              </div>
            )}

            <div className="p-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-active-bg px-2.5 py-0.5 text-[11px] font-semibold text-active-ink tabular">
                  <Gift size={12} strokeWidth={2.1} aria-hidden />
                  <span>{t.bio.birthdayBadge}</span>
                </span>
              </div>

              {bio.birthdayTitle[lang] && (
                <h2 className="mt-2.5 text-[18px] leading-[1.2] font-semibold tracking-[-0.02em] text-ink">
                  {bio.birthdayTitle[lang]}
                </h2>
              )}

              {bio.birthdayDesc[lang] && (
                <p className="mt-1.5 text-[13px] leading-[1.5] text-muted">
                  {bio.birthdayDesc[lang]}
                </p>
              )}

              {activeWhatsappHref && (
                <a
                  href={activeWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press mt-3.5 flex h-10 w-full items-center justify-center gap-2 rounded-full bg-active-bg px-4 text-[13px] font-semibold text-active-ink"
                >
                  <MessageCircle size={15} strokeWidth={2.1} aria-hidden />
                  <span>{t.bio.birthdayBookBtn}</span>
                </a>
              )}
            </div>
          </section>
        )}

        {/* 7. ВСЕ НАШИ АДРЕСА (2GIS) */}
        {branches.length > 0 && (
          <section>
            <h2 className="text-[19px] leading-tight font-semibold tracking-[-0.022em] text-ink">
              {t.bio.addressesTitle}
            </h2>

            <div className="mt-3 space-y-2">
              {branches.map((branch) => {
                const href = sanitizeHttpUrl(branch.twogisUrl);
                if (!href) return null;
                return (
                  <a
                    key={branch.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press liquid-glass liquid-glass-interactive flex items-center justify-between gap-3 rounded-[18px] px-4 py-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="liquid-glass grid size-9 shrink-0 place-items-center rounded-full text-ink">
                        <MapPin size={15} strokeWidth={1.9} aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-ink">
                          {branch.address}
                        </p>
                        <p className="text-[12px] text-muted">{t.bio.buildRoute} · 2GIS</p>
                      </div>
                    </div>
                    <ArrowUpRight
                      size={16}
                      strokeWidth={1.9}
                      aria-hidden
                      className="shrink-0 text-subtle"
                    />
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {/* 8. СОЦСЕТИ (INSTAGRAM) */}
        {safeInstagramUrl && (
          <section>
            <h2 className="text-[19px] leading-tight font-semibold tracking-[-0.022em] text-ink">
              {t.bio.socialsTitle}
            </h2>

            <a
              href={safeInstagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="press liquid-glass liquid-glass-interactive mt-3 flex items-center justify-between gap-3 rounded-[18px] px-4 py-3.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-active-bg text-active-ink">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-ink">
                    @{bio.instagramHandle.replace(/^@/, '') || 'izmir_cafe_astana'}
                  </p>
                  <p className="text-[12px] text-muted">Instagram</p>
                </div>
              </div>
              <ArrowUpRight
                size={16}
                strokeWidth={1.9}
                aria-hidden
                className="shrink-0 text-subtle"
              />
            </a>
          </section>
        )}

        {/* Компактный футер */}
        <footer className="border-t border-hairline pt-5 text-center text-[11.5px] leading-[1.5] text-subtle">
          {t.footerLine(settings.servicePercent)}
        </footer>
      </main>
    </div>
  );
});
