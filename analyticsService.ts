import type { Lang } from '../i18n/translations';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type AnalyticsEventType = 'menu_open' | 'dish_view' | 'lang_switch' | 'notepad_add';
export type AnalyticsPeriod = 'today' | '7d' | '30d' | 'all';

export interface AnalyticsEventRecord {
  id: string;
  event_type: AnalyticsEventType;
  dish_id: string | null;
  language: Lang;
  table_number: string | null;
  hour_of_day: number;
  created_at: string;
}

const LS_EVENTS_KEY = 'izmir-analytics-events-v1';
const LS_SEEDED_KEY = 'izmir-analytics-seeded-v1';
const SS_MENU_OPENED_KEY = 'izmir-session-menu-opened';
const SS_TABLE_KEY = 'izmir-table-number';

export function readTableNumberFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('table')?.trim();
    if (fromQuery) {
      const clean = fromQuery.slice(0, 12);
      window.sessionStorage.setItem(SS_TABLE_KEY, clean);
      return clean;
    }
    const saved = window.sessionStorage.getItem(SS_TABLE_KEY)?.trim();
    return saved || null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Реалистичные демо-данные за 7 дней для B2B-презентации ресторану    */
/* ------------------------------------------------------------------ */

const DEMO_DISH_PROFILES: { id: string; views: number; adds: number }[] = [
  { id: 'iskender', views: 68, adds: 31 },
  { id: 'doner-lavash-std', views: 61, adds: 34 },
  { id: 'turkish-breakfast', views: 52, adds: 24 },
  { id: 'tom-yum-shrimp', views: 46, adds: 5 }, // Высокий интерес, но редко добавляют (инсайт!)
  { id: 'milk-baklava-4', views: 43, adds: 22 },
  { id: 'lentil-soup', views: 39, adds: 21 },
  { id: 'caesar-salmon', views: 36, adds: 4 }, // Высокий интерес, но редко добавляют (инсайт!)
  { id: 'san-sebastian', views: 33, adds: 17 },
  { id: 'guiru-lagman', views: 29, adds: 15 },
  { id: 'combo-izmir', views: 26, adds: 14 },
  { id: 'doner-lavash-15', views: 22, adds: 11 },
  { id: 'crispy-eggplant', views: 19, adds: 9 },
];

// Распределение активности зала с 08:00 до 00:00 (обеденный пик 13:00 и вечерний ужин 19:00–20:00)
const DEMO_HOUR_WEIGHTS: { hour: number; weight: number }[] = [
  { hour: 8, weight: 4 },
  { hour: 9, weight: 9 },
  { hour: 10, weight: 12 },
  { hour: 11, weight: 15 },
  { hour: 12, weight: 28 },
  { hour: 13, weight: 38 },
  { hour: 14, weight: 26 },
  { hour: 15, weight: 14 },
  { hour: 16, weight: 12 },
  { hour: 17, weight: 16 },
  { hour: 18, weight: 25 },
  { hour: 19, weight: 34 },
  { hour: 20, weight: 31 },
  { hour: 21, weight: 22 },
  { hour: 22, weight: 13 },
  { hour: 23, weight: 7 },
  { hour: 0, weight: 3 },
];

function pickDeterministicHour(index: number): number {
  const total = DEMO_HOUR_WEIGHTS.reduce((sum, item) => sum + item.weight, 0);
  let target = (index * 37) % total;
  for (const item of DEMO_HOUR_WEIGHTS) {
    if (target < item.weight) return item.hour;
    target -= item.weight;
  }
  return 13;
}

function pickDeterministicLang(index: number): Lang {
  const mod = index % 20;
  if (mod < 11) return 'ru'; // ~55%
  if (mod < 17) return 'kz'; // ~30%
  return 'en'; // ~15%
}

export function buildSeedAnalyticsEvents(): AnalyticsEventRecord[] {
  const now = new Date();
  const events: AnalyticsEventRecord[] = [];
  let seq = 0;

  const makeTimestamp = (daysAgo: number, hour: number, minute: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, 0, 0);
    if (d.getTime() > now.getTime()) {
      d.setDate(d.getDate() - 1);
    }
    return d.toISOString();
  };

  // 295 открытий QR-меню за 7 дней (включая сегодня)
  for (let i = 0; i < 295; i++) {
    const daysAgo = i % 7;
    const hour = pickDeterministicHour(i);
    const lang = pickDeterministicLang(i);
    events.push({
      id: `seed-open-${++seq}`,
      event_type: 'menu_open',
      dish_id: null,
      language: lang,
      table_number: String((i % 18) + 1),
      hour_of_day: hour,
      created_at: makeTimestamp(daysAgo, hour, (i * 7) % 60),
    });
  }

  // Просмотры карточек блюд и добавления в блокнот гостя
  let dishIdx = 0;
  for (const profile of DEMO_DISH_PROFILES) {
    dishIdx++;
    for (let v = 0; v < profile.views; v++) {
      const seed = dishIdx * 100 + v;
      const daysAgo = seed % 7;
      const hour = pickDeterministicHour(seed + 5);
      const lang = pickDeterministicLang(seed);
      events.push({
        id: `seed-view-${++seq}`,
        event_type: 'dish_view',
        dish_id: profile.id,
        language: lang,
        table_number: String((seed % 18) + 1),
        hour_of_day: hour,
        created_at: makeTimestamp(daysAgo, hour, (seed * 11) % 60),
      });
    }

    for (let a = 0; a < profile.adds; a++) {
      const seed = dishIdx * 70 + a;
      const daysAgo = seed % 7;
      const hour = pickDeterministicHour(seed + 3);
      const lang = pickDeterministicLang(seed);
      events.push({
        id: `seed-add-${++seq}`,
        event_type: 'notepad_add',
        dish_id: profile.id,
        language: lang,
        table_number: String((seed % 18) + 1),
        hour_of_day: hour,
        created_at: makeTimestamp(daysAgo, hour, (seed * 13) % 60),
      });
    }
  }

  return events;
}

