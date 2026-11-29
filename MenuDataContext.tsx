import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Category, Dish } from '../data/menu';
import { isDishSpicy } from '../lib/menu';
import {
  deleteCategoryRemote,
  deleteDishRemote,
  fetchMenuSnapshot,
  importBaseMenuToSupabase,
  readLocalSnapshot,
  saveCategoriesRemote,
  saveDishRemote,
  saveRestaurantSettingsRemote,
  type RestaurantSettings,
} from '../services/menuService';

interface MenuDataContextValue {
  settings: RestaurantSettings;
  categories: Category[];
  dishes: Dish[];
  dishMap: Map<string, Dish>;
  categoryMap: Map<string, Category>;
  loading: boolean;
  isRemoteEmpty: boolean;
  source: 'supabase' | 'local';
  refresh: () => Promise<void>;
  toggleDishAvailability: (dishId: string) => Promise<void>;
  toggleDishSpicy: (dishId: string) => Promise<void>;
  saveDish: (dish: Dish) => Promise<void>;
  deleteDish: (dishId: string) => Promise<void>;
  saveCategory: (category: Category) => Promise<void>;
  moveCategory: (categoryId: string, direction: -1 | 1) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  saveSettings: (next: RestaurantSettings) => Promise<void>;
  importBaseMenu: () => Promise<{ categoriesCount: number; dishesCount: number }>;
}

const MenuDataContext = createContext<MenuDataContextValue | null>(null);

