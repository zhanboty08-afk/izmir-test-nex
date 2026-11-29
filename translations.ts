import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { trackAnalyticsEvent } from '../services/analyticsService';

export type Lang = 'ru' | 'kz' | 'en';
export type LocalizedText = Record<Lang, string>;

export const LANGUAGES: { code: Lang; short: string; nativeName: string; htmlLang: string }[] = [
  { code: 'ru', short: 'RU', nativeName: 'Русский', htmlLang: 'ru' },
  { code: 'kz', short: 'KZ', nativeName: 'Қазақша', htmlLang: 'kk' },
  { code: 'en', short: 'EN', nativeName: 'English', htmlLang: 'en' },
];

export interface UIStrings {
  skipToMenu: string;
  halalServicePill: (pct: number) => string;
  serviceShort: (pct: number) => string;
  brandSubtitle: string;
  aboutRestaurantBtn: string;
  searchPlaceholder: string;
  searchAria: string;
  clearSearch: string;
  toggleSearch: string;
  filterLabel: string;
  sortLabel: string;
  languageAria: string;
  themeToLight: string;
  themeToDark: string;
  allSectionsSearchHint: (count: number) => string;
  foundCount: (count: number) => string;
  itemsCount: (count: number) => string;
  fromPrice: (formatted: string) => string;
  reset: string;
  resetFilters: string;
  nothingFound: string;
  nothingFoundHint: string;
  spicyBadge: string;
  stopListBadge: string;
  stopListUnavailableBtn: string;
  filters: {
    all: string;
    spicy: string;
    nonSpicy: string;
  };
  sorts: {
    default: string;
    priceAsc: string;
    priceDesc: string;
  };
  ingredients: string;
  chooseVariantTitle: string;
  donerExtrasTitle: string;
  nutritionTitle: string;
  kcalUnit: string;
  proteinShort: string;
  fatShort: string;
  carbsShort: string;
  allergyNoticeShort: string;
  alsoRecommend: string;
  close: string;
  scrollToTop: string;
  footerLine: (pct: number) => string;
  notepad: {
    addAria: (name: string) => string;
    decreaseAria: (name: string) => string;
    increaseAria: (name: string) => string;
    addToNotepadBtn: (priceFormatted: string) => string;
    addedToast: string;
    floatingLabel: string;
    sheetTitle: string;
    tableBadge: (table: string) => string;
    clearAria: string;
    clearConfirmToast: string;
    emptyTitle: string;
    emptyHint: string;
    subtotalLabel: string;
    serviceLabel: (pct: number) => string;
    estimatedTotalLabel: string;
    showWaiterBtn: string;
    copyBtn: string;
    copiedToast: string;
    waiterEyebrow: string;
    waiterTitle: string;
    waiterHint: string;
    backToMenuBtn: string;
    orderHeaderCopy: (restaurantName: string, table: string | null) => string;
  };
  touchpoints: {
    wifiTitle: string;
    wifiHint: string;
    wifiCopiedToast: string;
    twogisLabel: string;
    twogisSub: string;
    whatsappBtn: string;
    whatsappMessage: (restaurantName: string) => string;
  };
  bio: {
    openMenuBtn: string;
    openMenuShort: string;
    branchesTitle: string;
    writeWhatsapp: string;
    route2gis: string;
    deliveryLabel: string;
    menuBlockTitle: string;
    menuBlockDesc: (count: number) => string;
    popularTitle: string;
    popularDesc: string;
    popularSlides: {
      breakfast: string;
      doner: string;
      oriental: string;
      desserts: string;
    };
    birthdayBadge: string;
    birthdayBookBtn: string;
    addressesTitle: string;
    buildRoute: string;
    socialsTitle: string;
    backToBioBtn: string;
  };
  profile: {
    title: (name: string) => string;
    eyebrow: string;
    legendTitle: string;
    legendP1: string;
    legendP2: string;
    halalTitle: string;
    halalDesc: string;
    rulesTitle: string;
    ruleService: (pct: number) => string;
    ruleAllergy: string;
    rulePhotos: string;
  };
}

