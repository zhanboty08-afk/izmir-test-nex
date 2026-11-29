import { memo, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Copy, ImageOff, ImagePlus, Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  DONER_EXTRAS,
  type Category,
  type CategoryId,
  type Dish,
  type DishVariant,
  type ExtraAddon,
} from '../../data/menu';
import type { Lang } from '../../i18n/translations';
import { dishThumbUrl, getDishAddons, isDishSpicy } from '../../lib/menu';
import { uploadDishImage } from '../../services/menuService';
import { ResponsiveSheet } from '../ResponsiveSheet';
import { ChiliIcon } from '../SpicyBadge';
import { useToast } from '../Toast';

interface AdminDishEditorSheetProps {
  open: boolean;
  dish: Dish | null;
  isNew: boolean;
  categories: Category[];
  onClose: () => void;
  onSave: (dish: Dish) => Promise<void>;
  onDelete: (dishId: string) => Promise<void>;
}

const EDIT_LANGS: { code: Lang; label: string }[] = [
  { code: 'ru', label: 'RU' },
  { code: 'kz', label: 'KZ' },
  { code: 'en', label: 'EN' },
];

function createEmptyDish(defaultCategory: CategoryId): Dish {
  return {
    id: `dish-${Date.now().toString(36)}`,
    category: defaultCategory,
    name: { ru: '', kz: '', en: '' },
    description: { ru: '', kz: '', en: '' },
    price: 1990,
    variants: [],
    addons: [],
    hasDonerExtras: false,
    isSpicy: false,
    tags: [],
    image: '',
    calories: null,
    protein: null,
    fat: null,
    carbs: null,
    isAvailable: true,
    sortOrder: 0,
  };
}

