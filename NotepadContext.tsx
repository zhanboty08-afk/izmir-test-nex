import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Dish } from '../data/menu';
import { useLanguage, type Lang, type UIStrings } from '../i18n/translations';
import { formatPrice, getDishAddons, isDishAvailable } from '../lib/menu';
import { readTableNumberFromUrl, trackAnalyticsEvent } from '../services/analyticsService';
import { useMenuData } from './MenuDataContext';

export interface NotepadEntry {
  key: string;
  dishId: string;
  variantIndex: number | null;
  addonIndices: number[];
  qty: number;
}

export interface ResolvedNotepadItem {
  entry: NotepadEntry;
  dish: Dish;
  unitPrice: number;
  linePrice: number;
  variantLabel: string | null;
  addonLabels: string[];
}

interface NotepadContextValue {
  entries: NotepadEntry[];
  resolvedItems: ResolvedNotepadItem[];
  dishQtyMap: Map<string, number>;
  totalCount: number;
  subtotal: number;
  serviceAmount: number;
  estimatedTotal: number;
  tableNumber: string | null;
  notepadOpen: boolean;
  waiterModeOpen: boolean;
  setNotepadOpen: (open: boolean) => void;
  setWaiterModeOpen: (open: boolean) => void;
  getDishQty: (dishId: string) => number;
  addConfiguredDish: (
    dish: Dish,
    variantIndex: number | null,
    addonIndices: number[],
    qty?: number,
  ) => void;
  incrementDishQuick: (dish: Dish) => void;
  decrementDishQuick: (dishId: string) => void;
  updateEntryQty: (key: string, delta: number) => void;
  clearNotepad: () => void;
  buildFormattedOrderText: (restaurantName: string, t: UIStrings, lang: Lang) => string;
}

const LS_NOTEPAD_KEY = 'izmir-guest-notepad-v1';

export function makeNotepadKey(
  dishId: string,
  variantIndex: number | null,
  addonIndices: number[],
): string {
  const sortedAddons = [...addonIndices].sort((a, b) => a - b);
  return `${dishId}::${variantIndex ?? -1}::${sortedAddons.join(',')}`;
}

function readInitialEntries(): NotepadEntry[] {
  try {
    const raw = window.localStorage.getItem(LS_NOTEPAD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as NotepadEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e) => e && typeof e.dishId === 'string' && e.qty > 0);
  } catch {
    return [];
  }
}

const NotepadContext = createContext<NotepadContextValue | null>(null);

