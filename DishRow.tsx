import { memo, useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { Dish } from '../data/menu';
import { useNotepad } from '../context/NotepadContext';
import { useLanguage } from '../i18n/translations';
import {
  dishThumbUrl,
  formatDishRowPrice,
  isDishAvailable,
  isDishSpicy,
  preloadModalImage,
} from '../lib/menu';
import { SpicyBadge } from './SpicyBadge';

interface DishRowProps {
  dish: Dish;
  rowIndex: number;
  qty: number;
  onSelect: (id: string) => void;
}

/**
 * Безрамочная строка блюда IZMIR:
 * Убраны лишние теги («Хит», «Детское», «Без мяса») — выделяется только острота красным бейджем с перцем чили.
 */
export const DishRow = memo(function DishRow({ dish, rowIndex, qty, onSelect }: DishRowProps) {
  const { lang, t } = useLanguage();
  const { incrementDishQuick, decrementDishQuick } = useNotepad();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setFailed(false);
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [dish.image]);

  const available = isDishAvailable(dish);
  const spicy = isDishSpicy(dish);
  const showPhoto = Boolean(dish.image) && !failed;
  const priceLabel = formatDishRowPrice(dish, lang, t);

  const handleWarmup = () => {
    if (dish.image) preloadModalImage(dish.image);
  };

  const actionControl = available ? (
    qty > 0 ? (
      <div className="apple-glass-active-pill pointer-events-auto relative z-10 inline-flex h-[30px] items-center gap-0.5 rounded-full px-1">
        <button
          type="button"
          aria-label={t.notepad.decreaseAria(dish.name[lang])}
          onClick={() => decrementDishQuick(dish.id)}
          className="press grid size-[24px] cursor-pointer place-items-center rounded-full"
        >
          <Minus size={13} strokeWidth={2.3} aria-hidden />
        </button>
        <span className="min-w-[18px] text-center text-[12.5px] font-semibold tabular">
          {qty}
        </span>
        <button
          type="button"
          aria-label={t.notepad.increaseAria(dish.name[lang])}
          onClick={() => incrementDishQuick(dish)}
          className="press grid size-[24px] cursor-pointer place-items-center rounded-full"
        >
          <Plus size={13} strokeWidth={2.3} aria-hidden />
        </button>
      </div>
    ) : (
      <button
        type="button"
        aria-label={t.notepad.addAria(dish.name[lang])}
        onClick={() => incrementDishQuick(dish)}
        className="press liquid-glass liquid-glass-interactive pointer-events-auto relative z-10 grid size-[30px] shrink-0 cursor-pointer place-items-center rounded-full text-ink"
      >
        <Plus size={15} strokeWidth={2} aria-hidden />
      </button>
    )
  ) : (
    <span className="liquid-glass inline-flex h-[26px] items-center rounded-full px-2.5 text-[11px] leading-none font-semibold tracking-[0.01em] text-ink">
      {t.stopListBadge}
    </span>
  );

  return (
    <article
      className={[
        'dish-row press-row relative select-none',
        available ? '' : 'opacity-45',
      ].join(' ')}
    >
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={dish.name[lang]}
        onPointerEnter={handleWarmup}
        onPointerDown={handleWarmup}
        onFocus={handleWarmup}
        onClick={() => onSelect(dish.id)}
        className="absolute inset-0 z-0 cursor-pointer rounded-[16px]"
      />

      {showPhoto ? (
        <>
          <span className="photo-frame pointer-events-none size-[114px] shrink-0 rounded-[16px] md:size-[120px]">
            <img
              ref={imgRef}
              src={dishThumbUrl(dish.image)}
              width={120}
              height={120}
              alt={dish.name[lang]}
              loading={rowIndex < 8 ? 'eager' : 'lazy'}
              fetchPriority={rowIndex < 4 ? 'high' : undefined}
              decoding="async"
              draggable={false}
              data-loaded={loaded}
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
              className="photo-reveal dish-photo-zoom size-full object-cover"
            />
          </span>

          <div className="pointer-events-none flex min-h-[114px] min-w-0 flex-1 flex-col justify-between py-0.5 md:min-h-[120px]">
            <div className="block min-w-0">
              <span className="dish-row__title">{dish.name[lang]}</span>
              <span className="dish-row__desc">{dish.description[lang]}</span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="dish-price-pill liquid-glass inline-flex h-[30px] items-center rounded-full px-3 text-[13.5px] leading-none font-semibold text-ink tabular">
                {priceLabel}
              </span>

              {actionControl}

              {spicy && <SpicyBadge label={t.spicyBadge} />}
            </div>
          </div>
        </>
      ) : (
        <div className="pointer-events-none flex w-full flex-col py-0.5">
          <span className="dish-row__title">{dish.name[lang]}</span>
          {dish.description[lang] && (
            <span className="dish-row__desc">{dish.description[lang]}</span>
          )}
          <span aria-hidden className="my-2.5 block h-px w-full bg-hairline" />
          <div className="flex flex-wrap items-center gap-2">
            <span className="dish-price-pill liquid-glass inline-flex h-[30px] items-center rounded-full px-3 text-[13.5px] leading-none font-semibold text-ink tabular">
              {priceLabel}
            </span>
            {actionControl}
            {spicy && <SpicyBadge label={t.spicyBadge} />}
          </div>
        </div>
      )}
    </article>
  );
});
