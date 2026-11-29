import { useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'motion/react';
import { ChevronUp } from 'lucide-react';
import { useLanguage } from '../i18n/translations';

interface ScrollToTopButtonProps {
  hidden: boolean;
  notepadVisible?: boolean;
}

export function ScrollToTopButton({ hidden, notepadVisible = false }: ScrollToTopButtonProps) {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const [scrolledPast, setScrolledPast] = useState(false);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const past = latest > 420;
    setScrolledPast((prev) => (prev === past ? prev : past));
  });

  const visible = scrolledPast && !hidden;

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          key="scroll-top"
          type="button"
          aria-label={t.scrollToTop}
          onClick={() =>
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
          }
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.84, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.84, y: 8 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className={[
            'press apple-glass-floating liquid-glass-interactive fixed right-4 z-30 grid size-[46px] cursor-pointer place-items-center rounded-full text-ink',
            notepadVisible
              ? 'bottom-[calc(20px+env(safe-area-inset-bottom,0px))] max-[359px]:bottom-[calc(74px+env(safe-area-inset-bottom,0px))]'
              : 'bottom-[calc(20px+env(safe-area-inset-bottom,0px))]',
          ].join(' ')}
        >
          <ChevronUp size={19} strokeWidth={2.2} aria-hidden />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
