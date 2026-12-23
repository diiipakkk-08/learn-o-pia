import React from 'react';
import { RefreshCw } from 'lucide-react';
import { PrimaryButton, SecondaryButton } from './ui/EditorialPrimitives';

/**
 * Displayed when the platform is undergoing scheduled maintenance.
 * States only what is known without fabricating uptime ETAs or guarantees.
 */
export default function Maintenance404({ onRefresh, onAdminClick }) {
  return (
    <div className="min-h-screen bg-canvas text-text-primary flex items-center">
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 py-16 text-left">
        <div className="max-w-[52ch] space-y-6">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] px-2.5 py-1 rounded-full inline-block bg-caution text-ink">
            Scheduled maintenance
          </p>

          <div className="space-y-2.5">
            <h1 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12] text-text-primary">
              Learnopia is temporarily unavailable.
            </h1>
            <p className="text-base text-text-secondary leading-[1.55]">
              Service maintenance is currently underway. Refresh the page to check whether normal access has resumed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <PrimaryButton onClick={onRefresh || (() => window.location.reload())}>
              <RefreshCw size={15} />
              <span>Check status</span>
            </PrimaryButton>
            {onAdminClick && (
              <SecondaryButton onClick={onAdminClick}>
                Staff access
              </SecondaryButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
