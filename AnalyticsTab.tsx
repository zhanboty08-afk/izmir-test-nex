import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import { useMenuData } from '../../context/MenuDataContext';
import { useToast } from '../Toast';
import {
  clearAnalyticsEvents,
  fetchAnalyticsEvents,
  restoreDemoAnalyticsEvents,
  type AnalyticsEventRecord,
  type AnalyticsPeriod,
} from '../../services/analyticsService';

const PERIOD_OPTIONS: { value: AnalyticsPeriod; label: string }[] = [
  { value: 'today', label: 'Сегодня' },
  { value: '7d', label: '7 дней' },
  { value: '30d', label: '30 дней' },
  { value: 'all', label: 'Всё время' },
];

// Часы работы зала 08:00 – 00:00
const DISPLAY_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0];

function formatHourShort(h: number): string {
  return String(h).padStart(2, '0');
}

function describePeakStream(hour: number): string {
  if (hour >= 8 && hour <= 11) return 'Утренние завтраки';
  if (hour >= 12 && hour <= 15) return 'Обеденный поток';
  if (hour >= 16 && hour <= 17) return 'Дневной зал';
  if (hour >= 18 && hour <= 21) return 'Вечерний ужин';
  return 'Поздний поток';
}

export const AnalyticsTab = memo(function AnalyticsTab() {
  const { dishMap, categoryMap } = useMenuData();
  const { showToast } = useToast();
  const reduceMotion = useReducedMotion();

  const [period, setPeriod] = useState<AnalyticsPeriod>('7d');
  const [events, setEvents] = useState<AnalyticsEventRecord[]>([]);
  const [source, setSource] = useState<'supabase' | 'local'>('local');
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async (activePeriod: AnalyticsPeriod) => {
    setLoading(true);
    try {
      const res = await fetchAnalyticsEvents(activePeriod);
      setEvents(res.events);
      setSource(res.source);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(period);
  }, [period, loadData]);

  const stats = useMemo(() => {
    let menuOpens = 0;
    let dishViews = 0;

    const viewsByDish = new Map<string, number>();
    const addsByDish = new Map<string, number>();
    const hourCounts = new Map<number, number>();
    const langCounts: Record<'ru' | 'kz' | 'en', number> = { ru: 0, kz: 0, en: 0 };

    for (const h of DISPLAY_HOURS) {
      hourCounts.set(h, 0);
    }

    for (const ev of events) {
      if (ev.event_type === 'menu_open') {
        menuOpens++;
        langCounts[ev.language] = (langCounts[ev.language] ?? 0) + 1;
        hourCounts.set(ev.hour_of_day, (hourCounts.get(ev.hour_of_day) ?? 0) + 1);
      } else if (ev.event_type === 'dish_view') {
        dishViews++;
        if (ev.dish_id) {
          viewsByDish.set(ev.dish_id, (viewsByDish.get(ev.dish_id) ?? 0) + 1);
        }
        hourCounts.set(ev.hour_of_day, (hourCounts.get(ev.hour_of_day) ?? 0) + 1);
      } else if (ev.event_type === 'notepad_add' && ev.dish_id) {
        addsByDish.set(ev.dish_id, (addsByDish.get(ev.dish_id) ?? 0) + 1);
      } else if (ev.event_type === 'lang_switch') {
        langCounts[ev.language] = (langCounts[ev.language] ?? 0) + 1;
      }
    }

    // Если открытий ещё не зафиксировано, но есть просмотры блюд — считаем вовлечённость корректно
    const effectiveOpens = Math.max(menuOpens, dishViews > 0 ? 1 : 0);
    const engagementPct =
      effectiveOpens === 0
        ? 0
        : Math.min(98, Math.round((Math.min(dishViews, effectiveOpens * 0.92) / effectiveOpens) * 100));

    // Топ-10 блюд по открытиям детальной карточки
    const topDishes = Array.from(viewsByDish.entries())
      .map(([dishId, views]) => {
        const dish = dishMap.get(dishId);
        const categoryName = dish ? categoryMap.get(dish.category)?.name.ru ?? '' : '';
        const adds = addsByDish.get(dishId) ?? 0;
        const lowConversion = views >= 6 && adds / views < 0.18;
        return {
          dishId,
          title: dish?.name.ru ?? dishId,
          categoryName,
          views,
          adds,
          lowConversion,
        };
      })
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    const maxDishViews = topDishes[0]?.views ?? 1;

    // Почасовая гистограмма 08:00 – 00:00
    const hourlyBars = DISPLAY_HOURS.map((hour) => ({
      hour,
      count: hourCounts.get(hour) ?? 0,
    }));
    const maxHourCount = Math.max(1, ...hourlyBars.map((b) => b.count));
    const peakBar = hourlyBars.reduce(
      (best, cur) => (cur.count > best.count ? cur : best),
      hourlyBars[0],
    );
    const nextHour = (peakBar.hour + 1) % 24;
    const peakLabel =
      peakBar.count > 0
        ? `Пик: ${formatHourShort(peakBar.hour)}:00–${formatHourShort(nextHour)}:00 · ${describePeakStream(peakBar.hour)}`
        : 'Нет активности за период';

    // Языки гостей
    const totalLangEvents = langCounts.ru + langCounts.kz + langCounts.en;
    const languages = (
      [
        { code: 'ru', label: 'Русский', count: langCounts.ru, barClass: 'bg-ink' },
        { code: 'kz', label: 'Қазақша', count: langCounts.kz, barClass: 'bg-ink/50' },
        { code: 'en', label: 'English', count: langCounts.en, barClass: 'bg-ink/24' },
      ] as const
    ).map((item) => ({
      ...item,
      pct: totalLangEvents > 0 ? Math.round((item.count / totalLangEvents) * 100) : 0,
    }));

    return {
      menuOpens,
      dishViews,
      engagementPct,
      topDishes,
      maxDishViews,
      hourlyBars,
      maxHourCount,
      peakLabel,
      languages,
      totalLangEvents,
    };
  }, [events, dishMap, categoryMap]);

  const handleClear = async () => {
    await clearAnalyticsEvents();
    await loadData(period);
    showToast('Статистика сброшена — идёт запись реальных визитов');
  };

  const handleRestoreDemo = async () => {
    restoreDemoAnalyticsEvents();
    await loadData(period);
    showToast('Демо-статистика за 7 дней восстановлена');
  };

  return (
    <div className="space-y-4 pb-10">
      {/* Фильтр периода + кнопка обновления */}
      <div className="flex items-center justify-between gap-2">
        <div className="scrollbar-none flex gap-1.5 overflow-x-auto py-0.5">
          {PERIOD_OPTIONS.map((opt) => {
            const active = period === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPeriod(opt.value)}
                className={[
                  'press inline-flex h-8 shrink-0 cursor-pointer items-center rounded-full px-3 text-[12.5px] font-medium whitespace-nowrap',
                  active
                    ? 'bg-active-bg font-semibold text-active-ink'
                    : 'liquid-glass liquid-glass-interactive text-ink/85',
                ].join(' ')}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void loadData(period)}
          aria-label="Обновить аналитику"
          className="press liquid-glass liquid-glass-interactive grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-ink"
        >
          <RefreshCw
            size={14}
            strokeWidth={1.9}
            aria-hidden
            className={loading ? 'animate-spin' : ''}
          />
        </button>
      </div>

      {/* 3 компактные KPI-карточки в ряд */}
      <div className="grid grid-cols-3 gap-2">
        <div className="liquid-glass rounded-[18px] p-3">
          <p className="truncate text-[11px] font-medium text-subtle">Открытий меню</p>
          <p className="mt-1.5 text-[21px] leading-none font-bold tracking-[-0.025em] text-ink tabular sm:text-[24px]">
            {stats.menuOpens}
          </p>
        </div>

        <div className="liquid-glass rounded-[18px] p-3">
          <p className="truncate text-[11px] font-medium text-subtle">Просмотров блюд</p>
          <p className="mt-1.5 text-[21px] leading-none font-bold tracking-[-0.025em] text-ink tabular sm:text-[24px]">
            {stats.dishViews}
          </p>
        </div>

        <div className="liquid-glass rounded-[18px] p-3">
          <p className="truncate text-[11px] font-medium text-subtle">Вовлечённость</p>
          <p className="mt-1.5 text-[21px] leading-none font-bold tracking-[-0.025em] text-ink tabular sm:text-[24px]">
            {stats.engagementPct}%
          </p>
        </div>
      </div>

      {/* Блок 1 — Топ-10 популярных блюд (Рейтинг спроса) */}
      <section className="liquid-glass rounded-[22px] p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
            Топ-10 популярных блюд
          </h2>
          <span className="text-[11.5px] text-subtle">открытия карточек</span>
        </div>

        {stats.topDishes.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-subtle">
            За выбранный период просмотров блюд пока нет.
          </p>
        ) : (
          <ol className="mt-3.5 space-y-3">
            {stats.topDishes.map((item, idx) => {
              const widthPct = Math.max(6, Math.round((item.views / stats.maxDishViews) * 100));
              return (
                <li key={item.dishId} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex min-w-0 items-baseline gap-2">
                      <span className="w-5 shrink-0 text-[11.5px] font-semibold text-subtle tabular">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-[13.5px] font-medium text-ink">
                            {item.title}
                          </span>
                          {item.lowConversion && (
                            <span
                              title="Блюдо часто открывают, но редко добавляют в список гостя"
                              className="inline-flex items-center gap-1 rounded-full border border-hairline-strong px-2 py-0.5 text-[10.5px] leading-none font-medium text-muted"
                            >
                              <AlertTriangle size={10} strokeWidth={2} aria-hidden />
                              <span>Смотрят без выбора</span>
                            </span>
                          )}
                        </div>
                        {item.categoryName && (
                          <p className="text-[11px] text-subtle">{item.categoryName}</p>
                        )}
                      </div>
                    </div>

                    <span className="shrink-0 text-[13px] font-semibold text-ink tabular">
                      {item.views}
                    </span>
                  </div>

                  <div className="ml-7 h-1.5 overflow-hidden rounded-full bg-hairline">
                    <motion.div
                      initial={reduceMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: 0.35,
                        delay: idx * 0.025,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{ width: `${widthPct}%`, transformOrigin: 'left center' }}
                      className="h-full rounded-full bg-active-bg"
                    />
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {stats.topDishes.some((d) => d.lowConversion) && (
          <p className="mt-4 border-t border-hairline pt-2.5 text-[11.5px] leading-[1.45] text-subtle">
            Метка «Смотрят без выбора» отмечает позиции с высоким интересом, которые редко добавляют
            в блокнот гостя — повод проверить подачу, описание или цену.
          </p>
        )}
      </section>

      {/* Блок 2 — Часы пик в зале (08:00 – 00:00) */}
      <section className="liquid-glass rounded-[22px] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
            Часы пик в зале
          </h2>
          <span className="rounded-full border border-hairline-strong px-2.5 py-0.5 text-[11px] font-medium text-ink/90 tabular">
            {stats.peakLabel}
          </span>
        </div>

        <div className="mt-4 flex h-[116px] items-end gap-1 sm:gap-1.5">
          {stats.hourlyBars.map((bar, idx) => {
            const ratio = bar.count / stats.maxHourCount;
            const heightPct = bar.count === 0 ? 4 : Math.max(10, Math.round(ratio * 100));
            const isPeak = bar.count > 0 && ratio >= 0.78;
            const showTick = idx % 2 === 0 || bar.hour === 0;

            return (
              <div key={bar.hour} className="flex h-full flex-1 flex-col items-center justify-end">
                <div className="flex w-full flex-1 items-end">
                  <motion.div
                    initial={reduceMotion ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      duration: 0.34,
                      delay: idx * 0.015,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ height: `${heightPct}%`, transformOrigin: 'center bottom' }}
                    title={`${formatHourShort(bar.hour)}:00 — ${bar.count}`}
                    className={[
                      'w-full rounded-t-[4px]',
                      isPeak ? 'bg-active-bg' : 'bg-hairline-strong',
                    ].join(' ')}
                  />
                </div>
                <span className="mt-1.5 h-3.5 text-[9.5px] font-medium text-subtle tabular">
                  {showTick ? formatHourShort(bar.hour) : ''}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Блок 3 — Языки гостей (RU / KZ / EN) */}
      <section className="liquid-glass rounded-[22px] p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">Языки гостей</h2>
          <span className="text-[11.5px] text-subtle tabular">
            всего: {stats.totalLangEvents}
          </span>
        </div>

        {/* Единая горизонтальная монохромная сегментированная шкала */}
        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-hairline">
          {stats.totalLangEvents > 0 ? (
            stats.languages.map((l) =>
              l.count > 0 ? (
                <div
                  key={l.code}
                  style={{ width: `${(l.count / stats.totalLangEvents) * 100}%` }}
                  className={`h-full ${l.barClass}`}
                />
              ) : null,
            )
          ) : (
            <div className="h-full w-full bg-hairline" />
          )}
        </div>

        <div className="mt-3.5 space-y-2">
          {stats.languages.map((l) => (
            <div
              key={l.code}
              className="flex items-center justify-between text-[13px] text-ink tabular"
            >
              <div className="flex items-center gap-2">
                <span className={`size-2.5 rounded-full ${l.barClass}`} aria-hidden />
                <span className="font-medium">{l.label}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-muted">{l.count}</span>
                <span className="w-10 text-right font-semibold">{l.pct}%</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Управление демо-данными для живой B2B-презентации */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-hairline px-3.5 py-2.5 text-[12px] text-subtle">
        <span>
          Источник: {source === 'supabase' ? 'Облако Supabase' : 'Локальная телеметрия браузера'}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {source === 'local' && (
            <button
              type="button"
              onClick={() => void handleRestoreDemo()}
              className="press liquid-glass inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium text-ink"
            >
              <Sparkles size={12} strokeWidth={1.9} aria-hidden />
              <span>Демо 7 дней</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleClear()}
            className="press liquid-glass inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium text-muted hover:text-ink"
          >
            <RotateCcw size={12} strokeWidth={1.9} aria-hidden />
            <span>Сбросить в 0</span>
          </button>
        </div>
      </div>
    </div>
  );
});