function readLocalEvents(): AnalyticsEventRecord[] {
  try {
    const raw = window.localStorage.getItem(LS_EVENTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AnalyticsEventRecord[];
      if (Array.isArray(parsed)) return parsed;
    }
    if (!window.localStorage.getItem(LS_SEEDED_KEY)) {
      const seeded = buildSeedAnalyticsEvents();
      window.localStorage.setItem(LS_EVENTS_KEY, JSON.stringify(seeded));
      window.localStorage.setItem(LS_SEEDED_KEY, '1');
      return seeded;
    }
  } catch {
    // ignore
  }
  return [];
}

function appendLocalEvent(record: AnalyticsEventRecord) {
  try {
    const existing = readLocalEvents();
    const next = [record, ...existing].slice(0, 3500);
    window.localStorage.setItem(LS_EVENTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

/* ------------------------------------------------------------------ */
/* Неблокирующий фоновый трекинг (0 мс влияния на 60/120 FPS)          */
/* ------------------------------------------------------------------ */

export function trackAnalyticsEvent(params: {
  eventType: AnalyticsEventType;
  dishId?: string | null;
  language: Lang;
  tableNumber?: string | null;
}): void {
  if (typeof window === 'undefined') return;

  window.setTimeout(() => {
    const now = new Date();
    const hourOfDay = now.getHours();
    const table = params.tableNumber ?? readTableNumberFromUrl();

    const record: AnalyticsEventRecord = {
      id:
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      event_type: params.eventType,
      dish_id: params.dishId ?? null,
      language: params.language,
      table_number: table,
      hour_of_day: hourOfDay,
      created_at: now.toISOString(),
    };

    if (!isSupabaseConfigured || !supabase) {
      appendLocalEvent(record);
      return;
    }

    supabase
      .from('analytics_events')
      .insert({
        event_type: record.event_type,
        dish_id: record.dish_id,
        language: record.language,
        table_number: record.table_number,
        hour_of_day: record.hour_of_day,
      })
      .then(({ error }) => {
        if (error) appendLocalEvent(record);
      });
  }, 0);
}

export function trackMenuOpenOnce(language: Lang): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.sessionStorage.getItem(SS_MENU_OPENED_KEY)) return;
    window.sessionStorage.setItem(SS_MENU_OPENED_KEY, '1');
  } catch {
    // ignore
  }
  trackAnalyticsEvent({
    eventType: 'menu_open',
    language,
    tableNumber: readTableNumberFromUrl(),
  });
}

/* ------------------------------------------------------------------ */
/* Выборка и агрегация для вкладки «Аналитика» в /admin                */
/* ------------------------------------------------------------------ */

function periodStartDate(period: AnalyticsPeriod): Date | null {
  if (period === 'all') return null;
  const now = new Date();
  if (period === 'today') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return start;
  }
  const days = period === '7d' ? 7 : 30;
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

export async function fetchAnalyticsEvents(
  period: AnalyticsPeriod,
): Promise<{ events: AnalyticsEventRecord[]; source: 'supabase' | 'local' }> {
  const since = periodStartDate(period);

  if (isSupabaseConfigured && supabase) {
    try {
      let query = supabase
        .from('analytics_events')
        .select('id, event_type, dish_id, language, table_number, hour_of_day, created_at')
        .order('created_at', { ascending: false })
        .limit(5000);

      if (since) {
        query = query.gte('created_at', since.toISOString());
      }

      const { data, error } = await query;
      if (!error && data) {
        return { events: data as AnalyticsEventRecord[], source: 'supabase' };
      }
    } catch {
      // fallback to local
    }
  }

  const allLocal = readLocalEvents();
  const filtered = since
    ? allLocal.filter((e) => new Date(e.created_at).getTime() >= since.getTime())
    : allLocal;

  return { events: filtered, source: 'local' };
}

export async function clearAnalyticsEvents(): Promise<void> {
  try {
    window.localStorage.setItem(LS_EVENTS_KEY, JSON.stringify([]));
    window.localStorage.setItem(LS_SEEDED_KEY, 'cleared');
  } catch {
    // ignore
  }

  if (isSupabaseConfigured && supabase) {
    await supabase
      .from('analytics_events')
      .delete()
      .gte('created_at', '2000-01-01T00:00:00.000Z');
  }
}

export function restoreDemoAnalyticsEvents(): void {
  try {
    const seeded = buildSeedAnalyticsEvents();
    window.localStorage.setItem(LS_EVENTS_KEY, JSON.stringify(seeded));
    window.localStorage.setItem(LS_SEEDED_KEY, '1');
  } catch {
    // ignore
  }
}
