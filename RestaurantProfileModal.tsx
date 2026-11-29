import { memo, useState, type ComponentType } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Camera,
  Check,
  Copy,
  MapPin,
  MessageCircle,
  Percent,
  ShieldCheck,
  Sparkles,
  Wifi,
  X,
} from 'lucide-react';
import { useMenuData } from '../context/MenuDataContext';
import { useLanguage } from '../i18n/translations';
import { sanitizeHttpUrl } from '../lib/menu';
import { ResponsiveSheet, type SheetTextPrimitiveProps } from './ResponsiveSheet';
import { copyTextToClipboard, useToast } from './Toast';

interface RestaurantProfileModalProps {
  open: boolean;
  onClose: () => void;
}

const ProfileContent = memo(function ProfileContent({
  Title,
  Description,
  onClose,
}: {
  Title: ComponentType<SheetTextPrimitiveProps>;
  Description: ComponentType<SheetTextPrimitiveProps>;
  onClose: () => void;
}) {
  const { lang, t } = useLanguage();
  const { settings } = useMenuData();
  const { showToast } = useToast();
  const [wifiCopied, setWifiCopied] = useState(false);

  const handleCopyWifi = async () => {
    if (!settings.wifiPassword) return;
    const ok = await copyTextToClipboard(settings.wifiPassword);
    if (ok) {
      setWifiCopied(true);
      showToast(t.touchpoints.wifiCopiedToast);
      window.setTimeout(() => setWifiCopied(false), 2000);
    }
  };

  const safeTwogisUrl = sanitizeHttpUrl(settings.twogisUrl);
  const cleanWhatsappPhone = settings.whatsappPhone.replace(/[^\d]/g, '');
  const whatsappHref = cleanWhatsappPhone
    ? `https://wa.me/${cleanWhatsappPhone}?text=${encodeURIComponent(
        t.touchpoints.whatsappMessage(settings.name),
      )}`
    : undefined;

  const eyebrowText = settings.profileEyebrow[lang]?.trim();
  const titleText = settings.profileTitle[lang]?.trim() || settings.name;
  const legendTitleText = settings.legendTitle[lang]?.trim();
  const legendParagraphs = (settings.legend[lang] || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const showLegendBlock = Boolean(legendTitleText || legendParagraphs.length > 0);

  const halalTitleText = settings.halalTitle[lang]?.trim();
  const halalDescText = settings.halalDesc[lang]?.trim();
  const halalBadgeText = settings.halalCertNumber.includes('·')
    ? settings.halalCertNumber.split('·')[1].trim()
    : settings.halalCertNumber.trim();
  const showHalalBlock = Boolean(halalTitleText || halalDescText);

  const rulesTitleText = settings.rulesTitle[lang]?.trim();
  const ruleServiceText = settings.ruleService[lang]?.trim();
  const ruleAllergyText = settings.ruleAllergy[lang]?.trim();
  const rulePhotosText = settings.rulePhotos[lang]?.trim();
  const showRulesBlock = Boolean(ruleServiceText || ruleAllergyText || rulePhotosText);

  return (
    <div
      data-sheet-scroll=""
      className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-[calc(24px+env(safe-area-inset-bottom,0px))] md:p-6"
    >
      {/* Шапка профиля */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            aria-hidden
            className="apple-glass-emblem grid size-11 shrink-0 place-items-center rounded-full text-ink"
          >
            <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
              <path
                d="M17.5 6.2A8.5 8.5 0 1 0 22.8 18a6.8 6.8 0 1 1-5.3-11.8Z"
                stroke="currentColor"
                strokeWidth="1.7"
              />
              <path
                d="M19.5 10.5v7M17.8 10.5h3.4M17.8 17.5h3.4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div>
            {eyebrowText && <p className="text-[11.5px] font-medium text-subtle">{eyebrowText}</p>}
            <Title className="text-[20px] leading-[1.18] font-semibold tracking-[-0.025em] text-ink">
              {titleText}
            </Title>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="press hit-area apple-glass-active-pill grid size-[34px] shrink-0 cursor-pointer place-items-center rounded-full"
        >
          <X size={16} strokeWidth={2.2} aria-hidden />
        </button>
      </div>

      {/* Быстрые точки касания гостей: Wi-Fi, 2GIS, WhatsApp */}
      <div className="mt-4 space-y-2">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {settings.wifiSsid && (
            <button
              type="button"
              onClick={handleCopyWifi}
              className="press liquid-glass liquid-glass-interactive flex cursor-pointer items-center justify-between gap-3 rounded-[18px] p-3.5 text-left"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-active-bg text-active-ink">
                  {wifiCopied ? (
                    <Check size={16} strokeWidth={2.3} aria-hidden />
                  ) : (
                    <Wifi size={16} strokeWidth={2} aria-hidden />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-ink">
                    {settings.wifiSsid}
                  </p>
                  <p className="truncate font-mono text-[11.5px] text-muted tabular">
                    {settings.wifiPassword || t.touchpoints.wifiHint}
                  </p>
                </div>
              </div>
              <Copy size={14} strokeWidth={1.8} aria-hidden className="shrink-0 text-subtle" />
            </button>
          )}

          {safeTwogisUrl && (
            <a
              href={safeTwogisUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="press liquid-glass liquid-glass-interactive flex items-center justify-between gap-3 rounded-[18px] p-3.5 text-left"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="liquid-glass grid size-9 shrink-0 place-items-center rounded-full border border-hairline-strong text-ink">
                  <MapPin size={16} strokeWidth={1.9} aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-ink">
                    {t.touchpoints.twogisLabel}
                  </p>
                  <p className="truncate text-[11.5px] text-muted">{t.touchpoints.twogisSub}</p>
                </div>
              </div>
              <ArrowUpRight
                size={15}
                strokeWidth={1.9}
                aria-hidden
                className="shrink-0 text-subtle"
              />
            </a>
          )}
        </div>

        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="press apple-glass-active-pill flex h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-[13.5px] font-semibold"
          >
            <MessageCircle size={16} strokeWidth={2.1} aria-hidden />
            <span>{t.touchpoints.whatsappBtn}</span>
          </a>
        )}
      </div>

      {/* Блок описания заведения (полностью редактируемый заголовок и любое число абзацев) */}
      {showLegendBlock ? (
        <div className="liquid-glass mt-4 rounded-[20px] p-4">
          {legendTitleText && (
            <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
              <Sparkles size={15} strokeWidth={1.65} aria-hidden className="shrink-0 opacity-80" />
              <span>{legendTitleText}</span>
            </div>
          )}
          {legendParagraphs.length > 0 ? (
            <>
              <Description
                className={[
                  'text-[13px] leading-[1.55] text-muted',
                  legendTitleText ? 'mt-2' : '',
                ].join(' ')}
              >
                {legendParagraphs[0]}
              </Description>
              {legendParagraphs.slice(1).map((paragraph, idx) => (
                <p key={idx} className="mt-2 text-[13px] leading-[1.55] text-muted">
                  {paragraph}
                </p>
              ))}
            </>
          ) : (
            <Description className="sr-only">{titleText}</Description>
          )}
        </div>
      ) : (
        <Description className="sr-only">{titleText}</Description>
      )}

      {/* Блок сертификации Халяль (полностью редактируемый, скрывается если очищен) */}
      {showHalalBlock && (
        <div className="liquid-glass mt-3 rounded-[20px] p-4">
          <div className="flex items-center justify-between gap-2">
            {halalTitleText && (
              <div className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
                <ShieldCheck size={16} strokeWidth={1.75} aria-hidden className="shrink-0" />
                <span>{halalTitleText}</span>
              </div>
            )}
            {halalBadgeText && (
              <span className="rounded-full border border-hairline-strong px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.04em] text-ink tabular">
                {halalBadgeText}
              </span>
            )}
          </div>
          {halalDescText && (
            <p className="mt-1.5 text-[13px] leading-[1.5] text-muted">{halalDescText}</p>
          )}
        </div>
      )}

      {/* Условия и правила для гостей (каждый пункт редактируется или скрывается) */}
      {showRulesBlock && (
        <div className="mt-4 border-t border-hairline pt-3.5">
          {rulesTitleText && (
            <h3 className="text-[12px] font-semibold tracking-[0.02em] text-subtle uppercase">
              {rulesTitleText}
            </h3>
          )}

          <ul className="mt-2.5 space-y-2.5 text-[13px] leading-[1.48] text-muted">
            {ruleServiceText && (
              <li className="flex items-start gap-2.5">
                <Percent
                  size={15}
                  strokeWidth={1.7}
                  aria-hidden
                  className="mt-0.5 shrink-0 text-ink"
                />
                <span>{ruleServiceText}</span>
              </li>
            )}
            {ruleAllergyText && (
              <li className="flex items-start gap-2.5">
                <AlertCircle
                  size={15}
                  strokeWidth={1.7}
                  aria-hidden
                  className="mt-0.5 shrink-0 text-ink"
                />
                <span>{ruleAllergyText}</span>
              </li>
            )}
            {rulePhotosText && (
              <li className="flex items-start gap-2.5">
                <Camera
                  size={15}
                  strokeWidth={1.7}
                  aria-hidden
                  className="mt-0.5 shrink-0 text-ink"
                />
                <span>{rulePhotosText}</span>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
});

export const RestaurantProfileModal = memo(function RestaurantProfileModal({
  open,
  onClose,
}: RestaurantProfileModalProps) {
  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      desktopMaxHeightClass="max-h-[min(86dvh,720px)]"
      mobileMaxHeightClass="max-h-[90dvh]"
    >
      {({ Title, Description }) => (
        <ProfileContent Title={Title} Description={Description} onClose={onClose} />
      )}
    </ResponsiveSheet>
  );
});
