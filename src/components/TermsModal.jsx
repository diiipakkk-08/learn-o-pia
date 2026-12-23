import React, { useState, useEffect, useRef } from 'react';
import { X, ArrowLeft } from 'lucide-react';
import { PageFrame, PrimaryButton, SecondaryButton } from './ui/EditorialPrimitives';

/**
 * Terms & Conditions document and acceptance flow.
 * Supports both standalone route display and explicit modal acceptance.
 * Note: Legal owner/operator approval for final clauses, privacy specifics, and
 * contact channels is tracked as a handoff item in DESIGN_REDESIGN_HANDOFF.md;
 * no unverified legal promises or contact details are fabricated here.
 */
export default function TermsModal({
  isOpen,
  onClose,
  onAccept,
  requireAcceptance = false,
  standalone = false,
  setCurrentView
}) {
  const [hasAgreed, setHasAgreed] = useState(false);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen && !standalone) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !requireAcceptance && !standalone) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, requireAcceptance, standalone, onClose]);

  const sections = [
    {
      id: 'usage',
      title: '1. Intended study use',
      body: 'Learnopia provides tools to organize course playlists, semester folders, and class attendance calculations. Course videos embedded from third-party hosts remain subject to those hosts’ terms and playback controls.'
    },
    {
      id: 'records',
      title: '2. Academic records and exports',
      body: 'Timetable schedules, attendance logs, and study folder entries depend on the accuracy of entries saved in your account or browser storage. Export backups periodically via Attendance settings before clearing browser storage or closing a semester.'
    },
    {
      id: 'submissions',
      title: '3. Community-contributed playlists and documents',
      body: 'Users publishing public playlists or study document links through Studio are responsible for sharing lawful educational material and respecting third-party copyright rules.'
    },
    {
      id: 'legal-status',
      title: '4. Legal review & contact notice',
      body: 'Final privacy disclosures, governing jurisdiction clauses, data-retention timelines, and official operator contact channels require sign-off from the platform owner prior to public launch.'
    }
  ];

  const DocumentBody = () => (
    <div className="space-y-8 text-left max-w-[60ch]">
      <div className="p-4 rounded-lg border border-border-subtle bg-canvas text-sm text-text-secondary leading-relaxed">
        <strong className="text-text-primary">Draft status:</strong> Legal wording and operator contact details await final review by the platform owner. Only verified product behaviors are described below.
      </div>

      <nav aria-label="Document sections" className="pb-4 border-b border-border-subtle space-y-2">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-text-secondary">Contents</p>
        <ul className="space-y-1.5 text-sm">
          {sections.map((sec) => (
            <li key={sec.id}>
              <a href={`#${sec.id}`} className="text-text-primary underline underline-offset-4 hover:text-text-secondary">
                {sec.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-6">
        {sections.map((sec) => (
          <section key={sec.id} id={sec.id} className="space-y-2 scroll-mt-20">
            <h2 className="text-lg font-semibold text-text-primary">{sec.title}</h2>
            <p className="text-[15px] text-text-secondary leading-[1.6]">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );

  if (standalone) {
    return (
      <PageFrame
        eyebrow="Legal documentation"
        title="Terms & Usage Notice"
        description="Effective status: Pre-launch owner draft."
        actions={
          setCurrentView && (
            <SecondaryButton onClick={() => setCurrentView('about')}>
              <ArrowLeft size={15} />
              <span>Back to About</span>
            </SecondaryButton>
          )
        }
      >
        <DocumentBody />
      </PageFrame>
    );
  }

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-modal-heading"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-ink/55 animate-fade-in"
      onClick={() => {
        if (!requireAcceptance) onClose?.();
      }}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl border border-border-subtle bg-surface text-left overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-border-subtle flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="terms-modal-heading" className="text-lg font-semibold text-text-primary">
              Terms & Usage Notice
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Review workspace expectations before continuing.
            </p>
          </div>
          {!requireAcceptance && (
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close terms"
              className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <DocumentBody />
        </div>

        <div className="px-6 py-4 border-t border-border-subtle bg-canvas shrink-0 space-y-3">
          {requireAcceptance && (
            <label className="flex items-start gap-3 text-sm text-text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={hasAgreed}
                onChange={(e) => setHasAgreed(e.target.checked)}
                className="mt-1 w-4 h-4 accent-brand cursor-pointer shrink-0"
              />
              <span className="leading-snug">
                I have read the study workspace terms and understand that attendance logs and external course links depend on user and host behavior.
              </span>
            </label>
          )}

          <div className="flex items-center justify-end gap-2.5">
            {!requireAcceptance && (
              <SecondaryButton onClick={onClose}>Close</SecondaryButton>
            )}
            {requireAcceptance && (
              <PrimaryButton
                disabled={!hasAgreed}
                onClick={() => {
                  onAccept?.();
                  onClose?.();
                }}
              >
                Continue to workspace
              </PrimaryButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