export function MenuDataProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => readLocalSnapshot(), []);
  const [settings, setSettings] = useState<RestaurantSettings>(initial.settings);
  const [categories, setCategories] = useState<Category[]>(initial.categories);
  const [dishes, setDishes] = useState<Dish[]>(initial.dishes);
  const [loading, setLoading] = useState(false);
  const [isRemoteEmpty, setIsRemoteEmpty] = useState(false);
  const [source, setSource] = useState<'supabase' | 'local'>('local');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await fetchMenuSnapshot();
      setSettings(snap.settings);
      setCategories(snap.categories);
      setDishes(snap.dishes);
      setIsRemoteEmpty(snap.isRemoteEmpty);
      setSource(snap.source);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key?.startsWith('izmir-local-')) {
        const snap = readLocalSnapshot();
        setSettings(snap.settings);
        setCategories(snap.categories);
        setDishes(snap.dishes);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggleDishAvailability = useCallback(
    async (dishId: string) => {
      let updatedDish: Dish | null = null;
      let nextSnapshot: Dish[] = [];
      let prevSnapshot: Dish[] = [];

      setDishes((prev) => {
        prevSnapshot = prev;
        nextSnapshot = prev.map((item) => {
          if (item.id !== dishId) return item;
          updatedDish = { ...item, isAvailable: item.isAvailable === false };
          return updatedDish;
        });
        return nextSnapshot;
      });

      if (!updatedDish) return;
      try {
        await saveDishRemote(updatedDish, nextSnapshot, categories);
        setIsRemoteEmpty(false);
      } catch (err) {
        setDishes(prevSnapshot);
        throw err;
      }
    },
    [categories],
  );

  const toggleDishSpicy = useCallback(
    async (dishId: string) => {
      let updatedDish: Dish | null = null;
      let nextSnapshot: Dish[] = [];
      let prevSnapshot: Dish[] = [];

      setDishes((prev) => {
        prevSnapshot = prev;
        nextSnapshot = prev.map((item) => {
          if (item.id !== dishId) return item;
          const nextSpicy = !isDishSpicy(item);
          updatedDish = {
            ...item,
            isSpicy: nextSpicy,
            tags: nextSpicy ? ['spicy'] : [],
          };
          return updatedDish;
        });
        return nextSnapshot;
      });

      if (!updatedDish) return;
      try {
        await saveDishRemote(updatedDish, nextSnapshot, categories);
        setIsRemoteEmpty(false);
      } catch (err) {
        setDishes(prevSnapshot);
        throw err;
      }
    },
    [categories],
  );

  const saveDish = useCallback(
    async (dish: Dish) => {
      const normalized: Dish = {
        ...dish,
        isSpicy: Boolean(dish.isSpicy),
        tags: dish.isSpicy ? ['spicy'] : [],
      };

      let nextSnapshot: Dish[] = [];
      let prevSnapshot: Dish[] = [];

      setDishes((prev) => {
        prevSnapshot = prev;
        const exists = prev.some((item) => item.id === normalized.id);
        nextSnapshot = exists
          ? prev.map((item) => (item.id === normalized.id ? normalized : item))
          : [normalized, ...prev];
        return nextSnapshot;
      });

      try {
        await saveDishRemote(normalized, nextSnapshot, categories);
        setIsRemoteEmpty(false);
      } catch (err) {
        setDishes(prevSnapshot);
        throw err;
      }
    },
    [categories],
  );

  const deleteDish = useCallback(
    async (dishId: string) => {
      let nextSnapshot: Dish[] = [];
      let prevSnapshot: Dish[] = [];

      setDishes((prev) => {
        prevSnapshot = prev;
        nextSnapshot = prev.filter((item) => item.id !== dishId);
        return nextSnapshot;
      });

      try {
        await deleteDishRemote(dishId, nextSnapshot, categories);
        setIsRemoteEmpty(false);
      } catch (err) {
        setDishes(prevSnapshot);
        throw err;
      }
    },
    [categories],
  );

  const saveCategory = useCallback(async (category: Category) => {
    let nextCategories: Category[] = [];
    let prevCategories: Category[] = [];

    setCategories((prev) => {
      prevCategories = prev;
      const exists = prev.some((c) => c.id === category.id);
      const list = exists
        ? prev.map((c) => (c.id === category.id ? category : c))
        : [...prev, { ...category, sortOrder: prev.length }];
      nextCategories = list.map((c, idx) => ({ ...c, sortOrder: idx }));
      return nextCategories;
    });

    try {
      await saveCategoriesRemote(nextCategories);
      setIsRemoteEmpty(false);
    } catch (err) {
      setCategories(prevCategories);
      throw err;
    }
  }, []);

  const moveCategory = useCallback(async (categoryId: string, direction: -1 | 1) => {
    let nextCategories: Category[] = [];
    let prevCategories: Category[] = [];

    setCategories((prev) => {
      prevCategories = prev;
      const idx = prev.findIndex((c) => c.id === categoryId);
      const target = idx + direction;
      if (idx < 0 || target < 0 || target >= prev.length) {
        nextCategories = prev;
        return prev;
      }
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      nextCategories = copy.map((c, i) => ({ ...c, sortOrder: i }));
      return nextCategories;
    });

    if (nextCategories === prevCategories) return;
    try {
      await saveCategoriesRemote(nextCategories);
    } catch (err) {
      setCategories(prevCategories);
      throw err;
    }
  }, []);

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      const prevCategories = categories;
      const prevDishes = dishes;
      const nextCategories = categories
        .filter((c) => c.id !== categoryId)
        .map((c, idx) => ({ ...c, sortOrder: idx }));
      const nextDishes = dishes.filter((d) => d.category !== categoryId);

      setCategories(nextCategories);
      setDishes(nextDishes);

      try {
        await deleteCategoryRemote(categoryId, nextCategories, nextDishes);
      } catch (err) {
        setCategories(prevCategories);
        setDishes(prevDishes);
        throw err;
      }
    },
    [categories, dishes],
  );

  const saveSettings = useCallback(
    async (next: RestaurantSettings) => {
      const prev = settings;
      setSettings(next);
      try {
        await saveRestaurantSettingsRemote(next);
      } catch (err) {
        setSettings(prev);
        throw err;
      }
    },
    [settings],
  );

  const importBaseMenu = useCallback(async () => {
    const result = await importBaseMenuToSupabase();
    await refresh();
    return result;
  }, [refresh]);

  const dishMap = useMemo(() => new Map(dishes.map((d) => [d.id, d])), [dishes]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const value = useMemo<MenuDataContextValue>(
    () => ({
      settings,
      categories,
      dishes,
      dishMap,
      categoryMap,
      loading,
      isRemoteEmpty,
      source,
      refresh,
      toggleDishAvailability,
      toggleDishSpicy,
      saveDish,
      deleteDish,
      saveCategory,
      moveCategory,
      deleteCategory,
      saveSettings,
      importBaseMenu,
    }),
    [
      settings,
      categories,
      dishes,
      dishMap,
      categoryMap,
      loading,
      isRemoteEmpty,
      source,
      refresh,
      toggleDishAvailability,
      toggleDishSpicy,
      saveDish,
      deleteDish,
      saveCategory,
      moveCategory,
      deleteCategory,
      saveSettings,
      importBaseMenu,
    ],
  );

  return <MenuDataContext.Provider value={value}>{children}</MenuDataContext.Provider>;
}

export function useMenuData(): MenuDataContextValue {
  const ctx = useContext(MenuDataContext);
  if (!ctx) throw new Error('useMenuData must be used within MenuDataProvider');
  return ctx;
}
