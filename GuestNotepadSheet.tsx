import { memo } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ClipboardList, Copy, Eye, Minus, Plus, Trash2, X } from 'lucide-react';
import { useMenuData } from '../context/MenuDataContext';
import { useNotepad } from '../context/NotepadContext';
import { useLanguage } from '../i18n/translations';
import { dishThumbUrl, formatPrice } from '../lib/menu';
import { ResponsiveSheet } from './ResponsiveSheet';
import { copyTextToClipboard, useToast } from './Toast';

/**
 * Плавающая стеклянная капсула «Блокнота гостя» (внизу слева):
 * Появляется только когда есть хотя бы 1 позиция и не открыта ни одна модалка/шторка.
 */
export const FloatingNotepadPill = memo(function FloatingNotepadPill({
  hidden,
}: {
  hidden: boolean;
}) {
  const { lang } = useLanguage();
  const reduceMotion = useReducedMotion();
  const { totalCount, estimatedTotal, setNotepadOpen } = useNotepad();

  const visible = totalCount > 0 && !hidden;

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          key="floating-notepad-pill"
          type="button"
          onClick={() => setNotepadOpen(true)}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.95 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="press apple-glass-notepad fixed bottom-[calc(20px+env(safe-area-inset-bottom,0px))] left-4 z-30 inline-flex h-[46px] max-w-[calc(100vw-86px)] cursor-pointer items-center gap-2.5 rounded-full pr-4 pl-2"
        >
          <span
            style={{
              backgroundColor: 'var(--notepad-glass-badge-bg)',
              color: 'var(--notepad-glass-badge-ink)',
            }}
            className="grid size-[30px] shrink-0 place-items-center rounded-full"
          >
            <ClipboardList size={15} strokeWidth={2.1} aria-hidden />
          </span>
          <span className="inline-flex items-center gap-1.5 truncate text-[13.5px] font-semibold tabular">
            <span>{totalCount}</span>
            <span aria-hidden className="opacity-45">
              ·
            </span>
            <span>{formatPrice(estimatedTotal, lang)}</span>
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
});

/**
 * Полноэкранный сверхконтрастный «Экран для официанта» (#080808 / #FFFFFF)
 */
