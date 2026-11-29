import { memo, useEffect, useRef, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { sections, type SectionId } from '../data/menu';
import { useLanguage } from '../i18n/translations';
import { dishThumbUrl } from '../lib/menu';

interface SectionCarouselProps {
  activeSection: SectionId;
  dimmed?: boolean;
  onSelectSection: (id: SectionId) => void;
}

function SectionThumb({ image, active }: { image: string; active: boolean }) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, []);

  return (
    <span
      className={[
        'photo-frame block size-[94px] rounded-[18px] transition-[opacity,box-shadow,transform] duration-200 md:size-[104px]',
        active
          ? 'photo-frame-active opacity-100'
          : 'opacity-65 group-hover:opacity-90',
      ].join(' ')}
    >
      <img
        ref={imgRef}
        src={dishThumbUrl(image)}
        width={104}
        height={104}
        alt=""
        loading="eager"
        decoding="async"
        draggable={false}
        data-loaded={loaded}
        onLoad={() => setLoaded(true)}
        className="photo-reveal size-full object-cover"
      />
    </span>
  );
}

export const SectionCarousel = memo(function SectionCarousel({
  activeSection,
  dimmed = false,
  onSelectSection,
}: SectionCarouselProps) {
  const { lang } = useLanguage();
  const reduceMotion = useReducedMotion();
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const btn = rail.querySelector<HTMLElement>(`[data-section="${activeSection}"]`);
    if (!btn) return;
    const max = rail.scrollWidth - rail.clientWidth;
    if (max <= 0) return;
    const target = btn.offsetLeft - (rail.clientWidth - btn.offsetWidth) / 2;
    rail.scrollTo({
      left: Math.max(0, Math.min(max, target)),
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }, [activeSection, reduceMotion]);

  return (
    <section
      aria-label="Разделы меню IZMIR"
      className={[
        'container-app pb-2 transition-opacity duration-200',
        dimmed ? 'opacity-55' : '',
      ].join(' ')}
    >
      <LayoutGroup id="section-carousel">
        <div
          ref={railRef}
          className="scrollbar-none -mx-[var(--gutter)] flex gap-3 overflow-x-auto px-[var(--gutter)] py-1 md:gap-4"
        >
          {sections.map((section) => {
            const active = section.id === activeSection && !dimmed;
            return (
              <button
                key={section.id}
                type="button"
                data-section={section.id}
                aria-pressed={active}
                onClick={() => onSelectSection(section.id)}
                className="press group flex w-[94px] shrink-0 cursor-pointer flex-col items-center text-center md:w-[104px]"
              >
                <SectionThumb image={section.image} active={active} />

                <span
                  className={[
                    'clamp-2 mt-2 min-h-[2.35em] text-[12.5px] leading-[1.18] font-medium transition-colors duration-200',
                    active ? 'font-semibold text-ink' : 'text-muted group-hover:text-ink/85',
                  ].join(' ')}
                >
                  {section.name[lang]}
                </span>

                <span className="mt-1.5 flex h-[3px] w-6 items-center justify-center">
                  {active && (
                    <motion.span
                      layoutId="active-section-indicator"
                      aria-hidden
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 440, damping: 36 }
                      }
                      className="apple-glass-active-pill block h-[3px] w-6 rounded-full"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>
    </section>
  );
});
