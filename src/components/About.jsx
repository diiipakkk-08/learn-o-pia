import React from 'react';
import { CalendarCheck, FolderOpen, PlaySquare } from 'lucide-react';
import { PageFrame, PrimaryButton, SecondaryButton } from './ui/EditorialPrimitives';

const FEATURES = [
  {
    icon: PlaySquare,
    label: 'Study',
    title: 'Courses in one place',
    copy: 'Open lecture playlists and continue where you left off.'
  },
  {
    icon: FolderOpen,
    label: 'Organize',
    title: 'Keep your resources close',
    copy: 'Save notes, links, and course material in semester folders.'
  },
  {
    icon: CalendarCheck,
    label: 'Plan',
    title: 'Track classes and habits',
    copy: 'Build a weekly schedule and review attendance over time.'
  }
];

export default function About({ setCurrentView }) {
  return (
    <PageFrame
      eyebrow="About Learnopia"
      title="A workspace for learning, planning, and keeping your materials together."
      description="Learnopia brings course playlists, study resources, and personal schedules into one place."
      actions={(
        <>
          <PrimaryButton onClick={() => setCurrentView?.('learning')}>Explore courses</PrimaryButton>
          <SecondaryButton onClick={() => setCurrentView?.('landing')}>Landing page</SecondaryButton>
        </>
      )}
    >
      <section aria-label="Learnopia features" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, label, title, copy }) => (
          <article key={label} className="rounded-2xl bg-surface-sunken p-5 sm:p-6">
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-white text-accent-ink shadow-xs">
              <Icon size={20} aria-hidden="true" />
            </span>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.1em] text-text-muted">{label}</p>
            <h2 className="mt-1 text-lg font-semibold text-text-primary">{title}</h2>
            <p className="mt-2 max-w-[32ch] text-sm leading-relaxed text-text-secondary">{copy}</p>
          </article>
        ))}
      </section>
    </PageFrame>
  );
}
