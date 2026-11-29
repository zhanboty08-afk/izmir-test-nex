import {
  categories as seedCategories,
  dishes as seedDishes,
  DONER_EXTRAS,
  venue,
  type Category,
  type CategoryId,
  type Dish,
  type DishTagKey,
  type DishVariant,
  type ExtraAddon,
  type SectionId,
} from '../data/menu';
import type { LocalizedText } from '../i18n/translations';
import { isDishSpicy } from '../lib/menu';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface BranchItem {
  id: string;
  title: string;
  address: string;
  whatsappPhone: string;
  twogisUrl: string;
  yandexUrl: string;
  glovoUrl: string;
  woltUrl: string;
}

export interface BioContent {
  heroImage: string;
  heroBullets: LocalizedText;
  interiorTitle: LocalizedText;
  interiorDesc: LocalizedText;
  interiorImages: string[];
  birthdayTitle: LocalizedText;
  birthdayDesc: LocalizedText;
  birthdayImage: string;
  instagramHandle: string;
  branches: BranchItem[];
}

export interface RestaurantSettings {
  id: string;
  name: string;
  tagline: LocalizedText;
  profileEyebrow: LocalizedText;
  profileTitle: LocalizedText;
  legendTitle: LocalizedText;
  legend: LocalizedText;
  halalTitle: LocalizedText;
  halalDesc: LocalizedText;
  rulesTitle: LocalizedText;
  ruleService: LocalizedText;
  ruleAllergy: LocalizedText;
  rulePhotos: LocalizedText;
  servicePercent: number;
  halalCertNumber: string;
  wifiSsid: string;
  wifiPassword: string;
  twogisUrl: string;
  whatsappPhone: string;
  instagramUrl: string;
  bio: BioContent;
}

export const DEFAULT_BIO_CONTENT: BioContent = {
  heroImage: '1555396273-367ea4eb4db5',
  heroBullets: {
    ru: 'IZMIR — гастрономическое путешествие по доступным ценам\nВосточная, Европейская и Турецкая кухни\nЛегендарный донер с Павлодара',
    kz: 'IZMIR — қолжетімді бағадағы гастрономиялық саяхат\nШығыс, Еуропа және Түрік асханасы\nПавлодардан келген аңызға айналған донер',
    en: 'IZMIR — a gastronomic journey at approachable prices\nEastern, European & Turkish cuisines\nThe legendary doner from Pavlodar',
  },
  interiorTitle: {
    ru: 'Современный интерьер',
    kz: 'Заманауи интерьер',
    en: 'Modern Interior',
  },
  interiorDesc: {
    ru: 'Сеть кафе и ресторанов IZMIR — место, где можно приятно провести время, отдохнуть с друзьями или семьёй, насладиться великолепными блюдами авторской кухни наших шеф-поваров, а также Восточной, Европейской и Турецкой кухни.',
    kz: 'IZMIR кафе мен мейрамханалар желісі — достарыңызбен немесе отбасыңызбен жайлы уақыт өткізіп, аспаздарымыздың авторлық тағамдарынан, сондай-ақ Шығыс, Еуропа және Түрік асханасынан дәм тататын ерекше орын.',
    en: 'IZMIR cafe and restaurant chain is a welcoming space to unwind with friends or family and enjoy signature chef creations alongside Eastern, European, and Turkish culinary classics.',
  },
  interiorImages: ['1517248135467-4c7edcad34c4', '1552566626-52f8b828add9'],
  birthdayTitle: {
    ru: 'Отпразднуйте день рождения в IZMIR',
    kz: 'Туған күніңізді IZMIR-де атап өтіңіз',
    en: 'Celebrate your birthday at IZMIR',
  },
  birthdayDesc: {
    ru: 'Получите скидку −10% на всё меню. Предложение действует в день рождения.',
    kz: 'Барлық мәзірге −10% жеңілдік алыңыз. Ұсыныс туған күн иесіне сол күні жарамды.',
    en: 'Enjoy 10% off the entire menu. Valid on your birthday.',
  },
  birthdayImage: '1533134242443-d4fd215305ad',
  instagramHandle: 'izmir_cafe_astana',
  branches: [
    {
      id: 'syganak-15',
      title: 'Сыганак, 15',
      address: 'Астана, ул. Сыганак, 15',
      whatsappPhone: '77077309888',
      twogisUrl: 'https://2gis.kz/astana/geo/70000001086976884',
      yandexUrl: 'https://eda.yandex.kz/ru-kz/r/izmir?placeSlug=izmir_jz7pc',
      glovoUrl: 'https://glovoapp.com/ru/kz/astana/',
      woltUrl: 'https://wolt.com/ru/kaz/nur-sultan/restaurant/izmir-cafe',
    },
    {
      id: 'bokeikhana-25a',
      title: 'А. Бокейхана, 25а',
      address: 'Астана, ул. Алихана Бокейхана, 25а',
      whatsappPhone: '77079291010',
      twogisUrl: 'https://2gis.kz/astana/geo/70000001088884272',
      yandexUrl:
        'https://eda.yandex.ru/restaurant/izmir_donerlagman_house?utm_campaign=superapp_taxi_web&utm_medium=referral&utm_source=rst_shared_link',
      glovoUrl: 'https://glovoapp.com/ru/kz/astana/stores/izmir-nur',
      woltUrl: 'https://wolt.com/ru/kaz/nur-sultan/restaurant/izmir-astana',
    },
    {
      id: 'konaeva-12-1',
      title: 'Д. Конаева, 12/1',
      address: 'Астана, ул. Д. Конаева, 12/1',
      whatsappPhone: '77479291099',
      twogisUrl: 'https://2gis.kz/astana/geo/70000001116461323',
      yandexUrl:
        'https://eda.yandex.ru/restaurant/kafe_izmir?utm_campaign=superapp_taxi_web&utm_medium=referral&utm_source=rst_shared_link',
      glovoUrl: '',
      woltUrl: 'https://wolt.com/ru/kaz/nur-sultan/restaurant/the-doner-na-uglyah-kunaev',
    },
  ],
};

