import { memo, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  sections,
  type Category,
  type CategoryId,
  type SectionId,
} from '../../data/menu';
import { useMenuData } from '../../context/MenuDataContext';
import type { Lang } from '../../i18n/translations';
import { ResponsiveSheet } from '../ResponsiveSheet';
import { useToast } from '../Toast';

const EDIT_LANGS: { code: Lang; label: string }[] = [
  { code: 'ru', label: 'RU' },
  { code: 'kz', label: 'KZ' },
  { code: 'en', label: 'EN' },
];

export const AdminCategoriesManager = memo(function AdminCategoriesManager() {
  const { categories, dishes, saveCategory, moveCategory, deleteCategory } = useMenuData();
  const { showToast } = useToast();

  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [editLang, setEditLang] = useState<Lang>('ru');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openNewCategory = () => {
    setIsNew(true);
    setEditLang('ru');
    setEditingCat({
      id: `cat-${Date.now().toString(36)}` as CategoryId,
      section: 'main-oriental',
      name: { ru: '', kz: '', en: '' },
      isVisible: true,
      sortOrder: categories.length,
    });
  };

  const openEditCategory = (cat: Category) => {
    setIsNew(false);
    setEditLang('ru');
    setEditingCat({
      ...cat,
      name: { ...cat.name },
    });
  };

  const handleToggleVisible = async (cat: Category) => {
    try {
      await saveCategory({ ...cat, isVisible: cat.isVisible === false });
      showToast(cat.isVisible === false ? 'Категория включена' : 'Категория скрыта из меню');
    } catch {
      showToast('Не удалось изменить видимость категории');
    }
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingCat) return;
    const ru = editingCat.name.ru.trim();
    if (!ru) {
      showToast('Введите название категории (RU)');
      setEditLang('ru');
      return;
    }

    try {
      await saveCategory({
        ...editingCat,
        name: {
          ru,
          kz: editingCat.name.kz.trim() || ru,
          en: editingCat.name.en.trim() || ru,
        },
      });
      showToast(isNew ? 'Категория создана' : 'Категория обновлена');
      setEditingCat(null);
    } catch {
      showToast('Ошибка сохранения категории');
    }
  };

  const handleDelete = async (catId: string) => {
    if (confirmDeleteId !== catId) {
      setConfirmDeleteId(catId);
      return;
    }
    try {
      await deleteCategory(catId);
      setConfirmDeleteId(null);
      showToast('Категория удалена');
    } catch {
      showToast('Не удалось удалить категорию');
    }
  };

  return (
    <div className="space-y-3 pb-8">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12.5px] text-muted">
          Меняйте порядок, скрывайте сезонные разделы или создавайте новые категории.
        </p>
        <button
          type="button"
          onClick={openNewCategory}
          className="press inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-active-bg px-3.5 text-[12.5px] font-semibold text-active-ink"
        >
          <Plus size={14} strokeWidth={2.3} aria-hidden />
          <span>Категория</span>
        </button>
      </div>

      <div className="divide-y divide-hairline rounded-[20px] border border-hairline px-3.5">
        {categories.map((cat, idx) => {
          const visible = cat.isVisible !== false;
          const sectionTitle = sections.find((s) => s.id === cat.section)?.name.ru ?? cat.section;
          const count = dishes.filter((d) => d.category === cat.id).length;

          return (
            <div
              key={cat.id}
              className={[
                'flex items-center justify-between gap-2 py-3',
                visible ? '' : 'opacity-45',
              ].join(' ')}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-ink">{cat.name.ru}</p>
                <p className="truncate text-[11.5px] text-subtle tabular">
                  {sectionTitle} · {count} блюд
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void moveCategory(cat.id, -1)}
                  aria-label="Поднять выше"
                  className="press liquid-glass grid size-8 cursor-pointer place-items-center rounded-full text-ink disabled:opacity-30"
                >
                  <ArrowUp size={13} strokeWidth={2} aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={idx === categories.length - 1}
                  onClick={() => void moveCategory(cat.id, 1)}
                  aria-label="Опустить ниже"
                  className="press liquid-glass grid size-8 cursor-pointer place-items-center rounded-full text-ink disabled:opacity-30"
                >
                  <ArrowDown size={13} strokeWidth={2} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleVisible(cat)}
                  aria-label={visible ? 'Скрыть категорию' : 'Показать категорию'}
                  className="press liquid-glass grid size-8 cursor-pointer place-items-center rounded-full text-ink"
                >
                  {visible ? (
                    <Eye size={13} strokeWidth={1.9} aria-hidden />
                  ) : (
                    <EyeOff size={13} strokeWidth={1.9} aria-hidden />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEditCategory(cat)}
                  aria-label="Переименовать"
                  className="press liquid-glass grid size-8 cursor-pointer place-items-center rounded-full text-ink"
                >
                  <Pencil size={13} strokeWidth={1.9} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(cat.id)}
                  aria-label="Удалить категорию"
                  className={[
                    'press inline-flex h-8 cursor-pointer items-center justify-center rounded-full px-2 text-[11px] font-semibold',
                    confirmDeleteId === cat.id
                      ? 'border border-spicy-border bg-spicy-bg text-spicy'
                      : 'liquid-glass text-muted hover:text-ink',
                  ].join(' ')}
                >
                  {confirmDeleteId === cat.id ? (
                    <span>Удалить?</span>
                  ) : (
                    <Trash2 size={13} strokeWidth={1.9} aria-hidden />
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Шторка создания / редактирования категории */}
      <ResponsiveSheet
        open={Boolean(editingCat)}
        onClose={() => setEditingCat(null)}
        desktopMaxHeightClass="max-h-[min(80dvh,560px)]"
        mobileMaxHeightClass="max-h-[85dvh]"
      >
        {({ Title, Description }) =>
          editingCat ? (
            <form onSubmit={handleSave} className="flex flex-col p-4 md:p-5">
              <div className="flex items-center justify-between gap-2 pb-3">
                <div>
                  <Title className="text-[18px] font-semibold text-ink">
                    {isNew ? 'Новая категория' : 'Редактировать категорию'}
                  </Title>
                  <Description className="text-[11.5px] text-subtle">
                    Название на 3 языках и привязка к главному разделу
                  </Description>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className="press grid size-[34px] cursor-pointer place-items-center rounded-full bg-active-bg text-active-ink"
                >
                  <X size={16} strokeWidth={2.2} aria-hidden />
                </button>
              </div>

              <div className="space-y-3 pt-2">
                <label className="block">
                  <span className="text-[11.5px] font-medium text-subtle">
                    Главный раздел с иллюстрацией
                  </span>
                  <select
                    value={editingCat.section}
                    onChange={(e) =>
                      setEditingCat((prev) =>
                        prev ? { ...prev, section: e.target.value as SectionId } : prev,
                      )
                    }
                    className="liquid-glass mt-1 h-10 w-full rounded-[12px] bg-transparent px-3 text-[13.5px] font-medium text-ink outline-none"
                  >
                    {sections.map((sec) => (
                      <option key={sec.id} value={sec.id} className="bg-[#131316] text-white">
                        {sec.name.ru}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="rounded-[16px] border border-hairline p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-medium text-subtle">
                      Название категории
                    </span>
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
                    value={editingCat.name[editLang]}
                    onChange={(e) =>
                      setEditingCat((prev) =>
                        prev
                          ? { ...prev, name: { ...prev.name, [editLang]: e.target.value } }
                          : prev,
                      )
                    }
                    placeholder={`Название (${editLang.toUpperCase()})`}
                    className="liquid-glass mt-2.5 h-10 w-full rounded-[12px] px-3 text-[14px] font-medium text-ink outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="press mt-5 flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-active-bg text-[14px] font-semibold text-active-ink"
              >
                {isNew ? 'Создать категорию' : 'Сохранить категорию'}
              </button>
            </form>
          ) : null
        }
      </ResponsiveSheet>
    </div>
  );
});
