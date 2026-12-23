import React from 'react';
import { ArrowRight, Activity, CalendarCheck, BookOpen, FolderOpen, Sun, Moon } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { PrimaryButton, SecondaryButton } from './ui/EditorialPrimitives';

export default function LandingPage({
  setCurrentView,
  onEnterApp,
  onOpenAuth,
  onBrowseCourses,
  cinemaMode,
  onToggleTheme
}) {
  const { currentUser } = useDatabase();
  const openDashboard = () => currentUser ? onEnterApp?.() : onOpenAuth?.();
  const browseCourses = () => onBrowseCourses?.() || setCurrentView?.('learning');

  return (
    <div className="min-h-screen bg-canvas text-text-primary">
      <header className="sticky top-0 z-30 bg-surface shadow-xs">
        <div className="h-16 px-4 sm:px-8 lg:px-14 2xl:px-20 flex items-center justify-between gap-4">
          <button type="button" onClick={() => setCurrentView?.('landing')} aria-label="Learnopia home" className="flex items-center gap-2.5 text-text-primary">
            <img src={cinemaMode ? '/learnopia-logo-dark-on.svg' : '/learnopia-logo-light-off.svg'} alt="" className="size-7" />
            <span className="hidden sm:inline text-lg font-bold tracking-[-0.035em]">Learnopia</span>
          </button>
          <nav aria-label="Landing page navigation" className="flex items-center gap-1 sm:gap-3">
            <button type="button" onClick={browseCourses} className="min-h-10 px-2 sm:px-3 text-sm font-semibold text-text-secondary hover:text-text-primary">Courses</button>
            <button type="button" onClick={() => setCurrentView?.('terms')} className="min-h-10 px-2 sm:px-3 text-sm font-semibold text-text-secondary hover:text-text-primary">Terms</button>
            {onToggleTheme && <button type="button" onClick={onToggleTheme} aria-label={cinemaMode ? 'Switch to light theme' : 'Switch to dark theme'} className="grid size-10 place-items-center rounded-full bg-caution text-ink hover:brightness-95">{cinemaMode ? <Sun size={17} /> : <Moon size={17} />}</button>}
            <button type="button" onClick={openDashboard} className="min-h-10 px-4 rounded-full bg-accent-ink text-text-on-dark text-sm font-semibold hover:opacity-90">{currentUser ? 'Dashboard' : 'Sign in'}</button>
          </nav>
        </div>
      </header>

      <main>
        <section className="landing-home-hero relative isolate overflow-hidden min-h-[calc(100svh-64px)] px-5 sm:px-8 lg:px-14 2xl:px-20 flex flex-col items-center justify-center text-center">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <span className="landing-glow landing-glow--violet" />
            <span className="landing-glow landing-glow--gold" />
          </div>
          <p className="mb-5 text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-text-muted">A calmer way to learn</p>
          <div className="flex flex-col items-center justify-center gap-2">
            <img src={cinemaMode ? '/learnopia-logo-dark-on.svg' : '/learnopia-logo-light-off.svg'} alt="Learnopia lamp" className="size-20 sm:size-24" />
            <span className="text-[38px] sm:text-[54px] lg:text-[66px] font-bold leading-none tracking-[-0.065em]">Learnopia</span>
          </div>
          <h1 className="mt-7 max-w-[17ch] text-[34px] sm:text-[48px] lg:text-[64px] font-bold leading-[1.02] tracking-[-0.055em]">
            Your progress starts here.
          </h1>
          <p className="mt-5 max-w-[54ch] text-base sm:text-lg leading-relaxed text-text-secondary">
            Build steady study habits, track attendance, and keep your courses and resources close.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <PrimaryButton onClick={browseCourses}>Explore courses <ArrowRight size={16} /></PrimaryButton>
            <SecondaryButton onClick={openDashboard}>{currentUser ? 'Open dashboard' : 'Get started'}</SecondaryButton>
          </div>
          <p className="mt-12 max-w-[42ch] text-sm sm:text-base font-medium leading-relaxed text-text-secondary">
            Plan your week, record what you did, and pick up where you left off.
          </p>
        </section>

        <section className="landing-home-band bg-caution text-ink px-5 sm:px-8 lg:px-14 2xl:px-20">
          <div className="mx-auto max-w-[1440px] min-h-[78svh] py-24 sm:py-32 lg:py-36 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] opacity-70">Make it a habit</p>
              <h2 className="mt-4 text-[38px] sm:text-[52px] lg:text-[62px] font-bold leading-[1.02] tracking-[-0.055em]">Small steps add up.</h2>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <article className="rounded-2xl bg-white/60 p-6 sm:p-7">
                <Activity size={23} className="text-accent-plum" aria-hidden="true" />
                <h3 className="mt-5 text-xl font-bold">Track your routines</h3>
                <p className="mt-2 text-sm sm:text-base leading-relaxed text-ink/75">Set a rhythm for study and personal habits, then mark each session as it happens.</p>
              </article>
              <article className="rounded-2xl bg-white/60 p-6 sm:p-7">
                <CalendarCheck size={23} className="text-accent-forest" aria-hidden="true" />
                <h3 className="mt-5 text-xl font-bold">Know your attendance</h3>
                <p className="mt-2 text-sm sm:text-base leading-relaxed text-ink/75">See attended, missed, and upcoming classes together with clear subject-level totals.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="landing-home-band bg-ink text-white px-5 sm:px-8 lg:px-14 2xl:px-20">
          <div className="mx-auto max-w-[1440px] min-h-[78svh] py-24 sm:py-32 lg:py-36 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/60">Learn with focus</p>
              <h2 className="mt-4 text-[38px] sm:text-[52px] lg:text-[62px] font-bold leading-[1.02] tracking-[-0.055em]">Everything for the next class.</h2>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <article className="rounded-2xl bg-[#222222] p-6 sm:p-7">
                <BookOpen size={23} className="text-accent-plum" aria-hidden="true" />
                <h3 className="mt-5 text-xl font-bold">Courses in sequence</h3>
                <p className="mt-2 text-sm sm:text-base leading-relaxed text-white/70">Open playlists, pick up a lecture, and keep your study material nearby.</p>
              </article>
              <article className="rounded-2xl bg-[#222222] p-6 sm:p-7">
                <FolderOpen size={23} className="text-accent-forest" aria-hidden="true" />
                <h3 className="mt-5 text-xl font-bold">Resources within reach</h3>
                <p className="mt-2 text-sm sm:text-base leading-relaxed text-white/70">Keep course files, reference links, and playlists together by semester.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="px-5 sm:px-8 lg:px-14 2xl:px-20">
          <div className="mx-auto max-w-[1440px] py-16 sm:py-20 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-text-muted">Start where you are</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.04em]">Make your next week count.</h2>
            </div>
            <PrimaryButton onClick={openDashboard}>{currentUser ? 'Open dashboard' : 'Get started'} <ArrowRight size={16} /></PrimaryButton>
          </div>
        </section>
      </main>

      <footer className="bg-surface-sunken px-5 sm:px-8 lg:px-14 2xl:px-20">
        <div className="mx-auto max-w-[1440px] min-h-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-5 text-sm text-text-secondary">
          <span className="font-semibold text-text-primary">Learnopia · Study workspace</span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setCurrentView?.('about')} className="hover:text-text-primary">About</button>
            <button type="button" onClick={() => setCurrentView?.('terms')} className="hover:text-text-primary">Terms</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