export const DEFAULT_RESTAURANT_SETTINGS: RestaurantSettings = {
  id: 'default',
  name: venue.name,
  tagline: {
    ru: 'Сеть кафе и ресторанов · Жемчужина Эгейского моря',
    kz: 'Кафе мен мейрамханалар желісі · Эгей теңізінің інжу-маржаны',
    en: 'Cafe & Restaurant Chain · Pearl of the Aegean',
  },
  profileEyebrow: {
    ru: 'Сеть кафе и ресторанов',
    kz: 'Кафе мен мейрамханалар желісі',
    en: 'Cafe & Restaurant Chain',
  },
  profileTitle: {
    ru: 'Профиль ресторана IZMIR',
    kz: 'IZMIR мейрамханасы туралы',
    en: 'IZMIR Restaurant Profile',
  },
  legendTitle: {
    ru: 'Легенда Смирны — Жемчужина Эгейского моря',
    kz: 'Ежелгі Смирна аңызы — Эгей теңізінің інжу-маржаны',
    en: 'The Legend of Smyrna — Pearl of the Aegean',
  },
  legend: {
    ru: 'История Измира восходит к древней Смирне на побережье Малой Азии: по преданию, город был заложен царём Танталом и получил своё имя в честь легендарной королевы амазонок Смирны.\n\nСегодня солнечный Измир называют «Жемчужиной Эгейского моря» — городом щедрого гостеприимства, ароматных специй, ремесленной выпечки и богатой гастрономической культуры на стыке Востока и Средиземноморья. В сети IZMIR мы бережно передаём этот вкус в каждом блюде.',
    kz: 'Измир тарихы Кіші Азия жағалауындағы ежелгі Смирна қаласынан бастау алады: аңыз бойынша қаланың негізін Тантал патша қалап, оған амазонкалар патшайымы Смирнаның есімі берілген.\n\nБүгінгі шуақты Измир — «Эгей теңізінің інжу-маржаны», дархан қонақжайлылықтың, хош иісті дәмдеуіштер мен бай гастрономиялық мәдениеттің ордасы. IZMIR желісінде біз осы шынайы дәмді әр қонаққа ұсынамыз.',
    en: 'Izmir traces its roots to ancient Smyrna on the Aegean coast of Asia Minor — founded, according to legend, by King Tantalus and named after Smyrna, the mythical Queen of the Amazons.\n\nToday, sunlit Izmir is celebrated as the "Pearl of the Aegean Sea" — a crossroads of warm hospitality, fragrant spices, artisan baking and rich culinary heritage where East meets the Mediterranean. At IZMIR, we honor that tradition in every dish.',
  },
  halalTitle: {
    ru: 'Сертификация QMDB Halal',
    kz: 'QMDB Halal сертификаты',
    en: 'QMDB Halal Certified',
  },
  halalDesc: {
    ru: 'Вся мясная продукция и ингредиенты сети IZMIR строго соответствуют стандартам Халяль и сертифицированы ДУМК (QMDB Halal · halaldamu.kz).',
    kz: 'IZMIR желісіндегі барлық ет өнімдері мен тағамдар Халал стандарттарына толық сәйкес келеді және ҚМДБ (QMDB Halal · halaldamu.kz) тарапынан сертификатталған.',
    en: 'All meats and ingredients served across IZMIR strictly comply with Halal standards, certified by QMDB Halal (halaldamu.kz).',
  },
  rulesTitle: {
    ru: 'Условия и важная информация',
    kz: 'Қонақтарға арналған ережелер',
    en: 'House Policies & Guest Notice',
  },
  ruleService: {
    ru: 'Обслуживание в зале составляет 10% от суммы счёта.',
    kz: 'Мейрамханада қызмет көрсету ақысы — шот сомасының 10%.',
    en: 'A 10% dine-in service charge applies.',
  },
  ruleAllergy: {
    ru: 'Если у вас есть пищевая аллергия или индивидуальная непереносимость продуктов, пожалуйста, заранее предупредите официанта.',
    kz: 'Егер сізде тағамдық аллергия немесе қандай да бір өнімге жеке төзімсіздік болса, даяшыға алдын ала ескертуіңізді сұраймыз.',
    en: 'Please notify your server in advance if you have any food allergies or dietary sensitivities.',
  },
  rulePhotos: {
    ru: 'Фотографии в цифровом меню носят ознакомительный характер; подача блюда может незначительно отличаться.',
    kz: 'Мәзірдегі фотосуреттер таныстыру мақсатында берілген; тағамның нақты берілуі аздап ерекшеленуі мүмкін.',
    en: 'Menu photographs are for illustrative purposes; actual plating may vary slightly.',
  },
  servicePercent: venue.servicePercent,
  halalCertNumber: 'QMDB HALAL · halaldamu.kz',
  wifiSsid: 'IZMIR_GUEST',
  wifiPassword: 'izmir2026',
  twogisUrl: 'https://2gis.kz/astana/geo/70000001086976884',
  whatsappPhone: '77077309888',
  instagramUrl: 'https://www.instagram.com/izmir_cafe_astana?gwpx=MW50bml0ZG1xZ2g3',
  bio: DEFAULT_BIO_CONTENT,
};

