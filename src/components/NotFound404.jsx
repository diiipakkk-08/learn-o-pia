import React from 'react';
import { PrimaryButton, SecondaryButton } from './ui/EditorialPrimitives';

/**
 * Editorial 404 recovery page — zero card grids or decorative vector art.
 * Supports both setCurrentView and onNavigate props.
 */
export default function NotFound404({ setCurrentView, onNavigate }) {
  const go = (view) => {
    if (typeof setCurrentView === 'function') {
      setCurrentView(view);
      return;
    }
    if (typeof onNavigate === 'function') {
      onNavigate(view);
    }
  };

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 py-16 sm:py-24 text-left">
      <div className="max-w-[52ch] space-y-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-text-secondary font-mono-tabular">
          404
        </p>

        <div className="space-y-2.5">
          <h1 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12] text-text-primary">
            We couldn’t find that page.
          </h1>
          <p className="text-base text-text-secondary leading-[1.55]">
            The link may have moved or the address is incomplete. Return to your workspace or open one of the main study sections below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <PrimaryButton onClick={() => go('my-learning')}>
            Go to study home
          </PrimaryButton>
          <SecondaryButton onClick={() => go('learning')}>
            Browse courses
          </SecondaryButton>
          <SecondaryButton onClick={() => go('resources')}>
            Open resources
          </SecondaryButton>
        </div>
      </div>
    </div>
  );
}