const WaiterScreenModal = memo(function WaiterScreenModal() {
  const { lang, t } = useLanguage();
  const { settings } = useMenuData();
  const {
    resolvedItems,
    subtotal,
    serviceAmount,
    estimatedTotal,
    tableNumber,
    waiterModeOpen,
    setWaiterModeOpen,
  } = useNotepad();

  return (
    <Dialog.Root open={waiterModeOpen} onOpenChange={setWaiterModeOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay fixed inset-0 z-[70] bg-black" />
        <Dialog.Content
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="waiter-screen-shell fixed inset-0 z-[70] flex flex-col bg-[#080808] text-white outline-none"
        >
          {/* Верхняя шапка экрана официанта */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/12 px-4 pt-[calc(14px+env(safe-area-inset-top,0px))] pb-3.5 sm:px-6">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
                {settings.name} · {t.notepad.waiterEyebrow}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <Dialog.Title className="text-[22px] leading-none font-bold tracking-[-0.025em] text-white">
                  {t.notepad.waiterTitle}
                </Dialog.Title>
                {tableNumber && (
                  <span className="waiter-pill inline-flex items-center rounded-full bg-white px-3 py-1 text-[13px] leading-none font-bold text-black tabular">
                    {t.notepad.tableBadge(tableNumber)}
                  </span>
                )}
              </div>
              <Dialog.Description className="sr-only">{t.notepad.waiterHint}</Dialog.Description>
            </div>

            <button
              type="button"
              onClick={() => setWaiterModeOpen(false)}
              aria-label={t.close}
              className="press grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-white text-black"
            >
              <X size={19} strokeWidth={2.3} aria-hidden />
            </button>
          </div>

          {/* Крупный читаемый список позиций для официанта */}
          <div className="scrollbar-none flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
            <div className="mx-auto max-w-[640px] space-y-3">
              {resolvedItems.map((item, idx) => {
                const showRuSub = lang !== 'ru' && item.dish.name.ru !== item.dish.name[lang];
                return (
                  <div
                    key={item.entry.key}
                    className="waiter-item flex items-start justify-between gap-3.5 rounded-[20px] border border-white/12 bg-white/[0.05] p-3.5 sm:p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[12px] font-semibold text-white/45 tabular">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <p className="text-[18px] leading-[1.24] font-semibold tracking-[-0.015em] text-white sm:text-[20px]">
                          {item.dish.name[lang]}
                        </p>
                      </div>

                      {showRuSub && (
                        <p className="mt-0.5 pl-6 text-[13.5px] font-medium text-white/65">
                          {item.dish.name.ru}
                        </p>
                      )}

                      {(item.variantLabel || item.addonLabels.length > 0) && (
                        <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
                          {item.variantLabel && (
                            <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-semibold text-black">
                              {item.variantLabel}
                            </span>
                          )}
                          {item.addonLabels.map((addon) => (
                            <span
                              key={addon}
                              className="rounded-full border border-white/20 px-2.5 py-0.5 text-[12px] font-medium text-white/90"
                            >
                              + {addon}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className="waiter-pill inline-flex h-9 min-w-[48px] items-center justify-center rounded-full bg-white px-3 text-[16px] font-bold text-black tabular">
                        ×{item.entry.qty}
                      </span>
                      <span className="text-[13px] font-medium text-white/65 tabular">
                        {formatPrice(item.linePrice, lang)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Итоговая сводка счёта внизу */}
          <div className="shrink-0 border-t border-white/12 bg-[#0c0c0e] px-4 pt-3.5 pb-[calc(16px+env(safe-area-inset-bottom,0px))] sm:px-6">
            <div className="mx-auto max-w-[640px]">
              <div className="flex items-center justify-between text-[13.5px] text-white/65 tabular">
                <span>{t.notepad.subtotalLabel}</span>
                <span>{formatPrice(subtotal, lang)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[13.5px] text-white/65 tabular">
                <span>{t.notepad.serviceLabel(settings.servicePercent)}</span>
                <span>{formatPrice(serviceAmount, lang)}</span>
              </div>
              <div className="mt-2.5 flex items-baseline justify-between border-t border-white/12 pt-2.5 tabular">
                <span className="text-[15px] font-semibold text-white">
                  {t.notepad.estimatedTotalLabel}
                </span>
                <span className="text-[24px] leading-none font-bold tracking-[-0.02em] text-white">
                  {formatPrice(estimatedTotal, lang)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setWaiterModeOpen(false)}
                className="press mt-3.5 flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-white text-[14px] font-semibold text-black"
              >
                {t.notepad.backToMenuBtn}
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
});

/**
 * Шторка «Блокнот гостя» + полноэкранный режим для официанта
 */
export const GuestNotepadSheet = memo(function GuestNotepadSheet() {
  const { lang, t } = useLanguage();
  const { settings } = useMenuData();
  const { showToast } = useToast();
  const {
    resolvedItems,
    subtotal,
    serviceAmount,
    estimatedTotal,
    tableNumber,
    notepadOpen,
    setNotepadOpen,
    setWaiterModeOpen,
    updateEntryQty,
    clearNotepad,
    buildFormattedOrderText,
  } = useNotepad();

  const handleCopy = async () => {
    const text = buildFormattedOrderText(settings.name, t, lang);
    const ok = await copyTextToClipboard(text);
    if (ok) showToast(t.notepad.copiedToast);
  };

  const handleClear = () => {
    clearNotepad();
    setNotepadOpen(false);
    showToast(t.notepad.clearConfirmToast);
  };

  const handleShowWaiter = () => {
    setNotepadOpen(false);
    window.setTimeout(() => setWaiterModeOpen(true), 60);
  };

  return (
    <>
      <ResponsiveSheet
        open={notepadOpen}
        onClose={() => setNotepadOpen(false)}
        desktopMaxHeightClass="max-h-[min(86dvh,740px)]"
        mobileMaxHeightClass="max-h-[90dvh]"
      >
        {({ Title, Description }) => (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Шапка шторки */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-hairline px-4 pt-2 pb-3 md:px-5 md:pt-4">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Title className="text-[19px] leading-tight font-semibold tracking-[-0.022em] text-ink">
                  {t.notepad.sheetTitle}
                </Title>
                {tableNumber && (
                  <span className="rounded-full bg-active-bg px-2.5 py-0.5 text-[11.5px] font-semibold text-active-ink tabular">
                    {t.notepad.tableBadge(tableNumber)}
                  </span>
                )}
                <Description className="sr-only">{t.notepad.waiterHint}</Description>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {resolvedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label={t.notepad.clearAria}
                    className="press liquid-glass liquid-glass-interactive grid size-[34px] cursor-pointer place-items-center rounded-full text-muted hover:text-ink"
                  >
                    <Trash2 size={15} strokeWidth={1.85} aria-hidden />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotepadOpen(false)}
                  aria-label={t.close}
                  className="press apple-glass-active-pill grid size-[34px] cursor-pointer place-items-center rounded-full"
                >
                  <X size={16} strokeWidth={2.2} aria-hidden />
                </button>
              </div>
            </div>

            {resolvedItems.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
                <span className="liquid-glass grid size-11 place-items-center rounded-full text-muted">
                  <ClipboardList size={18} strokeWidth={1.7} aria-hidden />
                </span>
                <p className="mt-3.5 text-[16px] font-semibold text-ink">{t.notepad.emptyTitle}</p>
                <p className="mt-1.5 max-w-[30ch] text-[13px] leading-[1.5] text-muted">
                  {t.notepad.emptyHint}
                </p>
              </div>
            ) : (
              <>
                {/* Список позиций */}
                <div
                  data-sheet-scroll=""
                  className="scrollbar-none min-h-0 flex-1 divide-y divide-hairline overflow-y-auto overscroll-contain px-4 md:px-5"
                >
                  {resolvedItems.map((item) => {
                    const details = [
                      item.variantLabel,
                      ...item.addonLabels.map((a) => `+ ${a}`),
                    ].filter(Boolean);

                    return (
                      <div key={item.entry.key} className="flex items-center gap-3 py-3.5">
                        {item.dish.image && (
                          <img
                            src={dishThumbUrl(item.dish.image)}
                            width={48}
                            height={48}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="size-12 shrink-0 rounded-[12px] bg-plate object-cover"
                          />
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="clamp-2 text-[14px] leading-[1.25] font-medium text-ink">
                            {item.dish.name[lang]}
                          </p>
                          {details.length > 0 && (
                            <p className="mt-0.5 text-[11.5px] leading-[1.35] text-muted">
                              {details.join(' · ')}
                            </p>
                          )}
                          <p className="mt-1 text-[13px] font-semibold text-ink tabular">
                            {formatPrice(item.linePrice, lang)}
                          </p>
                        </div>

                        <div className="liquid-glass inline-flex h-[32px] shrink-0 items-center gap-1 rounded-full px-1">
                          <button
                            type="button"
                            aria-label={t.notepad.decreaseAria(item.dish.name[lang])}
                            onClick={() => updateEntryQty(item.entry.key, -1)}
                            className="press grid size-[24px] cursor-pointer place-items-center rounded-full text-ink"
                          >
                            <Minus size={13} strokeWidth={2.1} aria-hidden />
                          </button>
                          <span className="min-w-[20px] text-center text-[12.5px] font-semibold text-ink tabular">
                            {item.entry.qty}
                          </span>
                          <button
                            type="button"
                            aria-label={t.notepad.increaseAria(item.dish.name[lang])}
                            onClick={() => updateEntryQty(item.entry.key, 1)}
                            className="press grid size-[24px] cursor-pointer place-items-center rounded-full text-ink"
                          >
                            <Plus size={13} strokeWidth={2.1} aria-hidden />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Прозрачный расчёт чека и 2 главные кнопки */}
                <div className="shrink-0 border-t border-hairline px-4 pt-3.5 pb-[calc(16px+env(safe-area-inset-bottom,0px))] md:px-5 md:pb-5">
                  <div className="space-y-1.5 text-[13px] text-muted tabular">
                    <div className="flex items-center justify-between">
                      <span>{t.notepad.subtotalLabel}</span>
                      <span>{formatPrice(subtotal, lang)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{t.notepad.serviceLabel(settings.servicePercent)}</span>
                      <span>{formatPrice(serviceAmount, lang)}</span>
                    </div>
                    <div className="flex items-baseline justify-between border-t border-hairline pt-2 text-ink">
                      <span className="text-[14px] font-semibold">
                        {t.notepad.estimatedTotalLabel}
                      </span>
                      <span className="text-[19px] leading-none font-bold tracking-[-0.02em]">
                        {formatPrice(estimatedTotal, lang)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleShowWaiter}
                      className="press apple-glass-active-pill inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-[13.5px] font-semibold"
                    >
                      <Eye size={16} strokeWidth={2} aria-hidden />
                      <span>{t.notepad.showWaiterBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopy}
                      className="press liquid-glass liquid-glass-interactive inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium text-ink"
                    >
                      <Copy size={15} strokeWidth={1.85} aria-hidden />
                      <span>{t.notepad.copyBtn}</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </ResponsiveSheet>

      <WaiterScreenModal />
    </>
  );
});
