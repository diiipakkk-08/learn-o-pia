import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';

/**
 * Shared editorial layout container (max 1200px, responsive gutters:
 * 24px desktop, 20px tablet, 16px phone) with single H1 hierarchy.
 */
export function PageFrame({
  eyebrow,
  title,
  description,
  actions,
  children,
  className = '',
  id,
}) {
  return (
    <div
      id={id}
      className={`w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 pt-6 pb-16 text-left overflow-x-hidden ${className}`}
    >
      {(eyebrow || title || description || actions) && (
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2">
          <div className="min-w-0 max-w-[60ch]">
            {eyebrow && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-secondary mb-1.5">
                {eyebrow}
              </p>
            )}
            {title && (
              <h1 className="text-[30px] sm:text-[36px] lg:text-[42px] font-semibold tracking-[-0.03em] leading-[1.12] text-text-primary">
                {title}
              </h1>
            )}
            {description && (
              <p className="text-[15px] sm:text-base text-text-secondary leading-[1.5] mt-2">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
        </header>
      )}
      <div className="mt-8 sm:mt-10 lg:mt-12 space-y-10 sm:space-y-14">{children}</div>
    </div>
  );
}

/**
 * Section heading with optional one-sentence description and right action.
 */
export function SectionHeading({ title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-1 ${className}`}>
      <div className="min-w-0 max-w-[60ch]">
        <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.02em] leading-[1.2] text-text-primary">
          {title}
        </h2>
        {description && (
          <p className="text-[14px] sm:text-[15px] text-text-secondary leading-[1.5] mt-1">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * Pill primary CTA (>= 44px touch target, clear focus outline, no shadows).
 */
export function PrimaryButton({ children, className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`min-h-[44px] px-5 rounded-full inline-flex items-center justify-center gap-2 text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Secondary bounded button (>= 44px target, 1px hairline border, no shadows).
 */
export function SecondaryButton({ children, className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`min-h-[44px] px-4 rounded-lg inline-flex items-center justify-center gap-2 text-sm font-medium border border-border-subtle bg-surface text-text-primary hover:bg-surface-hover disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Minimal hairline text-action link button with 44px touch hit target.
 */
export function TextLinkButton({ children, className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`min-h-[44px] px-2 inline-flex items-center gap-1.5 text-sm font-medium text-text-primary underline underline-offset-4 hover:text-text-secondary disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Open hairline-divided row for schedules, subjects, resources, and lists.
 */
export function DataRow({ title, metadata, status, action, className = '' }) {
  return (
    <div className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}>
      <div className="min-w-0 space-y-1">
        <div className="text-[15px] font-medium text-text-primary leading-snug">{title}</div>
        {metadata && <div className="text-[13px] text-text-secondary leading-relaxed">{metadata}</div>}
      </div>
      {(status || action) && (
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {status}
          {action}
        </div>
      )}
    </div>
  );
}

/**
 * Metric presentation pairing tabular numerals with plain interpretation.
 */
export function MetricValue({ label, value, unit, interpretation, caution = false, disclosure, className = '' }) {
  return (
    <div className={`space-y-1 ${className}`}>
      <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
        {label}
      </div>
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className="text-[32px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-none text-text-primary font-mono-tabular">
          {value}
        </span>
        {unit && <span className="text-sm text-text-secondary">{unit}</span>}
        {caution && (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-caution text-ink">
            Attention
          </span>
        )}
      </div>
      {interpretation && (
        <p className="text-sm text-text-secondary leading-relaxed">{interpretation}</p>
      )}
      {disclosure && <div className="pt-1">{disclosure}</div>}
    </div>
  );
}

/**
 * Accessible disclosure control for progressive detail.
 */
export function Disclosure({ label, expanded: controlledExpanded, onToggle, defaultExpanded = false, children, className = '' }) {
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const isControlled = controlledExpanded !== undefined;
  const isExpanded = isControlled ? controlledExpanded : internalExpanded;

  const handleToggle = () => {
    if (onToggle) onToggle(!isExpanded);
    if (!isControlled) setInternalExpanded(!isExpanded);
  };

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={handleToggle}
        className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-text-primary hover:text-text-secondary cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary"
      >
        {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        <span>{label}</span>
      </button>
      {isExpanded && <div className="pt-3">{children}</div>}
    </div>
  );
}

/**
 * Written status label paired with optional icon; yellow caution always uses #0A0D0C ink.
 */
export function StatusLabel({ tone = 'neutral', icon: Icon, children, className = '' }) {
  const toneClasses = {
    safe: 'bg-accent-forest-bg text-accent-forest border-border-strong',
    caution: 'bg-caution text-ink border-ink',
    neutral: 'bg-surface text-text-secondary border-border-subtle',
    solid: 'bg-accent-ink text-text-on-dark border-accent-ink',
  }[tone] || 'bg-surface text-text-secondary border-border-subtle';

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${toneClasses} ${className}`}>
      {Icon && <Icon size={13} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}

/**
 * Calm editorial empty state with honest guidance and one primary action.
 */
export function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div className={`py-10 px-6 rounded-xl border border-border-subtle bg-surface text-left sm:text-center space-y-3 ${className}`}>
      {Icon && (
        <div className="w-10 h-10 rounded-lg border border-border-subtle bg-canvas text-text-primary inline-flex items-center justify-center sm:mx-auto">
          <Icon size={18} aria-hidden="true" />
        </div>
      )}
      <div className="space-y-1 max-w-[46ch] sm:mx-auto">
        <h3 className="text-base font-semibold text-text-primary">{title}</h3>
        {description && <p className="text-sm text-text-secondary leading-relaxed">{description}</p>}
      </div>
      {action && <div className="pt-2 flex sm:justify-center">{action}</div>}
    </div>
  );
}

/**
 * Accessible dialog with Escape dismissal, backdrop click dismissal, focus return, and zero shadows.
 */
export function Dialog({ open, onClose, title, description, children, footer, maxWidth = 'max-w-lg', titleId = 'editorial-dialog-title' }) {
  const previousFocusRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const frame = requestAnimationFrame(() => {
      const firstFocusable = dialogRef.current?.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (firstFocusable instanceof HTMLElement) {
        firstFocusable.focus();
      }
    });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      cancelAnimationFrame(frame);
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-ink/55 animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={dialogRef}
        className={`w-full ${maxWidth} rounded-xl border border-border-subtle bg-surface p-5 sm:p-6 text-left space-y-5`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-border-subtle">
          <div className="space-y-1 min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-text-primary leading-snug">
              {title}
            </h2>
            {description && <p className="text-sm text-text-secondary leading-relaxed">{description}</p>}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="w-11 h-11 -mt-1.5 -mr-1.5 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="space-y-4">{children}</div>

        {footer && (
          <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
