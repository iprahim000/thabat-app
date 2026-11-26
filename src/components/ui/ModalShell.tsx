import React, { useEffect, useRef, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

export interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  titleId?: string;
  variant?: 'sheet' | 'center';
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  headerContent?: React.ReactNode;
  headerActions?: React.ReactNode;
  hideHeader?: boolean;
  className?: string;
  bodyClassName?: string;
  dir?: 'rtl' | 'ltr';
}

// Global modal stack for hardware back button and Escape key coordination
const modalStack: (() => void)[] = [];

// Global scroll lock tracking to prevent layout shifts and preserve exact scroll position
let activeModalCount = 0;
let savedScrollTop = 0;
let originalHtmlOverflow = '';
let originalBodyOverflow = '';
let originalBodyPaddingRight = '';

function lockScroll() {
  if (typeof document === 'undefined') return;

  if (activeModalCount === 0) {
    savedScrollTop =
      document.scrollingElement?.scrollTop ||
      window.scrollY ||
      document.documentElement.scrollTop ||
      document.body.scrollTop ||
      0;

    originalHtmlOverflow = document.documentElement.style.overflow;
    originalBodyOverflow = document.body.style.overflow;
    originalBodyPaddingRight = document.body.style.paddingRight;

    // Compensate scrollbar width to prevent layout jump on desktop
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    if (document.scrollingElement) {
      document.scrollingElement.scrollTop = savedScrollTop;
    }
  }

  activeModalCount++;
}

function unlockScroll() {
  if (typeof document === 'undefined') return;

  activeModalCount = Math.max(0, activeModalCount - 1);

  if (activeModalCount === 0) {
    document.documentElement.style.overflow = originalHtmlOverflow;
    document.body.style.overflow = originalBodyOverflow;
    document.body.style.paddingRight = originalBodyPaddingRight;

    if (document.scrollingElement) {
      document.scrollingElement.scrollTop = savedScrollTop;
    } else if (typeof window !== 'undefined') {
      window.scrollTo(0, savedScrollTop);
    }
  }
}

/**
 * ModalShell
 * Unified Single Source of Truth for all Modals, Bottom Sheets, and Side Panels in Thabat.
 * - Always portaled into #modal-root or document.body so it NEVER sits relative to scrollable page wrappers.
 * - Sits strictly at --z-overlay (above top bar and bottom tab bar)
 * - Backdrop: bg-black/45 ONLY (no blur, page behind stays readable)
 * - Scroll inside modal (.themed-scroll) with zero native white scrollbars
 * - Accessible focus trap, keyboard Escape, and Android hardware Back button handling
 * - Locks page scroll without layout shift; restores exact scrollTop on close
 */
export const ModalShell: React.FC<ModalShellProps> = ({
  open,
  onClose,
  title,
  titleId: customTitleId,
  variant = 'sheet',
  children,
  footer,
  maxWidthClass,
  headerContent,
  headerActions,
  hideHeader = false,
  className = '',
  bodyClassName = '',
  dir,
}) => {
  const generatedId = useId();
  const titleId = customTitleId || `modal-title-${generatedId}`;
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Focus management, scroll lock, and hardware back button listener
  useEffect(() => {
    if (!open) return;

    // Save previous active element to restore on close
    if (typeof document !== 'undefined') {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
    }

    // Register to modal stack & lock background scroll
    modalStack.push(onClose);
    lockScroll();

    // Move focus inside dialog
    const focusTimeout = setTimeout(() => {
      if (dialogRef.current) {
        const focusable = dialogRef.current.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable) {
          focusable.focus();
        } else {
          dialogRef.current.focus();
        }
      }
    }, 50);

    // Keyboard Escape listener
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        // Close topmost modal
        if (modalStack.length > 0 && modalStack[modalStack.length - 1] === onClose) {
          onClose();
        }
      } else if (e.key === 'Tab' && dialogRef.current) {
        // Focus trap inside modal
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleKeyDown);
    }

    // Android hardware back button handler
    let removeCapListener: (() => void) | null = null;
    if (typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform()) {
      CapApp.addListener('backButton', () => {
        if (modalStack.length > 0 && modalStack[modalStack.length - 1] === onClose) {
          onClose();
        }
      }).then((handle) => {
        removeCapListener = () => handle.remove();
      }).catch(() => {});
    }

    return () => {
      clearTimeout(focusTimeout);
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', handleKeyDown);
      }
      if (removeCapListener) {
        removeCapListener();
      }

      // Pop from modal stack
      const idx = modalStack.indexOf(onClose);
      if (idx !== -1) {
        modalStack.splice(idx, 1);
      }

      // Unlock background scroll
      unlockScroll();

      // Restore previous focus
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        try {
          previousFocusRef.current.focus();
        } catch {}
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  const isSheet = variant === 'sheet';

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      className="fixed inset-0 z-[var(--z-overlay,100)] flex flex-col justify-end sm:justify-center p-0 transition-opacity duration-150 motion-reduce:transition-none pointer-events-auto"
      dir={dir}
    >
      {/* Backdrop: bg-black/45 ONLY. No blur. Tapping closes modal. Covers exactly viewport */}
      <div
        className="fixed inset-0 bg-black/45 transition-opacity duration-150 motion-reduce:transition-none"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet or Center Container */}
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 w-full flex flex-col bg-[var(--color-surface-card)] text-[var(--color-surface-text-primary)] border border-[var(--color-surface-border)] shadow-2xl overflow-hidden outline-hidden transition-all duration-150 motion-reduce:transition-none ${
          isSheet
            ? `mx-auto ${maxWidthClass || 'max-w-lg'} rounded-t-3xl sm:rounded-3xl max-h-[calc(100dvh-var(--app-header-h,4rem))] min-h-0 pb-[max(1rem,env(safe-area-inset-bottom))]`
            : `mx-auto ${maxWidthClass || 'max-w-md'} rounded-3xl max-h-[85dvh] my-auto m-3 sm:m-4`
        } ${className}`}
      >
        {/* Sticky Header Row */}
        {!hideHeader && (
          <div className="shrink-0 bg-[var(--color-surface-card)] border-b border-[var(--color-surface-border)] p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3 min-w-0">
              {title && (
                <div className="flex-1 min-w-0 flex items-center gap-2">
                  <h2
                    id={titleId}
                    className="text-base sm:text-lg font-bold leading-snug line-clamp-2 break-words text-[var(--color-surface-text-primary)]"
                  >
                    {title}
                  </h2>
                  {headerActions && <div className="shrink-0 flex items-center gap-1">{headerActions}</div>}
                </div>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-w-[44px] min-h-[44px] rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[var(--color-surface-text-muted)] hover:text-[var(--color-surface-text-primary)] transition-colors flex items-center justify-center cursor-pointer shrink-0 ms-auto"
                aria-label="إغلاق / Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {headerContent && <div className="w-full shrink-0">{headerContent}</div>}
          </div>
        )}

        {/* Scrollable Body: .themed-scroll, flex-1, overflow-x-hidden */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain themed-scroll overflow-x-hidden ${bodyClassName}`}
        >
          {children}
        </div>

        {/* Optional Sticky Footer */}
        {footer && (
          <div className="shrink-0 p-4 border-t border-[var(--color-surface-border)] bg-[var(--color-surface-card)]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  // In browser, portal into #modal-root or document.body
  if (typeof document !== 'undefined') {
    const portalTarget = document.getElementById('modal-root') || document.body;
    return createPortal(modalNode, portalTarget);
  }

  // Fallback for non-browser / SSR environments
  return modalNode;
};
