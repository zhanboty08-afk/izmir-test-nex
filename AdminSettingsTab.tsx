import { memo, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, Copy, Loader2, LogOut, Plus, Save, Trash2 } from 'lucide-react';
import { useMenuData } from '../../context/MenuDataContext';
import type { Lang } from '../../i18n/translations';
import type { BranchItem, RestaurantSettings } from '../../services/menuService';
import { copyTextToClipboard, useToast } from '../Toast';

interface AdminSettingsTabProps {
  onBackToMenu: () => void;
  onLogout: () => void;
}

const EDIT_LANGS: { code: Lang; label: string }[] = [
  { code: 'ru', label: 'RU' },
  { code: 'kz', label: 'KZ' },
  { code: 'en', label: 'EN' },
];

export const AdminSettingsTab = memo(function AdminSettingsTab({
  onBackToMenu,
  onLogout,
}: AdminSettingsTabProps) {
  const { settings, saveSettings } = useMenuData();
  const { showToast } = useToast();

  const [draft, setDraft] = useState<RestaurantSettings>(settings);
  const [editLang, setEditLang] = useState<Lang>('ru');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const updateLocalized = (
    field:
      | 'tagline'
      | 'profileEyebrow'
      | 'profileTitle'
      | 'legendTitle'
      | 'legend'
      | 'halalTitle'
      | 'halalDesc'
      | 'rulesTitle'
      | 'ruleService'
      | 'ruleAllergy'
      | 'rulePhotos',
    value: string,
  ) => {
    setDraft((prev) => ({
      ...prev,
      [field]: {
        ...prev[field],
        [editLang]: value,
      },
    }));
  };

  const updateBioLocalized = (
    field: 'heroBullets' | 'interiorTitle' | 'interiorDesc' | 'birthdayTitle' | 'birthdayDesc',
    value: string,
  ) => {
    setDraft((prev) => ({
      ...prev,
      bio: {
        ...prev.bio,
        [field]: {
          ...prev.bio[field],
          [editLang]: value,
        },
      },
    }));
  };

  const updateBranch = (idx: number, patch: Partial<BranchItem>) => {
    setDraft((prev) => {
      const next = [...prev.bio.branches];
      if (!next[idx]) return prev;
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, bio: { ...prev.bio, branches: next } };
    });
  };

  const addBranch = () => {
    const newBranch: BranchItem = {
      id: `branch-${Date.now().toString(36)}`,
      title: 'Новый филиал',
      address: 'Астана, ул. ...',
      whatsappPhone: draft.whatsappPhone || '77077309888',
      twogisUrl: '',
      yandexUrl: '',
      glovoUrl: '',
      woltUrl: '',
    };
    setDraft((prev) => ({
      ...prev,
      bio: { ...prev.bio, branches: [...prev.bio.branches, newBranch] },
    }));
  };

  const removeBranch = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      bio: {
        ...prev.bio,
        branches: prev.bio.branches.filter((_, i) => i !== idx),
      },
    }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await saveSettings(draft);
      showToast('Все настройки, филиалы и тексты визитки сохранены');
    } catch {
      showToast('Не удалось сохранить настройки');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-12">
      {/* Основные параметры заведения */}
      <section className="liquid-glass space-y-3 rounded-[22px] p-4">
        <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
          Основные параметры
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">Название бренда</span>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[14px] font-semibold text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">Обслуживание в зале (%)</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={30}
              value={draft.servicePercent}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  servicePercent: Math.max(0, Math.min(30, Number(e.target.value) || 0)),
                }))
              }
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[14px] font-semibold text-ink tabular outline-none focus:border-hairline-strong"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-[11.5px] font-medium text-subtle">
            Бейдж Халяль (пусто = скрыть)
          </span>
          <input
            type="text"
            value={draft.halalCertNumber}
            onChange={(e) => setDraft((prev) => ({ ...prev, halalCertNumber: e.target.value }))}
            placeholder="QMDB HALAL · halaldamu.kz"
            className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] text-ink outline-none focus:border-hairline-strong"
          />
        </label>
      </section>

      {/* Филиалы на отдельной странице визитки (/bio) */}
      <section className="liquid-glass space-y-3 rounded-[22px] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
              Страница визитки /bio ({draft.bio.branches.length})
            </h2>
            <p className="text-[11.5px] text-subtle">
              Отдельная мультиссылка для шапки Instagram: WhatsApp, 2GIS, Яндекс, Glovo, Wolt
            </p>
          </div>
          <button
            type="button"
            onClick={addBranch}
            className="press inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-active-bg px-3 text-[12px] font-semibold text-active-ink"
          >
            <Plus size={13} strokeWidth={2.3} aria-hidden />
            <span>Филиал</span>
          </button>
        </div>

        {/* Быстрая ссылка на /bio */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-hairline px-3 py-2">
          <span className="truncate font-mono text-[12px] text-muted">
            {typeof window !== 'undefined' ? `${window.location.origin}/bio` : 'https://izmi-menu.vercel.app/bio'}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={async () => {
                const bioUrl = `${window.location.origin}/bio`;
                const ok = await copyTextToClipboard(bioUrl);
                if (ok) showToast('Ссылка /bio скопирована');
              }}
              className="press liquid-glass liquid-glass-interactive inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium text-ink"
            >
              <Copy size={12} strokeWidth={2} aria-hidden />
              <span>Копировать</span>
            </button>
            <a
              href="/bio"
              target="_blank"
              rel="noopener noreferrer"
              className="press liquid-glass liquid-glass-interactive inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium text-ink"
            >
              <span>Открыть</span>
              <ArrowUpRight size={12} strokeWidth={2} aria-hidden />
            </a>
          </div>
        </div>

        <div className="space-y-3">
          {draft.bio.branches.map((branch, idx) => (
            <div key={branch.id} className="space-y-2.5 rounded-[16px] border border-hairline p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-ink">
                  Филиал #{idx + 1} · {branch.title || 'Без названия'}
                </span>
                {draft.bio.branches.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeBranch(idx)}
                    aria-label="Удалить филиал"
                    className="press grid size-7 cursor-pointer place-items-center rounded-full text-subtle hover:text-ink"
                  >
                    <Trash2 size={13} strokeWidth={1.9} aria-hidden />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={branch.title}
                  onChange={(e) => updateBranch(idx, { title: e.target.value })}
                  placeholder="Короткое имя (Сыганак, 15)"
                  className="liquid-glass h-9 rounded-[10px] px-2.5 text-[13px] font-medium text-ink outline-none"
                />
                <input
                  type="tel"
                  inputMode="tel"
                  value={branch.whatsappPhone}
                  onChange={(e) => updateBranch(idx, { whatsappPhone: e.target.value })}
                  placeholder="WhatsApp (77077309888)"
                  className="liquid-glass h-9 rounded-[10px] px-2.5 text-[13px] text-ink tabular outline-none"
                />
              </div>

              <input
                type="text"
                value={branch.address}
                onChange={(e) => updateBranch(idx, { address: e.target.value })}
                placeholder="Полный адрес (Астана, ул. Сыганак, 15)"
                className="liquid-glass h-9 w-full rounded-[10px] px-2.5 text-[13px] text-ink outline-none"
              />

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="url"
                  value={branch.twogisUrl}
                  onChange={(e) => updateBranch(idx, { twogisUrl: e.target.value })}
                  placeholder="Ссылка 2GIS"
                  className="liquid-glass h-9 rounded-[10px] px-2.5 text-[12px] text-ink outline-none"
                />
                <input
                  type="url"
                  value={branch.yandexUrl}
                  onChange={(e) => updateBranch(idx, { yandexUrl: e.target.value })}
                  placeholder="Ссылка Яндекс Еда"
                  className="liquid-glass h-9 rounded-[10px] px-2.5 text-[12px] text-ink outline-none"
                />
                <input
                  type="url"
                  value={branch.glovoUrl}
                  onChange={(e) => updateBranch(idx, { glovoUrl: e.target.value })}
                  placeholder="Ссылка Glovo (пусто = скрыть)"
                  className="liquid-glass h-9 rounded-[10px] px-2.5 text-[12px] text-ink outline-none"
                />
                <input
                  type="url"
                  value={branch.woltUrl}
                  onChange={(e) => updateBranch(idx, { woltUrl: e.target.value })}
                  placeholder="Ссылка Wolt (пусто = скрыть)"
                  className="liquid-glass h-9 rounded-[10px] px-2.5 text-[12px] text-ink outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Точки касания гостей: Wi-Fi, 2GIS, WhatsApp, Instagram */}
      <section className="liquid-glass space-y-3 rounded-[22px] p-4">
        <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
          Wi-Fi, контакты и Instagram
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Имя сети Wi-Fi (пусто = скрыть)
            </span>
            <input
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              value={draft.wifiSsid}
              onChange={(e) => setDraft((prev) => ({ ...prev, wifiSsid: e.target.value }))}
              placeholder="IZMIR_GUEST"
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] font-medium text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">Пароль от Wi-Fi</span>
            <input
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              value={draft.wifiPassword}
              onChange={(e) => setDraft((prev) => ({ ...prev, wifiPassword: e.target.value }))}
              placeholder="izmir2026"
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 font-mono text-[13.5px] text-ink outline-none focus:border-hairline-strong"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">Instagram @username</span>
            <input
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              value={draft.bio.instagramHandle}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  bio: { ...prev.bio, instagramHandle: e.target.value },
                }))
              }
              placeholder="izmir_cafe_astana"
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">Ссылка на Instagram</span>
            <input
              type="url"
              value={draft.instagramUrl}
              onChange={(e) => setDraft((prev) => ({ ...prev, instagramUrl: e.target.value }))}
              placeholder="https://instagram.com/izmir_cafe_astana/"
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] text-ink outline-none focus:border-hairline-strong"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">Основной WhatsApp (профиль)</span>
            <input
              type="tel"
              inputMode="tel"
              value={draft.whatsappPhone}
              onChange={(e) => setDraft((prev) => ({ ...prev, whatsappPhone: e.target.value }))}
              placeholder="77077309888"
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] font-medium text-ink tabular outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">Основная ссылка 2GIS (профиль)</span>
            <input
              type="url"
              value={draft.twogisUrl}
              onChange={(e) => setDraft((prev) => ({ ...prev, twogisUrl: e.target.value }))}
              placeholder="https://2gis.kz/..."
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] text-ink outline-none focus:border-hairline-strong"
            />
          </label>
        </div>
      </section>

      {/* Все тексты визитки (/) и профиля ресторана на RU / KZ / EN */}
      <section className="liquid-glass space-y-3.5 rounded-[22px] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">
              Тексты визитки и профиля ресторана
            </h2>
            <p className="text-[11.5px] text-subtle">
              Любой заголовок или абзац можно изменить или очистить
            </p>
          </div>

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

        {/* Тезисы, Интерьер и День рождения на главной визитке */}
        <div className="space-y-2.5">
          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Тезисы на главном экране визитки ({editLang.toUpperCase()}, каждый с новой строки)
            </span>
            <textarea
              rows={3}
              value={draft.bio.heroBullets[editLang]}
              onChange={(e) => updateBioLocalized('heroBullets', e.target.value)}
              className="liquid-glass mt-1 w-full rounded-[12px] p-3 text-[13px] leading-[1.45] text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Заголовок блока «Интерьер» ({editLang.toUpperCase()})
            </span>
            <input
              type="text"
              value={draft.bio.interiorTitle[editLang]}
              onChange={(e) => updateBioLocalized('interiorTitle', e.target.value)}
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] font-medium text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Текст блока «Интерьер» ({editLang.toUpperCase()})
            </span>
            <textarea
              rows={3}
              value={draft.bio.interiorDesc[editLang]}
              onChange={(e) => updateBioLocalized('interiorDesc', e.target.value)}
              className="liquid-glass mt-1 w-full rounded-[12px] p-3 text-[13px] leading-[1.45] text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11.5px] font-medium text-subtle">
                Заголовок акции ДР ({editLang.toUpperCase()})
              </span>
              <input
                type="text"
                value={draft.bio.birthdayTitle[editLang]}
                onChange={(e) => updateBioLocalized('birthdayTitle', e.target.value)}
                className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] font-medium text-ink outline-none focus:border-hairline-strong"
              />
            </label>

            <label className="block">
              <span className="text-[11.5px] font-medium text-subtle">
                Условие акции ДР ({editLang.toUpperCase()})
              </span>
              <input
                type="text"
                value={draft.bio.birthdayDesc[editLang]}
                onChange={(e) => updateBioLocalized('birthdayDesc', e.target.value)}
                className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13px] text-ink outline-none focus:border-hairline-strong"
              />
            </label>
          </div>
        </div>

        {/* Тексты окна профиля внутри меню */}
        <div className="space-y-2.5 border-t border-hairline pt-3">
          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Подзаголовок под названием в меню ({editLang.toUpperCase()})
            </span>
            <input
              type="text"
              value={draft.tagline[editLang]}
              onChange={(e) => updateLocalized('tagline', e.target.value)}
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11.5px] font-medium text-subtle">
                Надзаголовок профиля ({editLang.toUpperCase()})
              </span>
              <input
                type="text"
                value={draft.profileEyebrow[editLang]}
                onChange={(e) => updateLocalized('profileEyebrow', e.target.value)}
                className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] text-ink outline-none focus:border-hairline-strong"
              />
            </label>

            <label className="block">
              <span className="text-[11.5px] font-medium text-subtle">
                Главный заголовок профиля ({editLang.toUpperCase()})
              </span>
              <input
                type="text"
                value={draft.profileTitle[editLang]}
                onChange={(e) => updateLocalized('profileTitle', e.target.value)}
                className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] font-semibold text-ink outline-none focus:border-hairline-strong"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Заголовок описания в профиле ({editLang.toUpperCase()})
            </span>
            <input
              type="text"
              value={draft.legendTitle[editLang]}
              onChange={(e) => updateLocalized('legendTitle', e.target.value)}
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] font-medium text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Текст описания в профиле ({editLang.toUpperCase()})
            </span>
            <textarea
              rows={4}
              value={draft.legend[editLang]}
              onChange={(e) => updateLocalized('legend', e.target.value)}
              className="liquid-glass mt-1 w-full rounded-[12px] p-3 text-[13px] leading-[1.5] text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Заголовок блока Халяль ({editLang.toUpperCase()}, пусто = скрыть)
            </span>
            <input
              type="text"
              value={draft.halalTitle[editLang]}
              onChange={(e) => updateLocalized('halalTitle', e.target.value)}
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] font-medium text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Описание сертификации ({editLang.toUpperCase()})
            </span>
            <textarea
              rows={2}
              value={draft.halalDesc[editLang]}
              onChange={(e) => updateLocalized('halalDesc', e.target.value)}
              className="liquid-glass mt-1 w-full rounded-[12px] p-3 text-[13px] leading-[1.5] text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Заголовок раздела правил ({editLang.toUpperCase()})
            </span>
            <input
              type="text"
              value={draft.rulesTitle[editLang]}
              onChange={(e) => updateLocalized('rulesTitle', e.target.value)}
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13.5px] text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Правило 1 — Обслуживание ({editLang.toUpperCase()})
            </span>
            <input
              type="text"
              value={draft.ruleService[editLang]}
              onChange={(e) => updateLocalized('ruleService', e.target.value)}
              className="liquid-glass mt-1 h-10 w-full rounded-[12px] px-3 text-[13px] text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Правило 2 — Аллергены ({editLang.toUpperCase()})
            </span>
            <textarea
              rows={2}
              value={draft.ruleAllergy[editLang]}
              onChange={(e) => updateLocalized('ruleAllergy', e.target.value)}
              className="liquid-glass mt-1 w-full rounded-[12px] p-3 text-[13px] leading-[1.45] text-ink outline-none focus:border-hairline-strong"
            />
          </label>

          <label className="block">
            <span className="text-[11.5px] font-medium text-subtle">
              Правило 3 — Фотографии ({editLang.toUpperCase()})
            </span>
            <textarea
              rows={2}
              value={draft.rulePhotos[editLang]}
              onChange={(e) => updateLocalized('rulePhotos', e.target.value)}
              className="liquid-glass mt-1 w-full rounded-[12px] p-3 text-[13px] leading-[1.45] text-ink outline-none focus:border-hairline-strong"
            />
          </label>
        </div>
      </section>

      <button
        type="submit"
        disabled={saving}
        className="press flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-active-bg px-5 text-[14px] font-semibold text-active-ink disabled:opacity-50"
      >
        {saving ? (
          <Loader2 size={16} className="animate-spin" aria-hidden />
        ) : (
          <Save size={16} strokeWidth={2} aria-hidden />
        )}
        <span>Сохранить все настройки</span>
      </button>

      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={onBackToMenu}
          className="press liquid-glass liquid-glass-interactive inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-medium text-ink"
        >
          <ArrowLeft size={15} strokeWidth={1.9} aria-hidden />
          <span>Назад в меню</span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="press liquid-glass liquid-glass-interactive inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-medium text-muted hover:text-ink"
        >
          <LogOut size={15} strokeWidth={1.9} aria-hidden />
          <span>Выйти</span>
        </button>
      </div>
    </form>
  );
});