export const AdminDishEditorSheet = memo(function AdminDishEditorSheet({
  open,
  dish,
  isNew,
  categories,
  onClose,
  onSave,
  onDelete,
}: AdminDishEditorSheetProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const defaultCat = (categories[0]?.id ?? 'breakfast') as CategoryId;
  const [draft, setDraft] = useState<Dish>(() => dish ?? createEmptyDish(defaultCat));
  const [editLang, setEditLang] = useState<Lang>('ru');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (open) {
      if (dish) {
        const currentAddons = getDishAddons(dish);
        const spicy = isDishSpicy(dish);
        setDraft({
          ...dish,
          name: { ...dish.name },
          description: { ...dish.description },
          variants: dish.variants
            ? dish.variants.map((v) => ({ ...v, label: { ...v.label } }))
            : [],
          addons: currentAddons.map((a) => ({ ...a, name: { ...a.name } })),
          hasDonerExtras: currentAddons.length > 0,
          isSpicy: spicy,
          tags: spicy ? ['spicy'] : [],
        });
      } else {
        setDraft(createEmptyDish(defaultCat));
      }
      setEditLang('ru');
      setConfirmDelete(false);
    }
  }, [open, dish, defaultCat]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const uploadedUrl = await uploadDishImage(file, draft.id);
      setDraft((prev) => ({ ...prev, image: uploadedUrl }));
      showToast('Фото сжато и готово к сохранению');
    } catch {
      showToast('Не удалось обработать фото');
    } finally {
      setUploading(false);
    }
  };

  /* -------------------- Варианты -------------------- */
  const addStandardMeatVariants = () => {
    const base = draft.price || 1890;
    const preset: DishVariant[] = [
      { label: { ru: 'Курица', kz: 'Тауық еті', en: 'Chicken' }, price: base },
      { label: { ru: 'Ассорти', kz: 'Ассорти', en: 'Mixed' }, price: base + 100 },
      { label: { ru: 'Говядина', kz: 'Сиыр еті', en: 'Beef' }, price: base + 200 },
    ];
    setDraft((prev) => ({ ...prev, variants: preset }));
  };

  const updateVariantPrice = (idx: number, priceValue: string) => {
    const parsed = Math.max(0, Number.parseInt(priceValue || '0', 10) || 0);
    setDraft((prev) => {
      const next = [...(prev.variants ?? [])];
      if (!next[idx]) return prev;
      next[idx] = { ...next[idx], price: parsed };
      const minPrice = next.reduce((min, v) => Math.min(min, v.price), next[0].price);
      return { ...prev, variants: next, price: minPrice };
    });
  };

  const updateVariantLabel = (idx: number, value: string) => {
    setDraft((prev) => {
      const next = [...(prev.variants ?? [])];
      if (!next[idx]) return prev;
      next[idx] = {
        ...next[idx],
        label: {
          ...next[idx].label,
          [editLang]: value,
          ...(editLang === 'ru' && !next[idx].label.kz ? { kz: value } : {}),
          ...(editLang === 'ru' && !next[idx].label.en ? { en: value } : {}),
        },
      };
      return { ...prev, variants: next };
    });
  };

  const removeVariant = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      variants: (prev.variants ?? []).filter((_, i) => i !== idx),
    }));
  };

  /* -------------------- Добавки (Addons) -------------------- */
  const addDonerAddonsPreset = () => {
    setDraft((prev) => ({
      ...prev,
      addons: DONER_EXTRAS.map((a) => ({ ...a, name: { ...a.name } })),
      hasDonerExtras: true,
    }));
  };

  const addCustomAddon = () => {
    const newAddon: ExtraAddon = {
      name: { ru: 'Сыр', kz: 'Ірімшік', en: 'Cheese' },
      price: 290,
    };
    setDraft((prev) => ({
      ...prev,
      addons: [...(prev.addons ?? []), newAddon],
      hasDonerExtras: true,
    }));
  };

  const updateAddonName = (idx: number, value: string) => {
    setDraft((prev) => {
      const next = [...(prev.addons ?? [])];
      if (!next[idx]) return prev;
      next[idx] = {
        ...next[idx],
        name: {
          ...next[idx].name,
          [editLang]: value,
          ...(editLang === 'ru' && !next[idx].name.kz ? { kz: value } : {}),
          ...(editLang === 'ru' && !next[idx].name.en ? { en: value } : {}),
        },
      };
      return { ...prev, addons: next };
    });
  };

  const updateAddonPrice = (idx: number, priceValue: string) => {
    const parsed = Math.max(0, Number.parseInt(priceValue || '0', 10) || 0);
    setDraft((prev) => {
      const next = [...(prev.addons ?? [])];
      if (!next[idx]) return prev;
      next[idx] = { ...next[idx], price: parsed };
      return { ...prev, addons: next };
    });
  };

  const removeAddon = (idx: number) => {
    setDraft((prev) => {
      const next = (prev.addons ?? []).filter((_, i) => i !== idx);
      return { ...prev, addons: next, hasDonerExtras: next.length > 0 };
    });
  };

  const buildCleanedDish = (customId?: string, titleSuffix = ''): Dish | null => {
    const ruName = `${draft.name.ru.trim()}${titleSuffix}`;
    if (!ruName.trim()) {
      showToast('Введите название блюда на русском (RU)');
      setEditLang('ru');
      return null;
    }

    const cleanedAddons = (draft.addons ?? []).filter((a) => a.name.ru.trim().length > 0);
    const spicy = Boolean(draft.isSpicy);

    return {
      ...draft,
      id: customId ?? draft.id,
      name: {
        ru: ruName,
        kz: (draft.name.kz.trim() || draft.name.ru.trim()) + titleSuffix,
        en: (draft.name.en.trim() || draft.name.ru.trim()) + titleSuffix,
      },
      description: {
        ru: draft.description.ru.trim(),
        kz: draft.description.kz.trim() || draft.description.ru.trim(),
        en: draft.description.en.trim() || draft.description.ru.trim(),
      },
      variants:
        draft.variants && draft.variants.length > 0
          ? draft.variants.filter((v) => v.label.ru.trim().length > 0)
          : undefined,
      addons: cleanedAddons,
      hasDonerExtras: cleanedAddons.length > 0,
      isSpicy: spicy,
      tags: spicy ? ['spicy'] : [],
    };
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const cleaned = buildCleanedDish();
    if (!cleaned) return;

    setSaving(true);
    try {
      await onSave(cleaned);
      showToast(isNew ? 'Новое блюдо добавлено' : 'Изменения сохранены');
      onClose();
    } catch {
      showToast('Ошибка сохранения — проверьте подключение к базе');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    const copyDish = buildCleanedDish(`dish-${Date.now().toString(36)}`, ' (копия)');
    if (!copyDish) return;

    setSaving(true);
    try {
      await onSave(copyDish);
      showToast('Создана копия блюда');
      onClose();
    } catch {
      showToast('Не удалось создать копию');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    try {
      await onDelete(draft.id);
      showToast('Блюдо удалено');
      onClose();
    } catch {
      showToast('Не удалось удалить блюдо');
    } finally {
      setSaving(false);
    }
  };

  const available = draft.isAvailable !== false;
  const spicy = Boolean(draft.isSpicy);

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      desktopMaxHeightClass="max-h-[min(90dvh,820px)]"
      mobileMaxHeightClass="max-h-[94dvh]"
    >
      {({ Title, Description }) => (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {/* Шапка редактора */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-hairline px-4 pt-2 pb-3 md:px-5 md:pt-4">
            <div>
              <Title className="text-[18px] font-semibold tracking-[-0.02em] text-ink">
                {isNew ? 'Новое блюдо' : 'Управление блюдом'}
              </Title>
              <Description className="text-[11.5px] text-subtle">
                Полный контроль над ценой, остротой, составом, добавками и фото
              </Description>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="press grid size-[34px] shrink-0 cursor-pointer place-items-center rounded-full bg-active-bg text-active-ink"
            >
              <X size={16} strokeWidth={2.2} aria-hidden />
            </button>
          </div>

          {/* Прокручиваемая форма */}
          <div
            data-sheet-scroll=""
            className="scrollbar-none min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 md:px-5"
          >
            {/* Быстрые статусы: Наличие + Острота (красный перец чили) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, isAvailable: prev.isAvailable === false }))
                }
                className={[
                  'press flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] px-3 text-[13px] font-semibold',
                  available
                    ? 'bg-active-bg text-active-ink'
                    : 'liquid-glass border border-hairline-strong text-muted',
                ].join(' ')}
              >
                <span>{available ? 'В наличии' : 'В стоп-листе'}</span>
              </button>

              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, isSpicy: !prev.isSpicy }))}
                className={[
                  'press flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] px-3 text-[13px] font-semibold',
                  spicy
                    ? 'border border-spicy-border bg-spicy-bg text-spicy'
                    : 'liquid-glass text-muted hover:text-ink',
                ].join(' ')}
              >
                <ChiliIcon size={14} className={spicy ? 'text-spicy' : 'opacity-65'} />
                <span>{spicy ? 'Острое (вкл)' : 'Не острое'}</span>
              </button>
            </div>

            {/* Фото + загрузка / удаление */}
            <div className="flex items-center gap-3">
              <div className="photo-frame relative size-20 shrink-0 overflow-hidden rounded-[16px]">
                {draft.image ? (
                  <img
                    src={dishThumbUrl(draft.image)}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="grid size-full place-items-center text-[11px] text-subtle">
                    Без фото
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="press liquid-glass liquid-glass-interactive inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-ink disabled:opacity-50"
                  >
                    {uploading ? (
                      <Loader2 size={13} className="animate-spin" aria-hidden />
                    ) : (
                      <ImagePlus size={13} strokeWidth={1.85} aria-hidden />
                    )}
                    <span>{uploading ? 'Сжатие...' : 'Загрузить фото'}</span>
                  </button>

                  {draft.image && (
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, image: '' }))}
                      className="press liquid-glass inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium text-muted hover:text-ink"
                    >
                      <ImageOff size={12} strokeWidth={1.85} aria-hidden />
                      <span>Убрать</span>
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  value={draft.image}
                  onChange={(e) => setDraft((prev) => ({ ...prev, image: e.target.value.trim() }))}
                  placeholder="URL фото или Unsplash ID (пусто = без фото)"
                  className="liquid-glass h-8 w-full rounded-[10px] px-2.5 text-[12px] text-ink outline-none placeholder:text-subtle"
                />
              </div>
            </div>

            {/* Цена, Категория и Порядок сортировки */}
            <div className="grid grid-cols-12 gap-2">
              <label className="col-span-4 block">
                <span className="text-[11px] font-medium text-subtle">Цена (₸)</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={10}
                  value={draft.price}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      price: Math.max(0, Number.parseInt(e.target.value || '0', 10) || 0),
                    }))
                  }
                  className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-2.5 text-[14.5px] font-semibold text-ink tabular outline-none focus:border-hairline-strong"
                />
              </label>

              <label className="col-span-5 block">
                <span className="text-[11px] font-medium text-subtle">Категория</span>
                <select
                  value={draft.category}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, category: e.target.value as CategoryId }))
                  }
                  className="liquid-glass mt-1 h-10 w-full rounded-[12px] bg-transparent px-2 text-[13px] font-medium text-ink outline-none focus:border-hairline-strong"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id} className="bg-[#131316] text-white">
                      {cat.name.ru}
                    </option>
                  ))}
                </select>
              </label>

              <label className="col-span-3 block">
                <span className="text-[11px] font-medium text-subtle">Порядок</span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={draft.sortOrder ?? 0}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      sortOrder: Number.parseInt(e.target.value || '0', 10) || 0,
                    }))
                  }
                  className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-2.5 text-[13.5px] font-medium text-ink tabular outline-none focus:border-hairline-strong"
                />
              </label>
            </div>

            {/* Переключатель языка RU / KZ / EN для названия и состава */}
            <div className="rounded-[18px] border border-hairline p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-subtle">Название и состав</span>
                <div className="inline-flex rounded-full border border-hairline p-0.5">
                  {EDIT_LANGS.map((item) => {
                    const active = editLang === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => setEditLang(item.code)}
                        className={[
                          'cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          active ? 'bg-active-bg text-active-ink' : 'text-muted hover:text-ink',
                        ].join(' ')}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <input
                type="text"
                value={draft.name[editLang]}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    name: { ...prev.name, [editLang]: e.target.value },
                  }))
                }
                placeholder={`Название блюда (${editLang.toUpperCase()})`}
                className="liquid-glass mt-2.5 h-10 w-full rounded-[12px] px-3 text-[14px] font-medium text-ink outline-none placeholder:text-subtle focus:border-hairline-strong"
              />

              <textarea
                rows={3}
                value={draft.description[editLang]}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    description: { ...prev.description, [editLang]: e.target.value },
                  }))
                }
                placeholder={`Состав и описание (${editLang.toUpperCase()}, можно оставить пустым)`}
                className="liquid-glass mt-2 w-full rounded-[12px] p-3 text-[13.5px] leading-[1.45] text-ink outline-none placeholder:text-subtle focus:border-hairline-strong"
              />
            </div>

            {/* Варианты выбора мяса / размера */}
            <div className="rounded-[18px] border border-hairline p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-subtle">
                  Варианты (мясо / размер / объём)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(!draft.variants || draft.variants.length === 0) && (
                    <button
                      type="button"
                      onClick={addStandardMeatVariants}
                      className="press liquid-glass cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium text-ink"
                    >
                      + Шаблон мяса
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        variants: [
                          ...(prev.variants ?? []),
                          {
                            label: { ru: 'Стандарт', kz: 'Стандарт', en: 'Standard' },
                            price: prev.price,
                          },
                        ],
                      }))
                    }
                    className="press liquid-glass inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-ink"
                  >
                    <Plus size={11} strokeWidth={2.2} aria-hidden />
                    <span>Вариант</span>
                  </button>
                  {draft.variants && draft.variants.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, variants: [] }))}
                      className="press cursor-pointer rounded-full px-2 py-1 text-[11px] text-subtle hover:text-ink"
                    >
                      Очистить
                    </button>
                  )}
                </div>
              </div>

              {draft.variants && draft.variants.length > 0 && (
                <div className="mt-2.5 space-y-2">
                  {draft.variants.map((variant, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={variant.label[editLang]}
                        onChange={(e) => updateVariantLabel(idx, e.target.value)}
                        placeholder={`Вариант (${editLang.toUpperCase()})`}
                        className="liquid-glass h-9 min-w-0 flex-1 rounded-[10px] px-2.5 text-[13px] text-ink outline-none"
                      />
                      <input
                        type="number"
                        inputMode="numeric"
                        value={variant.price}
                        onChange={(e) => updateVariantPrice(idx, e.target.value)}
                        className="liquid-glass h-9 w-24 rounded-[10px] px-2.5 text-[13px] font-semibold text-ink tabular outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeVariant(idx)}
                        aria-label="Удалить вариант"
                        className="press grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-subtle hover:text-ink"
                      >
                        <X size={14} aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Полное управление добавками (Addons) */}
            <div className="rounded-[18px] border border-hairline p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-subtle">
                  Платные добавки к блюду ({draft.addons?.length ?? 0})
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(!draft.addons || draft.addons.length === 0) && (
                    <button
                      type="button"
                      onClick={addDonerAddonsPreset}
                      className="press liquid-glass cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium text-ink"
                    >
                      + Шаблон донера
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={addCustomAddon}
                    className="press liquid-glass inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-ink"
                  >
                    <Plus size={11} strokeWidth={2.2} aria-hidden />
                    <span>Добавка</span>
                  </button>
                  {draft.addons && draft.addons.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, addons: [], hasDonerExtras: false }))
                      }
                      className="press cursor-pointer rounded-full px-2 py-1 text-[11px] text-subtle hover:text-ink"
                    >
                      Убрать все
                    </button>
                  )}
                </div>
              </div>

              {draft.addons && draft.addons.length > 0 && (
                <div className="mt-2.5 space-y-2">
                  {draft.addons.map((addon, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={addon.name[editLang]}
                        onChange={(e) => updateAddonName(idx, e.target.value)}
                        placeholder={`Добавка (${editLang.toUpperCase()})`}
                        className="liquid-glass h-9 min-w-0 flex-1 rounded-[10px] px-2.5 text-[13px] text-ink outline-none"
                      />
                      <input
                        type="number"
                        inputMode="numeric"
                        value={addon.price}
                        onChange={(e) => updateAddonPrice(idx, e.target.value)}
                        className="liquid-glass h-9 w-24 rounded-[10px] px-2.5 text-[13px] font-semibold text-ink tabular outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeAddon(idx)}
                        aria-label="Удалить добавку"
                        className="press grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-subtle hover:text-ink"
                      >
                        <X size={14} aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* КБЖУ */}
            <div>
              <span className="text-[11.5px] font-medium text-subtle">
                КБЖУ на порцию (необязательно)
              </span>
              <div className="mt-1.5 grid grid-cols-4 gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="ккал"
                  value={draft.calories ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      calories: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  className="liquid-glass h-9 rounded-[10px] px-2.5 text-[12.5px] text-ink tabular outline-none placeholder:text-subtle"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  placeholder="Белки"
                  value={draft.protein ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      protein: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  className="liquid-glass h-9 rounded-[10px] px-2.5 text-[12.5px] text-ink tabular outline-none placeholder:text-subtle"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  placeholder="Жиры"
                  value={draft.fat ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      fat: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  className="liquid-glass h-9 rounded-[10px] px-2.5 text-[12.5px] text-ink tabular outline-none placeholder:text-subtle"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  placeholder="Углев."
                  value={draft.carbs ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      carbs: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  className="liquid-glass h-9 rounded-[10px] px-2.5 text-[12.5px] text-ink tabular outline-none placeholder:text-subtle"
                />
              </div>
            </div>
          </div>

          {/* Нижняя панель действий: Удалить / Дублировать / Сохранить */}
          <div className="flex shrink-0 items-center gap-2 border-t border-hairline px-4 pt-3 pb-[calc(14px+env(safe-area-inset-bottom,0px))] md:px-5 md:pb-4">
            {!isNew && (
              <>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDelete()}
                  title="Удалить блюдо"
                  className={[
                    'press inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold',
                    confirmDelete
                      ? 'border border-spicy-border bg-spicy-bg text-spicy'
                      : 'liquid-glass text-muted hover:text-ink',
                  ].join(' ')}
                >
                  <Trash2 size={15} strokeWidth={1.9} aria-hidden />
                  {confirmDelete && <span>Удалить?</span>}
                </button>

                {!confirmDelete && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDuplicate()}
                    title="Дублировать блюдо"
                    className="press liquid-glass grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:text-ink"
                  >
                    <Copy size={15} strokeWidth={1.9} aria-hidden />
                  </button>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={saving || uploading}
              className="press flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-active-bg px-5 text-[14px] font-semibold text-active-ink disabled:opacity-50"
            >
              {saving && <Loader2 size={15} className="animate-spin" aria-hidden />}
              <span>{isNew ? 'Добавить в меню' : 'Сохранить'}</span>
            </button>
          </div>
        </form>
      )}
    </ResponsiveSheet>
  );
});
