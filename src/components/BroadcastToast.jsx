import React, { useState, useEffect } from 'react';
import { X, ExternalLink, Bell } from 'lucide-react';

/**
 * Calm editorial broadcast notice without glowing colors or heavy drop shadows.
 */
export default function BroadcastToast() {
  const [activeToast, setActiveToast] = useState(null);

  useEffect(() => {
    const handleBroadcastEvent = (e) => {
      const ann = e.detail;
      if (!ann || !ann.title) return;
      setActiveToast(ann);
    };

    window.addEventListener('learnopia_broadcast_received', handleBroadcastEvent);
    return () => window.removeEventListener('learnopia_broadcast_received', handleBroadcastEvent);
  }, []);

  useEffect(() => {
    if (!activeToast) return undefined;
    const timer = setTimeout(() => {
      setActiveToast(null);
    }, 9000);
    return () => clearTimeout(timer);
  }, [activeToast]);

  if (!activeToast) return null;

  const linkUrl = activeToast.link || activeToast.resourceUrl;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 right-4 sm:right-6 z-[9999] max-w-sm w-[calc(100vw-2rem)] rounded-xl border border-border-strong bg-surface p-4 text-left animate-fade-in"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-text-secondary">
          <Bell size={14} aria-hidden="true" />
          <span>{activeToast.category || 'Campus Notice'}</span>
        </div>
        <button
          type="button"
          onClick={() => setActiveToast(null)}
          aria-label="Dismiss announcement"
          className="w-8 h-8 -mt-1 -mr-1 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>

      <div className="mt-2 space-y-1">
        <div className="text-sm font-semibold text-text-primary">{activeToast.title}</div>
        {activeToast.message && (
          <p className="text-xs text-text-secondary leading-relaxed">{activeToast.message}</p>
        )}
      </div>

      <div className="mt-3 pt-2.5 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={() => {
            setActiveToast(null);
            window.dispatchEvent(new CustomEvent('learnopia_open_announcements'));
          }}
          className="font-semibold text-text-primary underline underline-offset-4 cursor-pointer"
        >
          View notices
        </button>

        {linkUrl && (
          <a
            href={linkUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-text-primary underline underline-offset-4"
          >
            <span>{activeToast.resourceTitle || 'Open attachment'}</span>
            <ExternalLink size={12} />
          </a>
        )}
      </div>
    </div>
  );
}