const LS_SETTINGS_KEY = 'izmir-local-settings-v1';
const LS_CATEGORIES_KEY = 'izmir-local-categories-v1';
const LS_DISHES_KEY = 'izmir-local-dishes-v1';

/* ------------------------------------------------------------------ */
/* Маппинг строк БД <-> доменных объектов                              */
/* ------------------------------------------------------------------ */

interface DbProfileContent {
  profileEyebrow?: LocalizedText;
  profileTitle?: LocalizedText;
  legendTitle?: LocalizedText;
  halalTitle?: LocalizedText;
  halalDesc?: LocalizedText;
  rulesTitle?: LocalizedText;
  ruleService?: LocalizedText;
  ruleAllergy?: LocalizedText;
  rulePhotos?: LocalizedText;
  bio?: Partial<BioContent>;
}

interface DbSettingsRow {
  id: string;
  name: string;
  tagline_ru: string;
  tagline_kz: string;
  tagline_en: string;
  legend_ru: string;
  legend_kz: string;
  legend_en: string;
  service_percent: number;
  halal_cert_number: string;
  wifi_ssid: string;
  wifi_password: string;
  twogis_url: string;
  whatsapp_phone: string;
  instagram_url: string;
  profile_content?: DbProfileContent | null;
}

interface DbCategoryRow {
  id: string;
  slug: string;
  section_slug: string;
  title_ru: string;
  title_kz: string;
  title_en: string;
  sort_order: number;
  is_visible: boolean;
}

interface DbDishRow {
  id: string;
  category_id: string;
  title_ru: string;
  title_kz: string;
  title_en: string;
  description_ru: string;
  description_kz: string;
  description_en: string;
  price: number;
  variants: DishVariant[] | null;
  addons: ExtraAddon[] | null;
  image_url: string;
  is_spicy?: boolean;
  tags: string[] | null;
  calories: number | null;
  protein: number | null;
  fat: number | null;
  carbs: number | null;
  is_available: boolean;
  sort_order: number;
}

function mergeLocalized(
  incoming: Partial<LocalizedText> | undefined,
  fallback: LocalizedText,
): LocalizedText {
  return {
    ru: incoming?.ru !== undefined ? incoming.ru : fallback.ru,
    kz: incoming?.kz !== undefined ? incoming.kz : fallback.kz,
    en: incoming?.en !== undefined ? incoming.en : fallback.en,
  };
}

