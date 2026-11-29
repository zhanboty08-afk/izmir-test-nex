import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { motion, useReducedMotion } from 'motion/react';
import { Check, Globe } from 'lucide-react';
import { LANGUAGES, useLanguage, type Lang } from '../i18n/translations';

export function LanguageSwitcher() {
  const { lang, setLang, t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const current = LANGUAGES.find((item) => item.code === lang) ?? LANGUAGES[0];

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <motion.button
          type="button"
          aria-label={t.languageAria}
          whileTap={reduceMotion ? undefined : { scale: 0.96 }}
          className="press apple-glass-floating liquid-glass-interactive inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold tracking-[0.02em] text-ink"
        >
          <Globe size={15} strokeWidth={1.6} aria-hidden className="opacity-85" />
          <span>{current.short}</span>
        </motion.button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={14}
          className="dd-content apple-glass-popover z-50 min-w-[172px] rounded-[20px] p-1.5 text-ink outline-none"
        >
          <DropdownMenu.RadioGroup value={lang} onValueChange={(next) => setLang(next as Lang)}>
            {LANGUAGES.map((option) => {
              const selected = option.code === lang;
              return (
                <DropdownMenu.RadioItem
                  key={option.code}
                  value={option.code}
                  className={[
                    'flex h-9 cursor-pointer items-center justify-between gap-3 rounded-[13px] px-3 text-[13.5px] outline-none transition-colors duration-150 select-none',
                    selected
                      ? 'apple-glass-active-pill font-semibold'
                      : 'dropdown-item-highlight text-ink/90',
                  ].join(' ')}
                >
                  <span>{option.nativeName}</span>
                  <span className="flex items-center gap-1.5">
                    <span
                      className={[
                        'text-[11px] font-medium tracking-[0.04em]',
                        selected ? 'opacity-65' : 'text-subtle',
                      ].join(' ')}
                    >
                      {option.short}
                    </span>
                    <span className="grid size-4 place-items-center">
                      <DropdownMenu.ItemIndicator>
                        <Check size={14} strokeWidth={2.25} aria-hidden />
                      </DropdownMenu.ItemIndicator>
                    </span>
                  </span>
                </DropdownMenu.RadioItem>
              );
            })}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
