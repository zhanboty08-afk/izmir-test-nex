import {
  useEffect,
  useRef,
  type ComponentType,
  type ReactNode,
} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useMediaQuery } from '../hooks/useMediaQuery';

export interface SheetTextPrimitiveProps {
  className?: string;
  children?: ReactNode;
}

interface ResponsiveSheetProps {
  open: boolean;
  onClose: () => void;
  desktopMaxHeightClass?: string;
  mobileMaxHeightClass?: string;
  children: (primitives: {
    Title: ComponentType<SheetTextPrimitiveProps>;
    Description: ComponentType<SheetTextPrimitiveProps>;
  }) => ReactNode;
}

/**
 * Единая быстрая модалка / шторка IZMIR без тяжёлого Vaul и без перерисовки фона:
 * - Десктоп (>= 640px): центрированное окно с 180ms GPU-анимацией (transform + opacity).
 * - Мобильные (< 640px): плавная нижняя шторка 210ms с прямым 120fps свайпом вниз без React-ререндеров.
 */
export function ResponsiveSheet({
  open,
  onClose,
  desktopMaxHeightClass = 'max-h-[min(88dvh,780px)]',
  mobileMaxHeightClass = 'max-h-[92dvh]',
  children,
}: ResponsiveSheetProps) {
  const isDesktop = useMediaQuery('(min-width: 640px)');
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || isDesktop) return;

    let cleanup: (() => void) | undefined;
    const raf = window.requestAnimationFrame(() => {
      const content = contentRef.current;
      if (!content) return;

      let startX = 0;
      let startY = 0;
      let lastY = 0;
      let lastTime = 0;
      let velocityY = 0;
      let dragY = 0;
      let mode: 'idle' | 'pending' | 'drag' | 'ignore' = 'idle';

      const onTouchStart = (event: TouchEvent) => {
        if (event.touches.length !== 1) return;
        const target = event.target as HTMLElement | null;
        if (target?.closest('[data-no-sheet-drag]')) {
          mode = 'ignore';
          return;
        }
        const scrollEl = target?.closest<HTMLElement>('[data-sheet-scroll]');
        if (scrollEl && scrollEl.scrollTop > 0) {
          mode = 'ignore';
          return;
        }

        const touch = event.touches[0];
        startX = touch.clientX;
        startY = touch.clientY;
        lastY = touch.clientY;
        lastTime = performance.now();
        velocityY = 0;
        dragY = 0;
        mode = 'pending';
      };

      const onTouchMove = (event: TouchEvent) => {
        if (mode === 'ignore' || mode === 'idle' || event.touches.length !== 1) return;

        const touch = event.touches[0];
        const dx = touch.clientX - startX;
        const dy = touch.clientY - startY;

        if (mode === 'pending') {
          if (Math.abs(dx) > 6 && Math.abs(dx) >= Math.abs(dy)) {
            mode = 'ignore';
            return;
          }
          if (dy < -4) {
            mode = 'ignore';
            return;
          }
          if (dy <= 6) return;

          const target = event.target as HTMLElement | null;
          const scrollEl = target?.closest<HTMLElement>('[data-sheet-scroll]');
          if (scrollEl && scrollEl.scrollTop > 0) {
            mode = 'ignore';
            return;
          }

          mode = 'drag';
          content.style.animation = 'none';
          content.style.transition = 'none';
          if (overlayRef.current) {
            overlayRef.current.style.animation = 'none';
            overlayRef.current.style.transition = 'none';
          }
        }

        if (mode === 'drag') {
          if (event.cancelable) event.preventDefault();
          const now = performance.now();
          const dt = now - lastTime;
          if (dt > 0) {
            velocityY = (touch.clientY - lastY) / dt;
          }
          lastY = touch.clientY;
          lastTime = now;

          dragY = Math.max(0, dy);
          content.style.transform = `translate3d(0, ${dragY}px, 0)`;

          if (overlayRef.current) {
            const height = content.offsetHeight || 420;
            const alpha = Math.max(0, 1 - (dragY / height) * 0.85);
            overlayRef.current.style.opacity = String(alpha);
          }
        }
      };

      const finishGesture = () => {
        if (mode !== 'drag') {
          mode = 'idle';
          return;
        }
        mode = 'idle';

        const height = content.offsetHeight || 420;
        const shouldDismiss = dragY > Math.min(110, height * 0.24) || (dragY > 24 && velocityY > 0.55);

        if (shouldDismiss) {
          content.style.setProperty('--sheet-drag-y', `${dragY}px`);
          content.style.animation = '';
          content.style.transition = '';
          content.style.transform = '';
          if (overlayRef.current) {
            overlayRef.current.style.setProperty(
              '--sheet-overlay-alpha',
              overlayRef.current.style.opacity || '1',
            );
            overlayRef.current.style.animation = '';
            overlayRef.current.style.transition = '';
            overlayRef.current.style.opacity = '';
          }
          onCloseRef.current();
          return;
        }

        content.style.transition = 'transform 180ms cubic-bezier(0.32, 0.72, 0, 1)';
        content.style.transform = 'translate3d(0, 0, 0)';
        if (overlayRef.current) {
          overlayRef.current.style.transition = 'opacity 180ms ease-out';
          overlayRef.current.style.opacity = '1';
        }
        window.setTimeout(() => {
          if (contentRef.current) {
            contentRef.current.style.transition = '';
          }
          if (overlayRef.current) {
            overlayRef.current.style.transition = '';
          }
        }, 190);
      };

      content.addEventListener('touchstart', onTouchStart, { passive: true });
      content.addEventListener('touchmove', onTouchMove, { passive: false });
      content.addEventListener('touchend', finishGesture, { passive: true });
      content.addEventListener('touchcancel', finishGesture, { passive: true });

      cleanup = () => {
        content.removeEventListener('touchstart', onTouchStart);
        content.removeEventListener('touchmove', onTouchMove);
        content.removeEventListener('touchend', finishGesture);
        content.removeEventListener('touchcancel', finishGesture);
      };
    });

    return () => {
      window.cancelAnimationFrame(raf);
      cleanup?.();
    };
  }, [open, isDesktop]);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay ref={overlayRef} className="sheet-overlay fixed inset-0 z-50 bg-scrim" />

        {isDesktop ? (
          <Dialog.Content
            ref={contentRef}
            onOpenAutoFocus={(event) => event.preventDefault()}
            className={`sheet-dialog liquid-sheet fixed z-50 flex ${desktopMaxHeightClass} w-[calc(100%-32px)] max-w-[460px] flex-col overflow-hidden rounded-[28px] text-ink outline-none`}
          >
            {children({ Title: Dialog.Title, Description: Dialog.Description })}
          </Dialog.Content>
        ) : (
          <Dialog.Content
            ref={contentRef}
            onOpenAutoFocus={(event) => event.preventDefault()}
            className={`sheet-drawer liquid-sheet fixed inset-x-0 bottom-0 z-50 flex ${mobileMaxHeightClass} flex-col overflow-hidden rounded-t-[28px] text-ink outline-none`}
          >
            <div className="flex shrink-0 items-center justify-center pt-2.5 pb-1.5">
              <span aria-hidden className="sheet-grabber" />
            </div>
            {children({ Title: Dialog.Title, Description: Dialog.Description })}
          </Dialog.Content>
        )}
      </Dialog.Portal>
    </Dialog.Root>
  );
}