export function NotepadProvider({ children }: { children: ReactNode }) {
  const { lang } = useLanguage();
  const { dishMap, settings } = useMenuData();

  const [entries, setEntries] = useState<NotepadEntry[]>(readInitialEntries);
  const [tableNumber] = useState<string | null>(() => readTableNumberFromUrl());
  const [notepadOpen, setNotepadOpen] = useState(false);
  const [waiterModeOpen, setWaiterModeOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(LS_NOTEPAD_KEY, JSON.stringify(entries));
    } catch {
      // ignore
    }
  }, [entries]);

  const addConfiguredDish = useCallback(
    (dish: Dish, variantIndex: number | null, addonIndices: number[], qty = 1) => {
      if (!isDishAvailable(dish) || qty <= 0) return;

      const normalizedVariant =
        dish.variants && dish.variants.length > 0 ? (variantIndex ?? 0) : null;
      const cleanAddons = [...new Set(addonIndices)].sort((a, b) => a - b);
      const key = makeNotepadKey(dish.id, normalizedVariant, cleanAddons);

      setEntries((prev) => {
        const idx = prev.findIndex((item) => item.key === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + qty };
          return next;
        }
        return [
          ...prev,
          {
            key,
            dishId: dish.id,
            variantIndex: normalizedVariant,
            addonIndices: cleanAddons,
            qty,
          },
        ];
      });

      trackAnalyticsEvent({
        eventType: 'notepad_add',
        dishId: dish.id,
        language: lang,
        tableNumber,
      });
    },
    [lang, tableNumber],
  );

  const incrementDishQuick = useCallback(
    (dish: Dish) => {
      if (!isDishAvailable(dish)) return;
      setEntries((prev) => {
        // Если позиция этого блюда уже есть — увеличиваем последнюю добавленную вариацию
        for (let i = prev.length - 1; i >= 0; i--) {
          if (prev[i].dishId === dish.id) {
            const next = [...prev];
            next[i] = { ...next[i], qty: next[i].qty + 1 };
            return next;
          }
        }
        const defaultVariant = dish.variants && dish.variants.length > 0 ? 0 : null;
        const key = makeNotepadKey(dish.id, defaultVariant, []);
        return [
          ...prev,
          {
            key,
            dishId: dish.id,
            variantIndex: defaultVariant,
            addonIndices: [],
            qty: 1,
          },
        ];
      });

      trackAnalyticsEvent({
        eventType: 'notepad_add',
        dishId: dish.id,
        language: lang,
        tableNumber,
      });
    },
    [lang, tableNumber],
  );

  const decrementDishQuick = useCallback((dishId: string) => {
    setEntries((prev) => {
      for (let i = prev.length - 1; i >= 0; i--) {
        if (prev[i].dishId === dishId) {
          const next = [...prev];
          if (next[i].qty <= 1) {
            next.splice(i, 1);
          } else {
            next[i] = { ...next[i], qty: next[i].qty - 1 };
          }
          return next;
        }
      }
      return prev;
    });
  }, []);

  const updateEntryQty = useCallback((key: string, delta: number) => {
    setEntries((prev) => {
      const idx = prev.findIndex((item) => item.key === key);
      if (idx < 0) return prev;
      const nextQty = prev[idx].qty + delta;
      if (nextQty <= 0) {
        return prev.filter((item) => item.key !== key);
      }
      const next = [...prev];
      next[idx] = { ...next[idx], qty: nextQty };
      return next;
    });
  }, []);

  const clearNotepad = useCallback(() => {
    setEntries([]);
    setWaiterModeOpen(false);
  }, []);

  const dishQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of entries) {
      const dish = dishMap.get(entry.dishId);
      if (!dish || !isDishAvailable(dish)) continue;
      map.set(entry.dishId, (map.get(entry.dishId) ?? 0) + entry.qty);
    }
    return map;
  }, [entries, dishMap]);

  const getDishQty = useCallback(
    (dishId: string) => dishQtyMap.get(dishId) ?? 0,
    [dishQtyMap],
  );

  const resolvedItems = useMemo<ResolvedNotepadItem[]>(() => {
    const list: ResolvedNotepadItem[] = [];
    for (const entry of entries) {
      const dish = dishMap.get(entry.dishId);
      if (!dish || !isDishAvailable(dish)) continue;

      const variant =
        entry.variantIndex !== null && dish.variants?.[entry.variantIndex]
          ? dish.variants[entry.variantIndex]
          : null;
      const basePrice = variant ? variant.price : dish.price;

      const addonsPool = getDishAddons(dish);
      const selectedAddons = entry.addonIndices
        .map((idx) => addonsPool[idx])
        .filter((a): a is NonNullable<typeof a> => Boolean(a));

      const addonsSum = selectedAddons.reduce((sum, addon) => sum + addon.price, 0);
      const unitPrice = basePrice + addonsSum;

      list.push({
        entry,
        dish,
        unitPrice,
        linePrice: unitPrice * entry.qty,
        variantLabel: variant ? variant.label[lang] : null,
        addonLabels: selectedAddons.map((a) => a.name[lang]),
      });
    }
    return list;
  }, [entries, dishMap, lang]);

  const { totalCount, subtotal, serviceAmount, estimatedTotal } = useMemo(() => {
    let count = 0;
    let sub = 0;
    for (const item of resolvedItems) {
      count += item.entry.qty;
      sub += item.linePrice;
    }
    const srv = Math.round((sub * settings.servicePercent) / 100);
    return {
      totalCount: count,
      subtotal: sub,
      serviceAmount: srv,
      estimatedTotal: sub + srv,
    };
  }, [resolvedItems, settings.servicePercent]);

  const buildFormattedOrderText = useCallback(
    (restaurantName: string, t: UIStrings, activeLang: Lang) => {
      const lines: string[] = [t.notepad.orderHeaderCopy(restaurantName, tableNumber), ''];
      resolvedItems.forEach((item, idx) => {
        const details = [item.variantLabel, ...item.addonLabels.map((a) => `+ ${a}`)]
          .filter(Boolean)
          .join(', ');
        const suffix = details ? ` (${details})` : '';
        lines.push(
          `${idx + 1}. ${item.dish.name[activeLang]}${suffix} × ${item.entry.qty} — ${formatPrice(item.linePrice, activeLang)}`,
        );
      });
      lines.push('');
      lines.push(`${t.notepad.subtotalLabel}: ${formatPrice(subtotal, activeLang)}`);
      lines.push(
        `${t.notepad.serviceLabel(settings.servicePercent)}: ${formatPrice(serviceAmount, activeLang)}`,
      );
      lines.push(`${t.notepad.estimatedTotalLabel}: ${formatPrice(estimatedTotal, activeLang)}`);
      return lines.join('\n');
    },
    [resolvedItems, tableNumber, subtotal, serviceAmount, estimatedTotal, settings.servicePercent],
  );

  const value = useMemo<NotepadContextValue>(
    () => ({
      entries,
      resolvedItems,
      dishQtyMap,
      totalCount,
      subtotal,
      serviceAmount,
      estimatedTotal,
      tableNumber,
      notepadOpen,
      waiterModeOpen,
      setNotepadOpen,
      setWaiterModeOpen,
      getDishQty,
      addConfiguredDish,
      incrementDishQuick,
      decrementDishQuick,
      updateEntryQty,
      clearNotepad,
      buildFormattedOrderText,
    }),
    [
      entries,
      resolvedItems,
      dishQtyMap,
      totalCount,
      subtotal,
      serviceAmount,
      estimatedTotal,
      tableNumber,
      notepadOpen,
      waiterModeOpen,
      getDishQty,
      addConfiguredDish,
      incrementDishQuick,
      decrementDishQuick,
      updateEntryQty,
      clearNotepad,
      buildFormattedOrderText,
    ],
  );

  return <NotepadContext.Provider value={value}>{children}</NotepadContext.Provider>;
}

export function useNotepad(): NotepadContextValue {
  const ctx = useContext(NotepadContext);
  if (!ctx) throw new Error('useNotepad must be used within NotepadProvider');
  return ctx;
}
