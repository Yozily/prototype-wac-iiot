import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from '../primitives/Icons';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import { cn } from '../../lib/utils';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Floating right-side shadcn-style Sheet drawer powered by motion/react.
 * Animates both mount and unmount smoothly without shifting main canvas layout.
 */
export function Sheet({
  open,
  onClose,
  ariaLabel,
  className,
  children,
}: SheetProps) {
  const { t } = useAppPreferences();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          key="floating-sheet-layer"
          className="fixed inset-0 z-40 pointer-events-none"
          role="presentation"
        >
          {/* Subtle scrim overlay — click anywhere outside to dismiss */}
          <motion.div
            aria-hidden="true"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-0 bg-black/15 dark:bg-black/40 backdrop-blur-[1px] pointer-events-auto"
          />

          {/* Floating Sheet panel */}
          <motion.aside
            role="dialog"
            aria-modal="false"
            aria-label={ariaLabel ?? t('实体详情抽屉', 'Entity Detail Sheet')}
            initial={{ opacity: 0, x: 36, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 28, scale: 0.99 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.85 }}
            className={cn(
              'fixed top-2.5 right-2.5 bottom-2.5 w-[372px] max-w-[calc(100vw-20px)] rounded-[14px] border border-border bg-card shadow-lg flex flex-col overflow-hidden pointer-events-auto',
              className
            )}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={t('关闭详情抽屉', 'Close detail sheet')}
              title={t('关闭 (Esc)', 'Close (Esc)')}
              className="absolute top-3.5 right-3.5 z-10 w-7 h-7 rounded-[7px] inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-6">
              {children}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
