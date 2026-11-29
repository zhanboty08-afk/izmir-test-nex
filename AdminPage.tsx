import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  DatabaseBackup,
  Loader2,
  Lock,
  LogOut,
  Plus,
  QrCode,
  Search,
  Settings2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { Dish } from '../data/menu';
import { useMenuData } from '../context/MenuDataContext';
import { dishThumbUrl, formatPrice, isDishAvailable, isDishSpicy } from '../lib/menu';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { ChiliIcon } from '../components/SpicyBadge';
import { useToast } from '../components/Toast';
import { AdminCategoriesManager } from '../components/admin/AdminCategoriesManager';
import { AdminDishEditorSheet } from '../components/admin/AdminDishEditorSheet';
import { AdminQrTab } from '../components/admin/AdminQrTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AnalyticsTab } from '../components/admin/AnalyticsTab';

interface AdminPageProps {
  onBackToMenu: () => void;
}

type AdminTab = 'menu' | 'analytics' | 'qr' | 'settings';
type MenuSubMode = 'dishes' | 'categories';
type QuickStatusFilter = 'all' | 'stop' | 'spicy';

const SS_DEMO_AUTH_KEY = 'izmir-admin-demo-auth';

export function AdminPage({ onBackToMenu }: AdminPageProps) {
  const {
    settings,
    categories,
    dishes,
    categoryMap,
    isRemoteEmpty,
    toggleDishAvailability,
    toggleDishSpicy,
    saveDish,
    deleteDish,
    importBaseMenu,
  } = useMenuData();
  const { showToast } = useToast();

  const [session, setSession] = useState<Session | null>(null);
  const [demoAuthenticated, setDemoAuthenticated] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(SS_DEMO_AUTH_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [authChecking, setAuthChecking] = useState<boolean>(isSupabaseConfigured);

  // Поля формы входа
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Рабочее состояние админки
  const [activeTab, setActiveTab] = useState<AdminTab>('menu');
  const [subMode, setSubMode] = useState<MenuSubMode>('dishes');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<QuickStatusFilter>('all');
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [isCreatingDish, setIsCreatingDish] = useState(false);
  const [migrating, setMigrating] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const isAuthenticated = Boolean(session) || demoAuthenticated;
  const isCloudAuthed = Boolean(session) && isSupabaseConfigured;
  const allowDemoPreview =
    !isSupabaseConfigured ||
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('demo') === '1');

  const handleSignIn = async (event: FormEvent) => {
    event.preventDefault();
    setAuthError(null);

    if (!isSupabaseConfigured || !supabase) {
      enterDemoMode();
      return;
    }

    setSigningIn(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(
          'Неверный email или пароль. Создайте администратора в Supabase → Authentication → Users → Add user.',
        );
      } else {
        try {
          window.sessionStorage.removeItem(SS_DEMO_AUTH_KEY);
        } catch {
          // ignore
        }
        setDemoAuthenticated(false);
        showToast('Вход в облако Supabase выполнен');
      }
    } catch {
      setAuthError('Ошибка соединения с Supabase Auth.');
    } finally {
      setSigningIn(false);
    }
  };

  const enterDemoMode = () => {
    try {
      window.sessionStorage.setItem(SS_DEMO_AUTH_KEY, '1');
    } catch {
      // ignore
    }
    setDemoAuthenticated(true);
    showToast('Открыт локальный демо-режим (изменения в памяти браузера)');
  };

  const switchToCloudLogin = () => {
    try {
      window.sessionStorage.removeItem(SS_DEMO_AUTH_KEY);
    } catch {
      // ignore
    }
    setDemoAuthenticated(false);
  };

  const handleLogout = async () => {
    try {
      window.sessionStorage.removeItem(SS_DEMO_AUTH_KEY);
    } catch {
      // ignore
    }
    setDemoAuthenticated(false);
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    showToast('Вы вышли из панели управления');
  };

  const handleMigrate = async () => {
    setMigrating(true);
    try {
      const res = await importBaseMenu();
      showToast(
        isCloudAuthed
          ? `Импортировано в Supabase: ${res.categoriesCount} категорий и ${res.dishesCount} блюд`
          : `Локальное меню сброшено к базовому (${res.dishesCount} блюд)`,
      );
    } catch {
      showToast('Ошибка миграции — проверьте выполнение supabase/schema.sql');
    } finally {
      setMigrating(false);
    }
  };

  const stopListCount = useMemo(
    () => dishes.filter((d) => !isDishAvailable(d)).length,
    [dishes],
  );

  const spicyCount = useMemo(
    () => dishes.filter((d) => isDishSpicy(d)).length,
    [dishes],
  );

  const filteredDishes = useMemo(() => {
    const q = search.trim().toLocaleLowerCase().replaceAll('ё', 'е');
    return dishes.filter((dish) => {
      if (statusFilter === 'stop' && isDishAvailable(dish)) return false;
      if (statusFilter === 'spicy' && !isDishSpicy(dish)) return false;
      if (categoryFilter !== 'all' && dish.category !== categoryFilter) return false;
      if (!q) return true;
      const haystack = `${dish.name.ru} ${dish.name.kz} ${dish.name.en} ${dish.description.ru}`
        .toLocaleLowerCase()
        .replaceAll('ё', 'е');
      return haystack.includes(q);
    });
  }, [dishes, statusFilter, categoryFilter, search]);

  if (authChecking) {
    return (
      <div className="app-canvas grid min-h-[100svh] place-items-center text-ink">
        <Loader2 size={22} className="animate-spin text-muted" />
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Экран входа (Login)                                                */
  /* ------------------------------------------------------------------ */
  if (!isAuthenticated) {
    return (
      <div className="app-canvas flex min-h-[100svh] flex-col justify-between px-4 pt-[calc(14px+env(safe-area-inset-top,0px))] pb-[calc(24px+env(safe-area-inset-bottom,0px))] text-ink">
        <div className="mx-auto w-full max-w-[400px]">
          <button
            type="button"
            onClick={onBackToMenu}
            className="press liquid-glass liquid-glass-interactive inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium text-ink"
          >
            <ArrowLeft size={15} strokeWidth={1.85} aria-hidden />
            <span>В меню гостя</span>
          </button>
        </div>

        <div className="mx-auto my-8 w-full max-w-[400px]">
          <div className="liquid-sheet rounded-[28px] p-6">
            <div className="flex items-center gap-3">
              <span className="liquid-glass grid size-11 shrink-0 place-items-center rounded-full text-ink">
                <Lock size={18} strokeWidth={1.8} aria-hidden />
              </span>
              <div>
                <p className="text-[11px] font-semibold tracking-[0.06em] text-subtle uppercase">
                  {settings.name} · Admin
                </p>
                <h1 className="text-[20px] leading-tight font-semibold tracking-[-0.025em] text-ink">
                  Панель управляющего
                </h1>
              </div>
            </div>

            {isSupabaseConfigured ? (
              <form onSubmit={handleSignIn} className="mt-5 space-y-3">
                <label className="block">
                  <span className="text-[11.5px] font-medium text-subtle">Email администратора</span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@izmir.kz"
                    className="liquid-glass mt-1 h-11 w-full rounded-[14px] px-3.5 text-[14px] text-ink outline-none placeholder:text-subtle focus:border-hairline-strong"
                  />
                </label>

                <label className="block">
                  <span className="text-[11.5px] font-medium text-subtle">Пароль</span>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="liquid-glass mt-1 h-11 w-full rounded-[14px] px-3.5 text-[14px] text-ink outline-none placeholder:text-subtle focus:border-hairline-strong"
                  />
                </label>

                {authError && (
                  <p className="rounded-[12px] border border-hairline-strong px-3 py-2 text-[12.5px] leading-[1.45] text-ink">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={signingIn}
                  className="press mt-2 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-active-bg text-[14px] font-semibold text-active-ink disabled:opacity-50"
                >
                  {signingIn && <Loader2 size={16} className="animate-spin" aria-hidden />}
                  <span>Войти и управлять базой Supabase</span>
                </button>

                {allowDemoPreview && (
                  <button
                    type="button"
                    onClick={enterDemoMode}
                    className="press liquid-glass liquid-glass-interactive flex h-10 w-full cursor-pointer items-center justify-center rounded-full px-4 text-[12.5px] font-medium text-muted hover:text-ink"
                  >
                    Локальный демо-режим (только на этом устройстве)
                  </button>
                )}
              </form>
            ) : (
              <div className="mt-5 space-y-3">
                <div className="rounded-[16px] border border-hairline p-3.5 text-[12.5px] leading-[1.5] text-muted">
                  Ключи Supabase ещё не заданы. В демо-режиме все изменения стоп-листа, остроты, цен
                  и категорий работают и сохраняются в браузере.
                </div>

                <button
                  type="button"
                  onClick={enterDemoMode}
                  className="press flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-active-bg px-4 text-[14px] font-semibold text-active-ink"
                >
                  Войти в локальный демо-режим
                </button>
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-[11.5px] text-subtle">
          {settings.name} Digital Menu · Полное управление меню
        </p>
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Основной интерфейс управляющего (/admin)                           */
  /* ------------------------------------------------------------------ */
  return (
    <div className="app-canvas min-h-[100svh] text-ink">
      {/* Липкая мобильная шапка */}
      <header className="sticky-glass-bar sticky top-0 z-30 border-b border-hairline pt-[calc(10px+env(safe-area-inset-top,0px))] pb-2.5">
        <div className="mx-auto w-full max-w-[680px] px-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={onBackToMenu}
                aria-label="Назад в меню"
                className="press liquid-glass liquid-glass-interactive grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink"
              >
                <ArrowLeft size={16} strokeWidth={1.9} aria-hidden />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-[16px] leading-tight font-semibold tracking-[-0.02em] text-ink">
                  {settings.name} · Управление
                </h1>
                <p className="truncate text-[11px] text-subtle tabular">
                  {dishes.length} блюд · Стоп: {stopListCount} · Острых: {spicyCount}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label="Выйти"
              className="press liquid-glass liquid-glass-interactive inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-muted hover:text-ink"
            >
              <LogOut size={14} strokeWidth={1.9} aria-hidden />
              <span className="hidden sm:inline">Выйти</span>
            </button>
          </div>

          {/* Навигация по 4 главным вкладкам */}
          <div className="mt-2.5 grid grid-cols-4 gap-1 rounded-full border border-hairline bg-canvas/55 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className={[
                'press inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-full px-1.5 text-[11.5px] font-semibold sm:text-[12px]',
                activeTab === 'menu' ? 'bg-active-bg text-active-ink' : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <UtensilsCrossed size={13} strokeWidth={2} aria-hidden className="shrink-0" />
              <span className="truncate">Меню</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={[
                'press inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-full px-1.5 text-[11.5px] font-semibold sm:text-[12px]',
                activeTab === 'analytics'
                  ? 'bg-active-bg text-active-ink'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <BarChart3 size={13} strokeWidth={2} aria-hidden className="shrink-0" />
              <span className="truncate">Стат.</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('qr')}
              className={[
                'press inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-full px-1.5 text-[11.5px] font-semibold sm:text-[12px]',
                activeTab === 'qr' ? 'bg-active-bg text-active-ink' : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <QrCode size={13} strokeWidth={2} aria-hidden className="shrink-0" />
              <span className="truncate">QR</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={[
                'press inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-full px-1.5 text-[11.5px] font-semibold sm:text-[12px]',
                activeTab === 'settings'
                  ? 'bg-active-bg text-active-ink'
                  : 'text-muted hover:text-ink',
              ].join(' ')}
            >
              <Settings2 size={13} strokeWidth={2} aria-hidden className="shrink-0" />
              <span className="truncate">Заведение</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[680px] px-4 pt-3.5 pb-[calc(28px+env(safe-area-inset-bottom,0px))]">
        {/* Статус подключения к БД */}
        {!isSupabaseConfigured ? (
          <div className="liquid-glass mb-3.5 flex items-start gap-2.5 rounded-[16px] px-3.5 py-2.5 text-[12px] leading-[1.45] text-muted">
            <AlertCircle size={15} strokeWidth={1.8} aria-hidden className="mt-0.5 shrink-0 text-ink" />
            <span>
              <strong className="font-semibold text-ink">Локальный режим:</strong> все изменения
              сохраняются в браузере.
            </span>
          </div>
        ) : !isCloudAuthed ? (
          <div className="liquid-glass mb-3.5 flex flex-col gap-2.5 rounded-[18px] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-[12px] leading-[1.45] text-muted">
              <AlertCircle size={15} strokeWidth={1.8} aria-hidden className="mt-0.5 shrink-0 text-ink" />
              <span>
                <strong className="font-semibold text-ink">Демо-вход без пароля:</strong> сейчас
                правки сохраняются только на этом устройстве. Чтобы записывать их в базу Supabase,
                войдите под аккаунтом администратора.
              </span>
            </div>
            <button
              type="button"
              onClick={switchToCloudLogin}
              className="press shrink-0 cursor-pointer rounded-full bg-active-bg px-3.5 py-1.5 text-[12px] font-semibold text-active-ink"
            >
              Войти в Supabase
            </button>
          </div>
        ) : (
          isRemoteEmpty && (
            <div className="liquid-glass mb-3.5 flex flex-col gap-2.5 rounded-[18px] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-[12.5px] leading-[1.45] text-muted">
                <p className="font-semibold text-ink">Таблицы Supabase пока пусты</p>
                <p>Нажмите кнопку справа (или просто отредактируйте любое блюдо) для переноса базы.</p>
              </div>
              <button
                type="button"
                disabled={migrating}
                onClick={() => void handleMigrate()}
                className="press inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-active-bg px-3.5 text-[12.5px] font-semibold text-active-ink disabled:opacity-50"
              >
                {migrating ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden />
                ) : (
                  <DatabaseBackup size={14} strokeWidth={2} aria-hidden />
                )}
                <span>Импортировать меню в Supabase</span>
              </button>
            </div>
          )
        )}

        {/* ВКЛАДКА 1: МЕНЮ, ОСТРОТА, СТОП-ЛИСТ И КАТЕГОРИИ */}
        {activeTab === 'menu' && (
          <div>
            {/* Переключатель «Блюда / Категории» */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="inline-flex rounded-full border border-hairline p-0.5">
                <button
                  type="button"
                  onClick={() => setSubMode('dishes')}
                  className={[
                    'press cursor-pointer rounded-full px-3.5 py-1 text-[12px] font-semibold tabular',
                    subMode === 'dishes'
                      ? 'bg-active-bg text-active-ink'
                      : 'text-muted hover:text-ink',
                  ].join(' ')}
                >
                  Блюда ({dishes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubMode('categories')}
                  className={[
                    'press cursor-pointer rounded-full px-3.5 py-1 text-[12px] font-semibold tabular',
                    subMode === 'categories'
                      ? 'bg-active-bg text-active-ink'
                      : 'text-muted hover:text-ink',
                  ].join(' ')}
                >
                  Категории ({categories.length})
                </button>
              </div>

              {subMode === 'dishes' && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingDish(null);
                    setIsCreatingDish(true);
                  }}
                  className="press inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-active-bg px-3.5 text-[12.5px] font-semibold text-active-ink"
                >
                  <Plus size={15} strokeWidth={2.3} aria-hidden />
                  <span>Новое блюдо</span>
                </button>
              )}
            </div>

            {subMode === 'categories' ? (
              <AdminCategoriesManager />
            ) : (
              <>
                {/* Поиск */}
                <div className="liquid-glass flex h-10 w-full items-center gap-2 rounded-full pr-2 pl-3.5">
                  <Search size={15} strokeWidth={1.7} aria-hidden className="shrink-0 text-muted" />
                  <input
                    type="search"
                    inputMode="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Найти блюдо по названию или составу..."
                    className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-subtle"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      aria-label="Очистить"
                      className="grid size-6 place-items-center rounded-full bg-hairline-strong text-ink"
                    >
                      <X size={12} strokeWidth={2.2} aria-hidden />
                    </button>
                  )}
                </div>

                {/* Быстрые фильтры: Все / Стоп-лист / Острые + категории */}
                <div className="scrollbar-none -mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4 pb-1">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={[
                      'press inline-flex h-8 shrink-0 cursor-pointer items-center rounded-full px-3 text-[12px] font-medium whitespace-nowrap',
                      statusFilter === 'all' && categoryFilter === 'all'
                        ? 'bg-active-bg font-semibold text-active-ink'
                        : 'liquid-glass text-ink/85',
                    ].join(' ')}
                  >
                    Все
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatusFilter((prev) => (prev === 'stop' ? 'all' : 'stop'))}
                    className={[
                      'press inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-medium whitespace-nowrap tabular',
                      statusFilter === 'stop'
                        ? 'bg-active-bg font-semibold text-active-ink'
                        : 'liquid-glass text-ink/85',
                    ].join(' ')}
                  >
                    <span>Стоп-лист</span>
                    <span className={statusFilter === 'stop' ? 'opacity-70' : 'text-subtle'}>
                      {stopListCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatusFilter((prev) => (prev === 'spicy' ? 'all' : 'spicy'))}
                    className={[
                      'press inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-medium whitespace-nowrap tabular',
                      statusFilter === 'spicy'
                        ? 'border border-spicy-border bg-spicy-bg font-semibold text-spicy'
                        : 'liquid-glass text-ink/85',
                    ].join(' ')}
                  >
                    <ChiliIcon size={12} className="text-spicy" />
                    <span>Острые</span>
                    <span className={statusFilter === 'spicy' ? 'opacity-80' : 'text-subtle'}>
                      {spicyCount}
                    </span>
                  </button>

                  {categories.map((cat) => {
                    const active = categoryFilter === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryFilter(active ? 'all' : cat.id)}
                        className={[
                          'press inline-flex h-8 shrink-0 cursor-pointer items-center rounded-full px-3 text-[12px] font-medium whitespace-nowrap',
                          active
                            ? 'bg-active-bg font-semibold text-active-ink'
                            : 'liquid-glass text-ink/85',
                        ].join(' ')}
                      >
                        {cat.name.ru}
                      </button>
                    );
                  })}
                </div>

                {/* Список блюд: 1 тап на перец (острота) + 1 тап на наличие (стоп-лист) + клик для полного редактирования */}
                <div className="mt-3 divide-y divide-hairline">
                  {filteredDishes.length === 0 ? (
                    <p className="py-14 text-center text-[13.5px] text-subtle">
                      По выбранному фильтру блюд не найдено.
                    </p>
                  ) : (
                    filteredDishes.map((dish) => {
                      const available = isDishAvailable(dish);
                      const spicy = isDishSpicy(dish);
                      const catName = categoryMap.get(dish.category)?.name.ru ?? '';

                      return (
                        <div
                          key={dish.id}
                          className="flex items-center justify-between gap-2.5 py-3"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setIsCreatingDish(false);
                              setEditingDish(dish);
                            }}
                            className={[
                              'press-row flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left',
                              available ? '' : 'opacity-45',
                            ].join(' ')}
                          >
                            <span className="photo-frame size-12 shrink-0 overflow-hidden rounded-[12px]">
                              {dish.image ? (
                                <img
                                  src={dishThumbUrl(dish.image)}
                                  width={48}
                                  height={48}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  className="size-full object-cover"
                                />
                              ) : null}
                            </span>

                            <span className="min-w-0 flex-1">
                              <span className="clamp-2 block text-[14px] leading-[1.24] font-medium text-ink">
                                {dish.name.ru}
                              </span>
                              <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-muted tabular">
                                <span className="font-semibold text-ink">
                                  {formatPrice(dish.price, 'ru')}
                                </span>
                                {catName && (
                                  <>
                                    <span aria-hidden>·</span>
                                    <span className="truncate">{catName}</span>
                                  </>
                                )}
                              </span>
                            </span>
                          </button>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {/* Быстрый переключатель остроты (красный перец) в 1 тап */}
                            <button
                              type="button"
                              aria-pressed={spicy}
                              title={spicy ? 'Убрать остроту' : 'Отметить как острое'}
                              onClick={() => {
                                toggleDishSpicy(dish.id).catch(() => {
                                  showToast('Не удалось обновить статус остроты');
                                });
                              }}
                              className={[
                                'press grid size-8 cursor-pointer place-items-center rounded-full',
                                spicy
                                  ? 'border border-spicy-border bg-spicy-bg text-spicy'
                                  : 'liquid-glass text-subtle hover:text-ink',
                              ].join(' ')}
                            >
                              <ChiliIcon size={14} />
                            </button>

                            {/* Тумблер «В наличии / Стоп-лист» в 1 тап */}
                            <button
                              type="button"
                              role="switch"
                              aria-checked={available}
                              onClick={() => {
                                toggleDishAvailability(dish.id).catch(() => {
                                  showToast('Не удалось обновить статус стоп-листа');
                                });
                              }}
                              className={[
                                'press inline-flex h-8 cursor-pointer items-center rounded-full px-2.5 text-[11.5px] font-semibold whitespace-nowrap',
                                available
                                  ? 'bg-active-bg text-active-ink'
                                  : 'liquid-glass border border-hairline-strong text-muted',
                              ].join(' ')}
                            >
                              {available ? 'В наличии' : 'Стоп'}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Синхронизация / Сброс к исходному меню IZMIR */}
                <div className="mt-6 rounded-[18px] border border-hairline p-3.5">
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-[12px] leading-[1.45] text-muted">
                      <p className="font-semibold text-ink">
                        Исходный каталог IZMIR (18 категорий · 134 блюда)
                      </p>
                      <p>
                        {isCloudAuthed
                          ? 'Загрузить или восстановить базовое меню IZMIR в таблицы Supabase.'
                          : 'Восстановить исходный список блюд IZMIR в локальном хранилище.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={migrating}
                      onClick={() => void handleMigrate()}
                      className="press liquid-glass liquid-glass-interactive inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold text-ink disabled:opacity-50"
                    >
                      {migrating ? (
                        <Loader2 size={14} className="animate-spin" aria-hidden />
                      ) : (
                        <DatabaseBackup size={14} strokeWidth={1.9} aria-hidden />
                      )}
                      <span>
                        {isCloudAuthed ? 'Импортировать в Supabase' : 'Сбросить к исходному'}
                      </span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ВКЛАДКА 2: АНАЛИТИКА СПРОСА */}
        {activeTab === 'analytics' && <AnalyticsTab />}

        {/* ВКЛАДКА 3: ГЕНЕРАТОР QR-КОДОВ СТОЛОВ */}
        {activeTab === 'qr' && <AdminQrTab />}

        {/* ВКЛАДКА 4: НАСТРОЙКИ ЗАВЕДЕНИЯ */}
        {activeTab === 'settings' && (
          <AdminSettingsTab onBackToMenu={onBackToMenu} onLogout={() => void handleLogout()} />
        )}
      </main>

      <AdminDishEditorSheet
        open={isCreatingDish || Boolean(editingDish)}
        dish={editingDish}
        isNew={isCreatingDish}
        categories={categories}
        onClose={() => {
          setIsCreatingDish(false);
          setEditingDish(null);
        }}
        onSave={saveDish}
        onDelete={deleteDish}
      />
    </div>
  );
}