function mergeBio(incoming: Partial<BioContent> | undefined, fallback: BioContent): BioContent {
  return {
    heroImage: incoming?.heroImage !== undefined ? incoming.heroImage : fallback.heroImage,
    heroBullets: mergeLocalized(incoming?.heroBullets, fallback.heroBullets),
    interiorTitle: mergeLocalized(incoming?.interiorTitle, fallback.interiorTitle),
    interiorDesc: mergeLocalized(incoming?.interiorDesc, fallback.interiorDesc),
    interiorImages:
      Array.isArray(incoming?.interiorImages) && incoming.interiorImages.length > 0
        ? incoming.interiorImages
        : fallback.interiorImages,
    birthdayTitle: mergeLocalized(incoming?.birthdayTitle, fallback.birthdayTitle),
    birthdayDesc: mergeLocalized(incoming?.birthdayDesc, fallback.birthdayDesc),
    birthdayImage:
      incoming?.birthdayImage !== undefined ? incoming.birthdayImage : fallback.birthdayImage,
    instagramHandle:
      incoming?.instagramHandle !== undefined ? incoming.instagramHandle : fallback.instagramHandle,
    branches:
      Array.isArray(incoming?.branches) && incoming.branches.length > 0
        ? incoming.branches
        : fallback.branches,
  };
}

function fromDbSettings(row: DbSettingsRow, localFallback?: RestaurantSettings): RestaurantSettings {
  const base = localFallback ?? DEFAULT_RESTAURANT_SETTINGS;
  const pc = row.profile_content && typeof row.profile_content === 'object' ? row.profile_content : undefined;

  return {
    id: row.id || 'default',
    name: row.name || DEFAULT_RESTAURANT_SETTINGS.name,
    tagline: {
      ru: row.tagline_ru ?? base.tagline.ru,
      kz: row.tagline_kz ?? base.tagline.kz,
      en: row.tagline_en ?? base.tagline.en,
    },
    profileEyebrow: mergeLocalized(pc?.profileEyebrow, base.profileEyebrow),
    profileTitle: mergeLocalized(pc?.profileTitle, base.profileTitle),
    legendTitle: mergeLocalized(pc?.legendTitle, base.legendTitle),
    legend: {
      ru: row.legend_ru ?? base.legend.ru,
      kz: row.legend_kz ?? base.legend.kz,
      en: row.legend_en ?? base.legend.en,
    },
    halalTitle: mergeLocalized(pc?.halalTitle, base.halalTitle),
    halalDesc: mergeLocalized(pc?.halalDesc, base.halalDesc),
    rulesTitle: mergeLocalized(pc?.rulesTitle, base.rulesTitle),
    ruleService: mergeLocalized(pc?.ruleService, base.ruleService),
    ruleAllergy: mergeLocalized(pc?.ruleAllergy, base.ruleAllergy),
    rulePhotos: mergeLocalized(pc?.rulePhotos, base.rulePhotos),
    servicePercent:
      typeof row.service_percent === 'number'
        ? row.service_percent
        : DEFAULT_RESTAURANT_SETTINGS.servicePercent,
    halalCertNumber: row.halal_cert_number ?? DEFAULT_RESTAURANT_SETTINGS.halalCertNumber,
    wifiSsid: row.wifi_ssid ?? DEFAULT_RESTAURANT_SETTINGS.wifiSsid,
    wifiPassword: row.wifi_password ?? DEFAULT_RESTAURANT_SETTINGS.wifiPassword,
    twogisUrl: row.twogis_url ?? DEFAULT_RESTAURANT_SETTINGS.twogisUrl,
    whatsappPhone: row.whatsapp_phone ?? DEFAULT_RESTAURANT_SETTINGS.whatsappPhone,
    instagramUrl: resolveInstagramUrl(row.instagram_url),
    bio: mergeBio(pc?.bio, base.bio),
  };
}

const LEGACY_INSTAGRAM_URLS = new Set([
  'https://instagram.com/izmir.kz',
  'https://instagram.com/izmir.kz/',
  'https://instagram.com/izmir_cafe_astana',
  'https://instagram.com/izmir_cafe_astana/',
]);

function resolveInstagramUrl(raw?: string | null): string {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed || LEGACY_INSTAGRAM_URLS.has(trimmed.toLowerCase())) {
    return DEFAULT_RESTAURANT_SETTINGS.instagramUrl;
  }
  return trimmed;
}