function pluralRu(count: number, forms: [string, string, string]): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

export const translations: Record<Lang, UIStrings> = {
  ru: {
    skipToMenu: 'Перейти к меню',
    halalServicePill: (pct) => `QMDB HALAL · ${pct}% сервис`,
    serviceShort: (pct) => `${pct}% сервис`,
    brandSubtitle: 'Сеть кафе и ресторанов · Жемчужина Эгейского моря',
    aboutRestaurantBtn: 'О ресторане и Wi-Fi',
    searchPlaceholder: 'Найти блюдо или ингредиент...',
    searchAria: 'Поиск по меню IZMIR',
    clearSearch: 'Очистить поиск',
    toggleSearch: 'Поиск и фильтры',
    filterLabel: 'Фильтр по остроте',
    sortLabel: 'Сортировка',
    languageAria: 'Выбрать язык меню',
    themeToLight: 'Включить светлую тему',
    themeToDark: 'Включить тёмную тему',
    allSectionsSearchHint: (n) =>
      `Поиск по всему меню · ${n}\u00A0${pluralRu(n, ['позиция', 'позиции', 'позиций'])}`,
    foundCount: (n) => `Найдено: ${n}\u00A0${pluralRu(n, ['позиция', 'позиции', 'позиций'])}`,
    itemsCount: (n) => `${n}\u00A0${pluralRu(n, ['блюдо', 'блюда', 'блюд'])}`,
    fromPrice: (p) => `от ${p}`,
    reset: 'Сбросить',
    resetFilters: 'Сбросить фильтры',
    nothingFound: 'Ничего не найдено',
    nothingFoundHint: 'Попробуйте другое слово или сбросьте выбранные фильтры.',
    spicyBadge: 'Острое',
    stopListBadge: 'Стоп-лист',
    stopListUnavailableBtn: 'Временно в стоп-листе',
    filters: {
      all: 'Все блюда',
      spicy: 'Острое',
      nonSpicy: 'Без острого',
    },
    sorts: {
      default: 'По умолчанию',
      priceAsc: 'Сначала дешевле',
      priceDesc: 'Сначала дороже',
    },
    ingredients: 'Состав и подача',
    chooseVariantTitle: 'Выберите вариант',
    donerExtrasTitle: 'Добавки к блюду',
    nutritionTitle: 'Пищевая ценность (на порцию)',
    kcalUnit: 'ккал',
    proteinShort: 'Б',
    fatShort: 'Ж',
    carbsShort: 'У',
    allergyNoticeShort: 'Пожалуйста, предупредите официанта в случае пищевой аллергии.',
    alsoRecommend: 'Также рекомендуем',
    close: 'Закрыть',
    scrollToTop: 'Наверх',
    footerLine: (pct) =>
      `QMDB HALAL (halaldamu.kz) · Обслуживание ${pct}% · Пожалуйста, предупредите официанта в случае пищевой аллергии`,
    notepad: {
      addAria: (name) => `Добавить «${name}» в блокнот гостя`,
      decreaseAria: (name) => `Уменьшить количество «${name}»`,
      increaseAria: (name) => `Увеличить количество «${name}»`,
      addToNotepadBtn: (price) => `Добавить в блокнот · ${price}`,
      addedToast: 'Добавлено в ваш список',
      floatingLabel: 'Список',
      sheetTitle: 'Ваш список',
      tableBadge: (table) => `Стол №${table}`,
      clearAria: 'Очистить список',
      clearConfirmToast: 'Список очищен',
      emptyTitle: 'Список пока пуст',
      emptyHint: 'Нажимайте «+» рядом с ценой блюда, чтобы собрать заказ и показать его официанту.',
      subtotalLabel: 'Сумма блюд',
      serviceLabel: (pct) => `Обслуживание (${pct}%)`,
      estimatedTotalLabel: 'Итого ориентировочно',
      showWaiterBtn: 'Показать официанту',
      copyBtn: 'Скопировать',
      copiedToast: 'Скопировано',
      waiterEyebrow: 'Экран для официанта',
      waiterTitle: 'Заказ гостя',
      waiterHint: 'Покажите этот экран официанту для быстрого приёма заказа',
      backToMenuBtn: 'Назад к меню',
      orderHeaderCopy: (name, table) =>
        `${name} — Список гостя${table ? ` (Стол №${table})` : ''}`,
    },
    touchpoints: {
      wifiTitle: 'Гостевой Wi-Fi',
      wifiHint: 'Нажмите, чтобы скопировать пароль',
      wifiCopiedToast: 'Пароль от Wi-Fi скопирован',
      twogisLabel: '2GIS',
      twogisSub: 'Маршрут и отзывы',
      whatsappBtn: 'Забронировать столик в WhatsApp',
      whatsappMessage: (name) => `Здравствуйте! Хочу забронировать столик в ресторане ${name}.`,
    },
    bio: {
      openMenuBtn: 'Открыть интерактивное меню',
      openMenuShort: 'Меню',
      branchesTitle: 'Выберите филиал',
      writeWhatsapp: 'Написать в WhatsApp',
      route2gis: '2GIS · Маршрут',
      deliveryLabel: 'Заказать доставку',
      menuBlockTitle: 'Меню ресторана',
      menuBlockDesc: (n) => `${n} блюд с фото, ценами, составом и блокнотом гостя — без PDF`,
      popularTitle: 'Популярные блюда в нашем меню',
      popularDesc:
        'Популярные блюда нашей сети кафе и ресторанов и авторская подача шеф-поваров не оставят вас равнодушными.',
      popularSlides: {
        breakfast: 'Гости любят начинать день с наших завтраков',
        doner: 'Обожают наш легендарный донер с Павлодара',
        oriental: 'Высоко оценивают восточную кухню',
        desserts: 'Десерты собственного приготовления',
      },
      birthdayBadge: 'Скидка −10%',
      birthdayBookBtn: 'Забронировать стол в WhatsApp',
      addressesTitle: 'Наши адреса',
      buildRoute: 'Построить маршрут',
      socialsTitle: 'Следите за нами в соцсетях',
      backToBioBtn: 'Филиалы и доставка',
    },
    profile: {
      title: (name) => `Профиль ресторана ${name}`,
      eyebrow: 'Сеть кафе и ресторанов',
      legendTitle: 'Легенда Смирны — Жемчужина Эгейского моря',
      legendP1:
        'История Измира восходит к древней Смирне на побережье Малой Азии: по преданию, город был заложен царём Танталом и получил своё имя в честь легендарной королевы амазонок Смирны.',
      legendP2:
        'Сегодня солнечный Измир называют «Жемчужиной Эгейского моря» — городом щедрого гостеприимства, ароматных специй, ремесленной выпечки и богатой гастрономической культуры на стыке Востока и Средиземноморья. В сети IZMIR мы бережно передаём этот вкус в каждом блюде.',
      halalTitle: 'Сертификация QMDB Halal',
      halalDesc:
        'Вся мясная продукция и ингредиенты сети IZMIR строго соответствуют стандартам Халяль и сертифицированы ДУМК (QMDB Halal · halaldamu.kz).',
      rulesTitle: 'Условия и важная информация',
      ruleService: (pct) => `Обслуживание в зале составляет ${pct}% от суммы счёта.`,
      ruleAllergy:
        'Если у вас есть пищевая аллергия или индивидуальная непереносимость продуктов, пожалуйста, заранее предупредите официанта.',
      rulePhotos:
        'Фотографии в цифровом меню носят ознакомительный характер; подача блюда может незначительно отличаться.',
    },
  },
  kz: {
    skipToMenu: 'Мәзірге өту',
    halalServicePill: (pct) => `QMDB HALAL · ${pct}% қызмет`,
    serviceShort: (pct) => `${pct}% қызмет`,
    brandSubtitle: 'Кафе мен мейрамханалар желісі · Эгей теңізінің інжу-маржаны',
    aboutRestaurantBtn: 'Мейрамхана және Wi-Fi',
    searchPlaceholder: 'Тағам немесе құрамын іздеу...',
    searchAria: 'IZMIR мәзірінен іздеу',
    clearSearch: 'Іздеуді тазалау',
    toggleSearch: 'Іздеу және сүзгілер',
    filterLabel: 'Ащылығы бойынша сүзгі',
    sortLabel: 'Сұрыптау',
    languageAria: 'Мәзір тілін таңдау',
    themeToLight: 'Жарық тақырыпты қосу',
    themeToDark: 'Қараңғы тақырыпты қосу',
    allSectionsSearchHint: (n) => `Бүкіл мәзір бойынша · ${n}\u00A0тағам`,
    foundCount: (n) => `Табылды: ${n}\u00A0тағам`,
    itemsCount: (n) => `${n}\u00A0тағам`,
    fromPrice: (p) => `${p} бастап`,
    reset: 'Тазалау',
    resetFilters: 'Сүзгілерді тазалау',
    nothingFound: 'Ештеңе табылмады',
    nothingFoundHint: 'Басқа сөз жазып көріңіз немесе сүзгілерді тазалаңыз.',
    spicyBadge: 'Ащы',
    stopListBadge: 'Таусылды',
    stopListUnavailableBtn: 'Уақытша таусылды',
    filters: {
      all: 'Барлық тағам',
      spicy: 'Ащы',
      nonSpicy: 'Ащы емес',
    },
    sorts: {
      default: 'Әдепкі бойынша',
      priceAsc: 'Алдымен арзаны',
      priceDesc: 'Алдымен қымбаты',
    },
    ingredients: 'Құрамы мен ұсынылуы',
    chooseVariantTitle: 'Түрін таңдаңыз',
    donerExtrasTitle: 'Қосымша ингредиенттер',
    nutritionTitle: 'Тағамдық құндылығы (1 порция)',
    kcalUnit: 'ккал',
    proteinShort: 'А',
    fatShort: 'М',
    carbsShort: 'К',
    allergyNoticeShort: 'Тағамдық аллергияңыз болса, даяшыға алдын ала ескертуіңізді сұраймыз.',
    alsoRecommend: 'Сондай-ақ ұсынамыз',
    close: 'Жабу',
    scrollToTop: 'Жоғарыға',
    footerLine: (pct) =>
      `QMDB HALAL (halaldamu.kz) · Қызмет көрсету ${pct}% · Тағамдық аллергияңыз болса, даяшыға ескертіңіз`,
    notepad: {
      addAria: (name) => `«${name}» тағамын тізімге қосу`,
      decreaseAria: (name) => `«${name}» санын азайту`,
      increaseAria: (name) => `«${name}» санын көбейту`,
      addToNotepadBtn: (price) => `Тізімге қосу · ${price}`,
      addedToast: 'Тізімге қосылды',
      floatingLabel: 'Тізім',
      sheetTitle: 'Сіздің тізіміңіз',
      tableBadge: (table) => `Үстел №${table}`,
      clearAria: 'Тізімді тазалау',
      clearConfirmToast: 'Тізім тазаланды',
      emptyTitle: 'Тізім әзірге бос',
      emptyHint: 'Даяшыға көрсету үшін тағам бағасының жанындағы «+» батырмасын басыңыз.',
      subtotalLabel: 'Тағамдар сомасы',
      serviceLabel: (pct) => `Қызмет көрсету (${pct}%)`,
      estimatedTotalLabel: 'Болжамды жиыны',
      showWaiterBtn: 'Даяшыға көрсету',
      copyBtn: 'Көшіру',
      copiedToast: 'Көшірілді',
      waiterEyebrow: 'Даяшыға арналған экран',
      waiterTitle: 'Қонақ тапсырысы',
      waiterHint: 'Тапсырысты жылдам қабылдау үшін осы экранды даяшыға көрсетіңіз',
      backToMenuBtn: 'Мәзірге оралу',
      orderHeaderCopy: (name, table) =>
        `${name} — Қонақ тізімі${table ? ` (Үстел №${table})` : ''}`,
    },
    touchpoints: {
      wifiTitle: 'Қонақ Wi-Fi желісі',
      wifiHint: 'Құпиясөзді көшіру үшін басыңыз',
      wifiCopiedToast: 'Wi-Fi құпиясөзі көшірілді',
      twogisLabel: '2GIS',
      twogisSub: 'Бағыт және пікірлер',
      whatsappBtn: 'WhatsApp арқылы үстел брондау',
      whatsappMessage: (name) =>
        `Сәлеметсіз бе! ${name} мейрамханасынан үстел брондағым келеді.`,
    },
    bio: {
      openMenuBtn: 'Интерактивті мәзірді ашу',
      openMenuShort: 'Мәзір',
      branchesTitle: 'Филиалды таңдаңыз',
      writeWhatsapp: 'WhatsApp-қа жазу',
      route2gis: '2GIS · Бағыт',
      deliveryLabel: 'Жеткізуге тапсырыс беру',
      menuBlockTitle: 'Мейрамхана мәзірі',
      menuBlockDesc: (n) => `${n} тағам: фото, баға, құрам және қонақ тізімі — PDF-сіз`,
      popularTitle: 'Мәзіріміздегі танымал тағамдар',
      popularDesc:
        'Желіміздің танымал тағамдары мен бас аспаздардың авторлық ұсынысы сізді бейжай қалдырмайды.',
      popularSlides: {
        breakfast: 'Қонақтар күнді біздің таңғы астан бастауды ұнатады',
        doner: 'Павлодардан келген аңызға айналған донерімізді сүйіп жейді',
        oriental: 'Шығыс асханасын жоғары бағалайды',
        desserts: 'Өз қолымызбен дайындалған десерттер',
      },
      birthdayBadge: 'Жеңілдік −10%',
      birthdayBookBtn: 'WhatsApp арқылы үстел брондау',
      addressesTitle: 'Біздің мекенжайлар',
      buildRoute: 'Бағытты ашу',
      socialsTitle: 'Әлеуметтік желілерде бізбен бірге болыңыз',
      backToBioBtn: 'Филиалдар мен жеткізу',
    },
    profile: {
      title: (name) => `${name} мейрамханасы туралы`,
      eyebrow: 'Кафе мен мейрамханалар желісі',
      legendTitle: 'Ежелгі Смирна аңызы — Эгей теңізінің інжу-маржаны',
      legendP1:
        'Измир тарихы Кіші Азия жағалауындағы ежелгі Смирна қаласынан бастау алады: аңыз бойынша қаланың негізін Тантал патша қалап, оған амазонкалар патшайымы Смирнаның есімі берілген.',
      legendP2:
        'Бүгінгі шуақты Измир — «Эгей теңізінің інжу-маржаны», дархан қонақжайлылықтың, хош иісті дәмдеуіштер мен бай гастрономиялық мәдениеттің ордасы. IZMIR желісінде біз осы шынайы дәмді әр қонаққа ұсынамыз.',
      halalTitle: 'QMDB Halal сертификаты',
      halalDesc:
        'IZMIR желісіндегі барлық ет өнімдері мен тағамдар Халал стандарттарына толық сәйкес келеді және ҚМДБ (QMDB Halal · halaldamu.kz) тарапынан сертификатталған.',
      rulesTitle: 'Қонақтарға арналған ережелер',
      ruleService: (pct) => `Мейрамханада қызмет көрсету ақысы — шот сомасының ${pct}%.`,
      ruleAllergy:
        'Егер сізде тағамдық аллергия немесе қандай да бір өнімге жеке төзімсіздік болса, даяшыға алдын ала ескертуіңізді сұраймыз.',
      rulePhotos:
        'Мәзірдегі фотосуреттер таныстыру мақсатында берілген; тағамның нақты берілуі аздап ерекшеленуі мүмкін.',
    },
  },
  en: {
    skipToMenu: 'Skip to menu',
    halalServicePill: (pct) => `QMDB HALAL · ${pct}% service`,
    serviceShort: (pct) => `${pct}% service`,
    brandSubtitle: 'Cafe & Restaurant Chain · Pearl of the Aegean',
    aboutRestaurantBtn: 'About & Wi-Fi',
    searchPlaceholder: 'Search dishes or ingredients...',
    searchAria: 'Search IZMIR menu',
    clearSearch: 'Clear search',
    toggleSearch: 'Search & filters',
    filterLabel: 'Spiciness filter',
    sortLabel: 'Sort by',
    languageAria: 'Select menu language',
    themeToLight: 'Switch to light theme',
    themeToDark: 'Switch to dark theme',
    allSectionsSearchHint: (n) => `Searching full menu · ${n}\u00A0${n === 1 ? 'dish' : 'dishes'}`,
    foundCount: (n) => `Found: ${n}\u00A0${n === 1 ? 'dish' : 'dishes'}`,
    itemsCount: (n) => `${n}\u00A0${n === 1 ? 'dish' : 'dishes'}`,
    fromPrice: (p) => `from ${p}`,
    reset: 'Reset',
    resetFilters: 'Reset filters',
    nothingFound: 'Nothing found',
    nothingFoundHint: 'Try another keyword or clear your active filters.',
    spicyBadge: 'Spicy',
    stopListBadge: 'Sold Out',
    stopListUnavailableBtn: 'Temporarily sold out',
    filters: {
      all: 'All dishes',
      spicy: 'Spicy',
      nonSpicy: 'Non-spicy',
    },
    sorts: {
      default: 'Featured',
      priceAsc: 'Price: Low to High',
      priceDesc: 'Price: High to Low',
    },
    ingredients: 'Ingredients & serving',
    chooseVariantTitle: 'Select option',
    donerExtrasTitle: 'Extra toppings',
    nutritionTitle: 'Nutrition (per serving)',
    kcalUnit: 'kcal',
    proteinShort: 'P',
    fatShort: 'F',
    carbsShort: 'C',
    allergyNoticeShort: 'Please inform your server of any food allergies prior to ordering.',
    alsoRecommend: 'We also recommend',
    close: 'Close',
    scrollToTop: 'Back to top',
    footerLine: (pct) =>
      `QMDB HALAL (halaldamu.kz) · ${pct}% service charge · Please inform your server of any food allergies`,
    notepad: {
      addAria: (name) => `Add "${name}" to guest notepad`,
      decreaseAria: (name) => `Decrease quantity of "${name}"`,
      increaseAria: (name) => `Increase quantity of "${name}"`,
      addToNotepadBtn: (price) => `Add to notepad · ${price}`,
      addedToast: 'Added to your list',
      floatingLabel: 'List',
      sheetTitle: 'Your List',
      tableBadge: (table) => `Table #${table}`,
      clearAria: 'Clear list',
      clearConfirmToast: 'List cleared',
      emptyTitle: 'Your list is empty',
      emptyHint: 'Tap "+" next to any dish price to build your order and show it to your waiter.',
      subtotalLabel: 'Dishes subtotal',
      serviceLabel: (pct) => `Service charge (${pct}%)`,
      estimatedTotalLabel: 'Estimated total',
      showWaiterBtn: 'Show to waiter',
      copyBtn: 'Copy',
      copiedToast: 'Copied',
      waiterEyebrow: 'Waiter Display Mode',
      waiterTitle: 'Guest Selection',
      waiterHint: 'Show this screen to your waiter for fast order entry',
      backToMenuBtn: 'Back to menu',
      orderHeaderCopy: (name, table) =>
        `${name} — Guest List${table ? ` (Table #${table})` : ''}`,
    },
    touchpoints: {
      wifiTitle: 'Guest Wi-Fi',
      wifiHint: 'Tap to copy password',
      wifiCopiedToast: 'Wi-Fi password copied',
      twogisLabel: '2GIS',
      twogisSub: 'Directions & reviews',
      whatsappBtn: 'Book a table on WhatsApp',
      whatsappMessage: (name) => `Hello! I would like to book a table at ${name} restaurant.`,
    },
    bio: {
      openMenuBtn: 'Open interactive menu',
      openMenuShort: 'Menu',
      branchesTitle: 'Choose a location',
      writeWhatsapp: 'Message on WhatsApp',
      route2gis: '2GIS · Directions',
      deliveryLabel: 'Order delivery',
      menuBlockTitle: 'Restaurant Menu',
      menuBlockDesc: (n) => `${n} dishes with photos, prices, ingredients & guest list — no PDFs`,
      popularTitle: 'Popular dishes on our menu',
      popularDesc:
        'Signature favorites and chef-crafted plating across our cafe and restaurant chain.',
      popularSlides: {
        breakfast: 'Guests love starting the day with our breakfasts',
        doner: 'Our legendary doner from Pavlodar',
        oriental: 'Highly rated Eastern cuisine',
        desserts: 'House-made artisan desserts',
      },
      birthdayBadge: '10% Off',
      birthdayBookBtn: 'Book a table on WhatsApp',
      addressesTitle: 'Our Locations',
      buildRoute: 'Get directions',
      socialsTitle: 'Follow us on social media',
      backToBioBtn: 'Locations & delivery',
    },
    profile: {
      title: (name) => `${name} Restaurant Profile`,
      eyebrow: 'Cafe & Restaurant Chain',
      legendTitle: 'The Legend of Smyrna — Pearl of the Aegean',
      legendP1:
        'Izmir traces its roots to ancient Smyrna on the Aegean coast of Asia Minor — founded, according to legend, by King Tantalus and named after Smyrna, the mythical Queen of the Amazons.',
      legendP2:
        'Today, sunlit Izmir is celebrated as the "Pearl of the Aegean Sea" — a crossroads of warm hospitality, fragrant spices, artisan baking and rich culinary heritage where East meets the Mediterranean. At IZMIR, we honor that tradition in every dish.',
      halalTitle: 'QMDB Halal Certified',
      halalDesc:
        'All meats and ingredients served across IZMIR strictly comply with Halal standards, certified by QMDB Halal (halaldamu.kz).',
      rulesTitle: 'House Policies & Guest Notice',
      ruleService: (pct) => `A ${pct}% dine-in service charge applies.`,
      ruleAllergy:
        'Please notify your server in advance if you have any food allergies or dietary sensitivities.',
      rulePhotos:
        'Menu photographs are for illustrative purposes; actual plating may vary slightly.',
    },
  },
};

const STORAGE_KEY = 'izmir-lang';

function readInitialLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ru' || saved === 'kz' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  return 'ru';
}

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: UIStrings;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);

  const setLang = useCallback((next: Lang) => {
    setLangState((prev) => {
      if (prev !== next) {
        trackAnalyticsEvent({ eventType: 'lang_switch', language: next });
      }
      return next;
    });
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const meta = LANGUAGES.find((item) => item.code === lang);
    document.documentElement.lang = meta?.htmlLang ?? 'ru';
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, t: translations[lang] }),
    [lang, setLang],
  );

  return createElement(LanguageContext.Provider, { value }, children);
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
