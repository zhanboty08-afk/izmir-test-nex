import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { AlertCircle, Check, Plus, ShieldCheck, Utensils, X } from 'lucide-react';
import type { Dish } from '../data/menu';
import { useMenuData } from '../context/MenuDataContext';
import { useNotepad } from '../context/NotepadContext';
import { useLanguage } from '../i18n/translations';
import {
  dishModalUrl,
  dishThumbUrl,
  formatDishRowPrice,
  formatPrice,
  getDishAddons,
  isDishAvailable,
  isDishSpicy,
  isModalImageLoaded,
  markModalImageLoaded,
  preloadModalImage,
  preloadModalImages,
} from '../lib/menu';
import { trackAnalyticsEvent } from '../services/analyticsService';
import { ResponsiveSheet, type SheetTextPrimitiveProps } from './ResponsiveSheet';
import { SpicyBadge } from './SpicyBadge';
import { useToast } from './Toast';

interface DishDetailModalProps {
  dish: Dish | null;
  onClose: () => void;
  onSelectDish: (id: string) => void;
}

interface DishSheetInteriorProps {
  dish: Dish;
  Title: ComponentType<SheetTextPrimitiveProps>;
  Description: ComponentType<SheetTextPrimitiveProps>;
  onClose: () => void;
  onSelectDish: (id: string) => void;
}

const CURATED_POPULAR_IDS = [
  'iskender',
  'milk-baklava-4',
  'lentil-soup',
  'turkish-breakfast',
  'pide-meat',
  'san-sebastian',
  'guiru-lagman',
  'pizza-izmir',
];

function pickRecommended(current: Dish, allDishes: Dish[], limit = 4): Dish[] {
  const availablePool = allDishes.filter((d) => isDishAvailable(d) && d.id !== current.id);
  const result: Dish[] = [];
  const seen = new Set<string>([current.id]);

  const sameCategoryItem = availablePool.find((d) => d.category === current.category);
  if (sameCategoryItem) {
    seen.add(sameCategoryItem.id);
    result.push(sameCategoryItem);
  }

  for (const id of CURATED_POPULAR_IDS) {
    if (seen.has(id)) continue;
    const item = availablePool.find((d) => d.id === id);
    if (item && item.category !== current.category) {
      seen.add(id);
      result.push(item);
      if (result.length >= limit) break;
    }
  }

  for (const item of availablePool) {
    if (result.length >= limit) break;
    if (!seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
    }
  }

  return result;
}