function toDbSettings(settings: RestaurantSettings, includeProfileContent = true): DbSettingsRow {
  const row: DbSettingsRow = {
    id: 'default',
    name: settings.name.trim() || 'IZMIR',
    tagline_ru: settings.tagline.ru,
    tagline_kz: settings.tagline.kz,
    tagline_en: settings.tagline.en,
    legend_ru: settings.legend.ru,
    legend_kz: settings.legend.kz,
    legend_en: settings.legend.en,
    service_percent: Math.max(0, Math.min(30, Math.round(settings.servicePercent))),
    halal_cert_number: settings.halalCertNumber,
    wifi_ssid: settings.wifiSsid,
    wifi_password: settings.wifiPassword,
    twogis_url: settings.twogisUrl,
    whatsapp_phone: settings.whatsappPhone,
    instagram_url: settings.instagramUrl,
  };

  if (includeProfileContent) {
    row.profile_content = {
      profileEyebrow: settings.profileEyebrow,
      profileTitle: settings.profileTitle,
      legendTitle: settings.legendTitle,
      halalTitle: settings.halalTitle,
      halalDesc: settings.halalDesc,
      rulesTitle: settings.rulesTitle,
      ruleService: settings.ruleService,
      ruleAllergy: settings.ruleAllergy,
      rulePhotos: settings.rulePhotos,
      bio: settings.bio,
    };
  }

  return row;
}

function fromDbCategory(row: DbCategoryRow): Category {
  return {
    id: (row.slug || row.id) as CategoryId,
    section: row.section_slug as SectionId,
    name: {
      ru: row.title_ru,
      kz: row.title_kz,
      en: row.title_en,
    },
    sortOrder: row.sort_order ?? 0,
    isVisible: row.is_visible !== false,
  };
}

function toDbCategory(cat: Category, index: number): DbCategoryRow {
  return {
    id: cat.id,
    slug: cat.id,
    section_slug: cat.section,
    title_ru: cat.name.ru,
    title_kz: cat.name.kz || cat.name.ru,
    title_en: cat.name.en || cat.name.ru,
    sort_order: cat.sortOrder ?? index,
    is_visible: cat.isVisible !== false,
  };
}

function fromDbDish(row: DbDishRow): Dish {
  const addons = Array.isArray(row.addons) ? row.addons : [];
  const variants = Array.isArray(row.variants) && row.variants.length > 0 ? row.variants : undefined;
  const rawTags = Array.isArray(row.tags) ? row.tags : [];
  // Если в БД есть колонка is_spicy — она главный источник истины; иначе смотрим наличие 'spicy' в tags
  const spicy =
    typeof row.is_spicy === 'boolean' ? row.is_spicy : rawTags.includes('spicy');
  const normalizedTags: DishTagKey[] = spicy ? ['spicy'] : [];

  return {
    id: row.id,
    category: row.category_id as CategoryId,
    name: {
      ru: row.title_ru,
      kz: row.title_kz,
      en: row.title_en,
    },
    description: {
      ru: row.description_ru ?? '',
      kz: row.description_kz ?? '',
      en: row.description_en ?? '',
    },
    price: Number(row.price) || 0,
    variants,
    addons,
    hasDonerExtras: addons.length > 0,
    isSpicy: spicy,
    tags: normalizedTags,
    image: row.image_url ?? '',
    calories: row.calories ?? null,
    protein: row.protein !== null ? Number(row.protein) : null,
    fat: row.fat !== null ? Number(row.fat) : null,
    carbs: row.carbs !== null ? Number(row.carbs) : null,
    isAvailable: row.is_available !== false,
    sortOrder: row.sort_order ?? 0,
  };
}

function toDbDish(dish: Dish, index: number, includeIsSpicyColumn = true): DbDishRow {
  const addons = Array.isArray(dish.addons)
    ? dish.addons
    : dish.hasDonerExtras
      ? DONER_EXTRAS
      : [];
  const spicy = isDishSpicy(dish);

  const base: DbDishRow = {
    id: dish.id,
    category_id: dish.category,
    title_ru: dish.name.ru,
    title_kz: dish.name.kz || dish.name.ru,
    title_en: dish.name.en || dish.name.ru,
    description_ru: dish.description.ru ?? '',
    description_kz: dish.description.kz ?? '',
    description_en: dish.description.en ?? '',
    price: Math.max(0, Math.round(dish.price)),
    variants: dish.variants && dish.variants.length > 0 ? dish.variants : [],
    addons,
    image_url: dish.image ?? '',
    tags: spicy ? ['spicy'] : [],
    calories: dish.calories ?? null,
    protein: dish.protein ?? null,
    fat: dish.fat ?? null,
    carbs: dish.carbs ?? null,
    is_available: dish.isAvailable !== false,
    sort_order: dish.sortOrder ?? index,
  };

  if (includeIsSpicyColumn) {
    base.is_spicy = spicy;
  }
  return base;
}

/* ------------------------------------------------------------------ */
/* Локальное хранилище и вспомогательные функции                       */
/* ------------------------------------------------------------------ */

