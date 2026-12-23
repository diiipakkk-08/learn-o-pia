import React, { useState, useEffect } from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { Dialog, PrimaryButton } from './ui/EditorialPrimitives';

function extractYoutubeVideoId(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
}

export default function AdDonationModal({ isOpen, onClose }) {
  const { adSettings } = useDatabase();
  const skipDelay = adSettings?.skipDelaySeconds || 10;
  const [secondsRemaining, setSecondsRemaining] = useState(skipDelay);
  const [canSkip, setCanSkip] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    setSecondsRemaining(skipDelay);
    setCanSkip(false);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('learnopia-pause-media'));
      const iframes = document.querySelectorAll('iframe:not(.ad-modal-iframe)');
      iframes.forEach((iframe) => {
        try {
          iframe.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo' }), '*');
        } catch {}
      });
    }

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setCanSkip(true);
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, skipDelay]);

  const ytVideoId = extractYoutubeVideoId(adSettings?.youtubeUrl);

  return (
    <Dialog
      open={Boolean(isOpen)}
      onClose={canSkip ? onClose : undefined}
      title="Community server support"
      description="Optional sponsorship supports hosting without student paywalls."
      titleId="support-modal-title"
      footer={(
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-mono-tabular text-text-secondary">
            {canSkip ? 'Ready to continue' : `Skip available in ${secondsRemaining}s`}
          </span>
          <PrimaryButton onClick={onClose} disabled={!canSkip}>
            {canSkip ? 'Continue to workspace' : `Skip in ${secondsRemaining}s`}
          </PrimaryButton>
        </div>
      )}
    >
      {ytVideoId ? (
        <div className="relative aspect-video rounded-lg overflow-hidden bg-ink border border-border-subtle">
          <iframe
            className="w-full h-full border-none ad-modal-iframe"
            src={`https://www.youtube-nocookie.com/embed/${ytVideoId}?autoplay=0&rel=0&controls=1&modestbranding=1`}
            title="Community Sponsor"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="p-5 rounded-lg border border-border-subtle bg-canvas space-y-2 text-left">
          <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            <ShieldCheck size={16} />
            <span>Community-funded infrastructure</span>
          </div>
          <p className="text-sm text-text-secondary leading-relaxed">
            Partner messages help cover hosting expenses while keeping core study tools open without paid tiers.
          </p>
        </div>
      )}

      {adSettings?.bannerLink && (
        <a
          href={adSettings.bannerLink}
          target="_blank"
          rel="noreferrer"
          className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-canvas flex items-center justify-between hover:bg-surface text-sm font-medium text-text-primary"
        >
          <span>Learn more about this sponsor</span>
          <ExternalLink size={14} className="text-text-secondary" />
        </a>
      )}
    </Dialog>
  );
}