function DishHeroPhoto({
  dish,
  alt,
  available,
  stopBadge,
  onClose,
}: {
  dish: Dish;
  alt: string;
  available: boolean;
  stopBadge: string;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const alreadyCached = isModalImageLoaded(dish.image);
  const [hdLoaded, setHdLoaded] = useState(alreadyCached);
  const [failed, setFailed] = useState(false);
  const hdRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const cached = isModalImageLoaded(dish.image);
    setFailed(false);
    if (cached || (hdRef.current?.complete && hdRef.current.naturalWidth > 0)) {
      markModalImageLoaded(dish.image);
      setHdLoaded(true);
    } else {
      setHdLoaded(false);
    }
  }, [dish.image]);

  const showImg = Boolean(dish.image) && !failed;

  return (
    <div className="px-3 pt-1 md:pt-3">
      <div className="photo-frame relative aspect-[4/3] w-full overflow-hidden rounded-[24px]">
        {showImg ? (
          <>
            <img
              src={dishThumbUrl(dish.image)}
              width={320}
              height={320}
              alt=""
              aria-hidden
              decoding="sync"
              draggable={false}
              className={[
                'absolute inset-0 size-full object-cover',
                available ? '' : 'opacity-45 grayscale',
              ].join(' ')}
            />

            <img
              ref={hdRef}
              src={dishModalUrl(dish.image)}
              width={720}
              height={540}
              alt={alt}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              onLoad={() => {
                markModalImageLoaded(dish.image);
                setHdLoaded(true);
              }}
              onError={() => setFailed(true)}
              className={[
                'absolute inset-0 size-full object-cover',
                available ? '' : 'opacity-45 grayscale',
                alreadyCached
                  ? 'opacity-100'
                  : `transition-opacity duration-150 ease-out ${hdLoaded ? 'opacity-100' : 'opacity-0'}`,
              ].join(' ')}
            />
          </>
        ) : (
          <div className="absolute inset-0 grid place-items-center text-subtle">
            <Utensils size={20} strokeWidth={1.5} aria-hidden />
          </div>
        )}

        {!available && (
          <span className="apple-glass-photo-btn absolute top-3 left-3 z-20 inline-flex items-center rounded-full px-3 py-1 text-[11.5px] font-semibold">
            {stopBadge}
          </span>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="press hit-area apple-glass-photo-btn absolute top-3 right-3 z-20 grid size-[36px] cursor-pointer place-items-center rounded-full"
        >
          <X size={17} strokeWidth={2.25} aria-hidden />
        </button>
      </div>
    </div>
  );
}

const DishSheetInterior = memo(function DishSheetInterior({
  dish,
  Title,
  Description,
  onClose,
  onSelectDish,
}: DishSheetInteriorProps) {
  const { lang, t } = useLanguage();
  const { categoryMap, dishes, settings } = useMenuData();
  const { addConfiguredDish } = useNotepad();
  const { showToast } = useToast();

  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState<number>(0);
  const [selectedAddons, setSelectedAddons] = useState<number[]>([]);

  useEffect(() => {
    setSelectedVariantIdx(0);
    setSelectedAddons([]);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [dish.id]);

  const available = isDishAvailable(dish);
  const spicy = isDishSpicy(dish);
  const categoryName = categoryMap.get(dish.category)?.name[lang];
  const addons = useMemo(() => getDishAddons(dish), [dish]);
  const recommended = useMemo(() => pickRecommended(dish, dishes, 4), [dish, dishes]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      preloadModalImages(recommended.map((item) => item.image));
    }, 80);
    return () => window.clearTimeout(timer);
  }, [recommended]);

  const currentPrice = useMemo(() => {
    const base =
      dish.variants && dish.variants.length > 0
        ? (dish.variants[selectedVariantIdx]?.price ?? dish.price)
        : dish.price;
    const addonsSum = selectedAddons.reduce((sum, idx) => sum + (addons[idx]?.price ?? 0), 0);
    return base + addonsSum;
  }, [dish, selectedVariantIdx, selectedAddons, addons]);

  const toggleAddon = (idx: number) => {
    setSelectedAddons((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx],
    );
  };

  const handleAddToNotepad = () => {
    if (!available) return;
    const variantIdx = dish.variants && dish.variants.length > 0 ? selectedVariantIdx : null;
    addConfiguredDish(dish, variantIdx, selectedAddons, 1);
    showToast(t.notepad.addedToast);
    onClose();
  };

  const hasNutrition =
    dish.calories != null || dish.protein != null || dish.fat != null || dish.carbs != null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        data-sheet-scroll=""
        className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <DishHeroPhoto
          dish={dish}
          alt={dish.name[lang]}
          available={available}
          stopBadge={t.stopListBadge}
          onClose={onClose}
        />

        <div className="px-4 pt-4 pb-5 md:px-5">
          {/* Мета-строка категории и QMDB Halal */}
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-subtle">
            {categoryName && <span>{categoryName}</span>}
            {settings.halalCertNumber && (
              <>
                <span aria-hidden>·</span>
                <span className="inline-flex items-center gap-1 font-medium text-muted">
                  <ShieldCheck size={13} strokeWidth={1.7} aria-hidden />
                  {settings.halalCertNumber.split('·')[0].trim()}
                </span>
              </>
            )}
          </div>

          <Title className="mt-1.5 text-[20px] leading-[1.2] font-semibold tracking-[-0.025em] text-balance text-ink md:text-[22px]">
            {dish.name[lang]}
          </Title>

          {/* Капсула цены + красный бейдж остроты */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="liquid-glass inline-flex items-center rounded-full px-3.5 py-1.5 text-[15px] leading-none font-semibold text-ink tabular">
              {formatPrice(currentPrice, lang)}
            </span>

            {spicy && <SpicyBadge label={t.spicyBadge} size="md" />}

            {!available && (
              <span className="inline-flex items-center rounded-full border border-hairline-strong px-2.5 py-1 text-[11px] leading-none font-semibold text-ink">
                {t.stopListBadge}
              </span>
            )}
          </div>

          {/* Состав и описание */}
          {dish.description[lang] && (
            <div className="mt-3.5">
              <h3 className="text-[11.5px] font-medium text-subtle">{t.ingredients}</h3>
              <Description className="mt-1 text-[13.5px] leading-[1.55] text-pretty text-muted">
                {dish.description[lang]}
              </Description>
            </div>
          )}

          {!dish.description[lang] && <Description className="sr-only">{dish.name[lang]}</Description>}

          {/* КБЖУ */}
          {hasNutrition && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {dish.calories != null && (
                <span className="liquid-glass rounded-full px-2.5 py-1 text-[11.5px] font-medium text-muted tabular">
                  {dish.calories} {t.kcalUnit}
                </span>
              )}
              {dish.protein != null && (
                <span className="liquid-glass rounded-full px-2.5 py-1 text-[11.5px] font-medium text-muted tabular">
                  {t.proteinShort}: {dish.protein}г
                </span>
              )}
              {dish.fat != null && (
                <span className="liquid-glass rounded-full px-2.5 py-1 text-[11.5px] font-medium text-muted tabular">
                  {t.fatShort}: {dish.fat}г
                </span>
              )}
              {dish.carbs != null && (
                <span className="liquid-glass rounded-full px-2.5 py-1 text-[11.5px] font-medium text-muted tabular">
                  {t.carbsShort}: {dish.carbs}г
                </span>
              )}
            </div>
          )}

          {/* Варианты выбора мяса / размера */}
          {dish.variants && dish.variants.length > 0 && (
            <div className="mt-4 border-t border-hairline pt-3.5">
              <h3 className="text-[11.5px] font-medium text-subtle">{t.chooseVariantTitle}</h3>
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {dish.variants.map((variant, idx) => {
                  const selected = idx === selectedVariantIdx;
                  return (
                    <button
                      key={`${variant.label.ru}-${idx}`}
                      type="button"
                      disabled={!available}
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={[
                        'press flex cursor-pointer items-center justify-between gap-2 rounded-[14px] px-3 py-2.5 text-left text-[13px] disabled:cursor-default',
                        selected
                          ? 'apple-glass-active-pill font-semibold'
                          : 'liquid-glass liquid-glass-interactive text-ink',
                      ].join(' ')}
                    >
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        {selected && <Check size={13} strokeWidth={2.4} aria-hidden />}
                        <span>{variant.label[lang]}</span>
                      </span>
                      <span className="font-semibold tabular">
                        {formatPrice(variant.price, lang)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Интерактивные добавки */}
          {addons.length > 0 && (
            <div className="mt-4 border-t border-hairline pt-3.5">
              <h3 className="text-[11.5px] font-medium text-subtle">{t.donerExtrasTitle}</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {addons.map((addon, idx) => {
                  const checked = selectedAddons.includes(idx);
                  return (
                    <button
                      key={`${addon.name.ru}-${idx}`}
                      type="button"
                      disabled={!available}
                      onClick={() => toggleAddon(idx)}
                      className={[
                        'press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium tabular disabled:cursor-default',
                        checked
                          ? 'apple-glass-active-pill font-semibold'
                          : 'liquid-glass liquid-glass-interactive text-ink/90',
                      ].join(' ')}
                    >
                      {checked && <Check size={12} strokeWidth={2.4} aria-hidden />}
                      <span>{addon.name[lang]}</span>
                      <span className={checked ? 'opacity-75' : 'text-subtle'}>
                        +{formatPrice(addon.price, lang)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Предупреждение о пищевой аллергии */}
          <div className="mt-4 flex items-start gap-2 rounded-[14px] border border-hairline px-3 py-2.5 text-[12px] leading-[1.45] text-subtle">
            <AlertCircle size={14} strokeWidth={1.65} aria-hidden className="mt-0.5 shrink-0" />
            <span>{t.allergyNoticeShort}</span>
          </div>

          {/* Горизонтальная карусель «Также рекомендуем» */}
          {recommended.length > 0 && (
            <div className="mt-5 border-t border-hairline pt-4">
              <h3 className="text-[14px] font-semibold tracking-[-0.015em] text-ink">
                {t.alsoRecommend}
              </h3>

              <div
                data-no-sheet-drag=""
                className="scrollbar-none -mx-4 mt-2.5 flex gap-2.5 overflow-x-auto px-4 pb-1 md:-mx-5 md:px-5"
              >
                {recommended.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onPointerEnter={() => preloadModalImage(item.image)}
                    onPointerDown={() => preloadModalImage(item.image)}
                    onClick={() => onSelectDish(item.id)}
                    className="press liquid-glass liquid-glass-interactive flex w-[132px] shrink-0 cursor-pointer flex-col rounded-[18px] p-2 text-left"
                  >
                    {item.image && (
                      <img
                        src={dishThumbUrl(item.image)}
                        width={116}
                        height={116}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className="aspect-square w-full rounded-[12px] bg-plate object-cover"
                      />
                    )}
                    <span className="clamp-2 mt-2 min-h-[2.45em] text-[12px] leading-[1.22] font-medium text-ink">
                      {item.name[lang]}
                    </span>
                    <span className="mt-1.5 text-[12px] font-semibold text-ink/90 tabular">
                      {formatDishRowPrice(item, lang, t)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Нижняя панель добавления в «Блокнот гостя» */}
      <div className="shrink-0 border-t border-hairline px-4 pt-3 pb-[calc(14px+env(safe-area-inset-bottom,0px))] md:px-5 md:pb-4">
        {available ? (
          <button
            type="button"
            onClick={handleAddToNotepad}
            className="press apple-glass-active-pill flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[14px] font-semibold tabular"
          >
            <Plus size={16} strokeWidth={2.3} aria-hidden />
            <span>{t.notepad.addToNotepadBtn(formatPrice(currentPrice, lang))}</span>
          </button>
        ) : (
          <div className="liquid-glass flex h-11 w-full items-center justify-center rounded-full px-5 text-[13.5px] font-medium text-subtle">
            {t.stopListUnavailableBtn}
          </div>
        )}
      </div>
    </div>
  );
});

export const DishDetailModal = memo(function DishDetailModal({
  dish,
  onClose,
  onSelectDish,
}: DishDetailModalProps) {
  const { lang } = useLanguage();
  const [cachedDish, setCachedDish] = useState<Dish | null>(dish);

  if (dish && dish.id !== cachedDish?.id) {
    setCachedDish(dish);
  }

  useEffect(() => {
    if (dish?.id) {
      trackAnalyticsEvent({
        eventType: 'dish_view',
        dishId: dish.id,
        language: lang,
      });
    }
  }, [dish?.id, lang]);

  const displayDish = dish ?? cachedDish;
  const open = Boolean(dish);

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      desktopMaxHeightClass="max-h-[min(88dvh,780px)]"
      mobileMaxHeightClass="max-h-[92dvh]"
    >
      {({ Title, Description }) =>
        displayDish ? (
          <DishSheetInterior
            dish={displayDish}
            Title={Title}
            Description={Description}
            onClose={onClose}
            onSelectDish={onSelectDish}
          />
        ) : null
      }
    </ResponsiveSheet>
  );
});