function normalizeLocalDish(dish: Dish, idx: number): Dish {
  const spicy = isDishSpicy(dish);
  const addons = Array.isArray(dish.addons)
    ? dish.addons
    : dish.hasDonerExtras
      ? DONER_EXTRAS
      : [];
  return {
    ...dish,
    addons,
    hasDonerExtras: addons.length > 0,
    isSpicy: spicy,
    tags: spicy ? ['spicy'] : [],
    isAvailable: dish.isAvailable !== false,
    sortOrder: dish.sortOrder ?? idx,
  };
}

function getInitialSeedDishes(): Dish[] {
  return seedDishes.map((dish, idx) => normalizeLocalDish(dish, idx));
}

function getInitialSeedCategories(): Category[] {
  return seedCategories.map((cat, idx) => ({
    ...cat,
    sortOrder: cat.sortOrder ?? idx,
    isVisible: cat.isVisible !== false,
  }));
}

export function readLocalSnapshot(): {
  settings: RestaurantSettings;
  categories: Category[];
  dishes: Dish[];
} {
  let settings = DEFAULT_RESTAURANT_SETTINGS;
  let categories = getInitialSeedCategories();
  let dishes = getInitialSeedDishes();

  try {
    const rawSettings = window.localStorage.getItem(LS_SETTINGS_KEY);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings) as Partial<RestaurantSettings>;
      settings = {
        ...DEFAULT_RESTAURANT_SETTINGS,
        ...parsed,
        instagramUrl: resolveInstagramUrl(parsed.instagramUrl),
        bio: mergeBio(parsed.bio, DEFAULT_BIO_CONTENT),
      };
    }
  } catch {
    // ignore
  }

  try {
    const rawCategories = window.localStorage.getItem(LS_CATEGORIES_KEY);
    if (rawCategories) {
      const parsed = JSON.parse(rawCategories) as Category[];
      if (Array.isArray(parsed) && parsed.length > 0) categories = parsed;
    }
  } catch {
    // ignore
  }

  try {
    const rawDishes = window.localStorage.getItem(LS_DISHES_KEY);
    if (rawDishes) {
      const parsed = JSON.parse(rawDishes) as Dish[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        dishes = parsed.map((d, idx) => normalizeLocalDish(d, idx));
      }
    }
  } catch {
    // ignore
  }

  return { settings, categories, dishes };
}

function writeLocalDishes(dishes: Dish[]) {
  try {
    window.localStorage.setItem(LS_DISHES_KEY, JSON.stringify(dishes));
  } catch {
    // ignore
  }
}

function writeLocalCategories(categories: Category[]) {
  try {
    window.localStorage.setItem(LS_CATEGORIES_KEY, JSON.stringify(categories));
  } catch {
    // ignore
  }
}

function writeLocalSettings(settings: RestaurantSettings) {
  try {
    window.localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

/** Проверяет, авторизован ли реальный администратор в Supabase Auth */
async function hasActiveSupabaseSession(): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { data } = await supabase.auth.getSession();
    return Boolean(data.session);
  } catch {
    return false;
  }
}

let hasIsSpicyColumnCache: boolean | null = null;

async function upsertDishRowsSafe(rows: DbDishRow[]): Promise<void> {
  if (!supabase || rows.length === 0) return;

  const tryWithColumn = hasIsSpicyColumnCache !== false;
  const payload = rows.map((r) => {
    const copy = { ...r, updated_at: new Date().toISOString() };
    if (!tryWithColumn) delete copy.is_spicy;
    return copy;
  });

  const { error } = await supabase.from('dishes').upsert(payload, { onConflict: 'id' });
  if (!error) {
    if (tryWithColumn) hasIsSpicyColumnCache = true;
    return;
  }

  // Авто-fallback, если пользователь ещё не перезапустил обновлённый schema.sql с колонкой is_spicy
  if (tryWithColumn && (error.message?.includes('is_spicy') || error.code === 'PGRST204')) {
    hasIsSpicyColumnCache = false;
    const fallbackPayload = rows.map((r) => {
      const copy = { ...r, updated_at: new Date().toISOString() };
      delete copy.is_spicy;
      return copy;
    });
    const { error: retryErr } = await supabase
      .from('dishes')
      .upsert(fallbackPayload, { onConflict: 'id' });
    if (retryErr) throw retryErr;
    return;
  }

  throw error;
}

/**
 * Автоматически инициализирует пустую базу Supabase перед первым редактированием/удалением,
 * чтобы никогда не возникала ошибка внешнего ключа categories -> dishes.
 */
async function ensureRemoteSeeded(
  currentCategories: Category[],
  currentDishes: Dish[],
): Promise<void> {
  if (!supabase) return;
  const { count } = await supabase
    .from('categories')
    .select('id', { count: 'exact', head: true });

  if ((count ?? 0) > 0) return;

  const catRows = currentCategories.map((c, idx) => toDbCategory(c, idx));
  const { error: catErr } = await supabase
    .from('categories')
    .upsert(catRows, { onConflict: 'id' });
  if (catErr) throw catErr;

  const dishRows = currentDishes.map((d, idx) => toDbDish(d, idx, true));
  for (let i = 0; i < dishRows.length; i += 50) {
    await upsertDishRowsSafe(dishRows.slice(i, i + 50));
  }
}

/* ------------------------------------------------------------------ */
/* Публичные методы сервиса меню                                       */
/* ------------------------------------------------------------------ */

export interface MenuSnapshot {
  settings: RestaurantSettings;
  categories: Category[];
  dishes: Dish[];
  isRemoteEmpty: boolean;
  source: 'supabase' | 'local';
}

export async function fetchMenuSnapshot(): Promise<MenuSnapshot> {
  const local = readLocalSnapshot();
  if (!isSupabaseConfigured || !supabase) {
    return { ...local, isRemoteEmpty: false, source: 'local' };
  }

  try {
    const [settingsRes, categoriesRes, dishesRes] = await Promise.all([
      supabase.from('restaurant_settings').select('*').eq('id', 'default').maybeSingle(),
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      supabase.from('dishes').select('*').order('sort_order', { ascending: true }),
    ]);

    if (categoriesRes.error || dishesRes.error) {
      return { ...local, isRemoteEmpty: false, source: 'local' };
    }

    const remoteCategories = (categoriesRes.data as DbCategoryRow[] | null) ?? [];
    const remoteDishes = (dishesRes.data as DbDishRow[] | null) ?? [];
    const isRemoteEmpty = remoteCategories.length === 0 && remoteDishes.length === 0;

    const settings = settingsRes.data
      ? fromDbSettings(settingsRes.data as DbSettingsRow, local.settings)
      : local.settings;

    if (isRemoteEmpty) {
      return {
        settings,
        categories: local.categories,
        dishes: local.dishes,
        isRemoteEmpty: true,
        source: 'supabase',
      };
    }

    const mappedCategories = remoteCategories.map(fromDbCategory);
    const mappedDishes = remoteDishes.map(fromDbDish);

    // Синхронизируем локальный кэш с облаком
    writeLocalSettings(settings);
    writeLocalCategories(mappedCategories);
    writeLocalDishes(mappedDishes);

    return {
      settings,
      categories: mappedCategories,
      dishes: mappedDishes,
      isRemoteEmpty: false,
      source: 'supabase',
    };
  } catch {
    return { ...local, isRemoteEmpty: false, source: 'local' };
  }
}

export async function saveDishRemote(
  dish: Dish,
  nextDishesSnapshot: Dish[],
  currentCategories: Category[],
): Promise<void> {
  writeLocalDishes(nextDishesSnapshot);
  if (!(await hasActiveSupabaseSession()) || !supabase) return;

  await ensureRemoteSeeded(currentCategories, nextDishesSnapshot);
  const index = nextDishesSnapshot.findIndex((item) => item.id === dish.id);
  const row = toDbDish(dish, index >= 0 ? index : nextDishesSnapshot.length, true);
  await upsertDishRowsSafe([row]);
}

export async function deleteDishRemote(
  dishId: string,
  nextDishesSnapshot: Dish[],
  currentCategories: Category[],
): Promise<void> {
  writeLocalDishes(nextDishesSnapshot);
  if (!(await hasActiveSupabaseSession()) || !supabase) return;

  await ensureRemoteSeeded(currentCategories, nextDishesSnapshot);
  const { error } = await supabase.from('dishes').delete().eq('id', dishId);
  if (error) throw error;
}

export async function saveCategoriesRemote(nextCategories: Category[]): Promise<void> {
  writeLocalCategories(nextCategories);
  if (!(await hasActiveSupabaseSession()) || !supabase) return;

  const rows = nextCategories.map((c, idx) => toDbCategory(c, idx));
  const { error } = await supabase.from('categories').upsert(rows, { onConflict: 'id' });
  if (error) throw error;
}

export async function deleteCategoryRemote(
  categoryId: string,
  nextCategories: Category[],
  nextDishes: Dish[],
): Promise<void> {
  writeLocalCategories(nextCategories);
  writeLocalDishes(nextDishes);
  if (!(await hasActiveSupabaseSession()) || !supabase) return;

  await ensureRemoteSeeded(nextCategories, nextDishes);
  const { error } = await supabase.from('categories').delete().eq('id', categoryId);
  if (error) throw error;
}

let hasProfileContentColumnCache: boolean | null = null;

async function upsertSettingsSafe(settings: RestaurantSettings): Promise<void> {
  if (!supabase) return;
  const tryWithColumn = hasProfileContentColumnCache !== false;
  const row = toDbSettings(settings, tryWithColumn);
  const { error } = await supabase
    .from('restaurant_settings')
    .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: 'id' });

  if (!error) {
    if (tryWithColumn) hasProfileContentColumnCache = true;
    return;
  }

  if (tryWithColumn && (error.message?.includes('profile_content') || error.code === 'PGRST204')) {
    hasProfileContentColumnCache = false;
    const fallbackRow = toDbSettings(settings, false);
    const { error: retryErr } = await supabase
      .from('restaurant_settings')
      .upsert({ ...fallbackRow, updated_at: new Date().toISOString() }, { onConflict: 'id' });
    if (retryErr) throw retryErr;
    return;
  }

  throw error;
}

export async function saveRestaurantSettingsRemote(
  settings: RestaurantSettings,
): Promise<void> {
  writeLocalSettings(settings);
  if (!(await hasActiveSupabaseSession()) || !supabase) return;
  await upsertSettingsSafe(settings);
}

/**
 * Первичная миграция в 1 клик: переносит все категории, 134 блюда и профиль IZMIR в Supabase.
 */
export async function importBaseMenuToSupabase(): Promise<{
  categoriesCount: number;
  dishesCount: number;
}> {
  const categories = getInitialSeedCategories();
  const dishes = getInitialSeedDishes();

  writeLocalSettings(DEFAULT_RESTAURANT_SETTINGS);
  writeLocalCategories(categories);
  writeLocalDishes(dishes);

  if (!(await hasActiveSupabaseSession()) || !supabase) {
    return { categoriesCount: categories.length, dishesCount: dishes.length };
  }

  await upsertSettingsSafe(DEFAULT_RESTAURANT_SETTINGS);

  const categoryRows = categories.map((cat, idx) => toDbCategory(cat, idx));
  const { error: catErr } = await supabase
    .from('categories')
    .upsert(categoryRows, { onConflict: 'id' });
  if (catErr) throw catErr;

  const dishRows = dishes.map((dish, idx) => toDbDish(dish, idx, true));
  for (let i = 0; i < dishRows.length; i += 50) {
    await upsertDishRowsSafe(dishRows.slice(i, i + 50));
  }

  return { categoriesCount: categories.length, dishesCount: dishes.length };
}

/* ------------------------------------------------------------------ */
/* Клиентское сжатие фото через Canvas (max-width: 900px, WebP/JPEG)  */
/* ------------------------------------------------------------------ */

export async function compressImageFile(
  file: File,
  maxWidth = 900,
  quality = 0.82,
): Promise<{ blob: Blob; dataUrl: string; ext: string; mime: string }> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = bitmapUrl;
    });

    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    ctx.drawImage(img, 0, 0, width, height);

    const webpDataUrl = canvas.toDataURL('image/webp', quality);
    const supportsWebp = webpDataUrl.startsWith('data:image/webp');
    const mime = supportsWebp ? 'image/webp' : 'image/jpeg';
    const ext = supportsWebp ? 'webp' : 'jpg';
    const dataUrl = supportsWebp ? webpDataUrl : canvas.toDataURL('image/jpeg', quality);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error('Compression failed'))),
        mime,
        quality,
      );
    });

    return { blob, dataUrl, ext, mime };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function uploadDishImage(file: File, dishId: string): Promise<string> {
  const authed = await hasActiveSupabaseSession();
  const maxWidth = authed && supabase ? 900 : 640;
  const { blob, dataUrl, ext, mime } = await compressImageFile(file, maxWidth, 0.82);

  if (!authed || !supabase) {
    return dataUrl;
  }

  const safeId = dishId.replace(/[^a-zA-Z0-9_-]/g, '') || 'dish';
  const path = `dishes/${safeId}-${Date.now()}.${ext}`;

  const { error } = await supabase.storage.from('dish-images').upload(path, blob, {
    contentType: mime,
    upsert: true,
    cacheControl: '31536000',
  });

  if (error) {
    // Безопасный fallback на DataURL, если бакет ещё не создан в Supabase
    return dataUrl;
  }

  const { data } = supabase.storage.from('dish-images').getPublicUrl(path);
  return data.publicUrl;
}
