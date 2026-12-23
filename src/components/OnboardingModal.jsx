import React, { useState } from 'react';
import { Moon, Sun, ArrowRight, LogOut, Sparkles } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';

export default function OnboardingModal({ user, onComplete, cinemaMode, onToggleTheme }) {
  const { updateUserProfile, logout, setPinnedSemester, setAcademicSemestersCount } = useDatabase();

  const [name, setName] = useState(user?.name || '');
  const [university, setUniversity] = useState(user?.university || '');
  const [degree, setDegree] = useState(user?.degree || '');
  const [currentSemester, setCurrentSemester] = useState(
    String(user?.semester || user?.pinned_semester || '1').replace(/[^0-9]/g, '') || '1'
  );
  const [totalSemesters, setTotalSemesters] = useState(String(user?.totalSemesters || 8));
  const [targetAttendance, setTargetAttendance] = useState(String(user?.targetAttendance || 75));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const semCount = Math.min(12, Math.max(2, Number(totalSemesters) || 8));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter your display name so we can personalize your desk.');
      return;
    }

    setSaving(true);
    try {
      const cleanSem = Math.min(semCount, Math.max(1, Number(currentSemester) || 1));
      const cleanTarget = Math.min(95, Math.max(50, Number(targetAttendance) || 75));

      if (setAcademicSemestersCount) setAcademicSemestersCount(semCount);
      if (setPinnedSemester) setPinnedSemester(`sem-${cleanSem}`);

      await updateUserProfile({
        name: trimmedName,
        university: university.trim() || undefined,
        degree: degree.trim() || undefined,
        semester: String(cleanSem),
        totalSemesters: semCount,
        targetAttendance: cleanTarget,
        onboardingCompleted: true,
      });
      onComplete?.();
    } catch (err) {
      setError(err?.message || 'Could not save preferences. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    setSaving(true);
    try {
      await updateUserProfile({
        name: name.trim() || user?.name || 'Student',
        onboardingCompleted: true,
      });
      onComplete?.();
    } catch {
      onComplete?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-canvas text-text-primary flex flex-col justify-between px-4 sm:px-8 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-heading"
    >
      {/* Minimal Top Bar */}
      <header className="max-w-xl w-full mx-auto flex items-center justify-between py-2">
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-accent-ink text-text-on-dark flex items-center justify-center text-base font-bold">
            L
          </span>
          <span className="text-sm font-semibold tracking-tight">Learnopia</span>
        </div>

        <div className="flex items-center gap-2">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-10 h-10 rounded-full flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors"
              aria-label={cinemaMode ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {cinemaMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {/* Main Open Setup Form (Single Column, Zero Nested Boxes) */}
      <main className="max-w-xl w-full mx-auto my-auto py-8">
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Quick Workspace Setup</span>
          </div>
          <h1
            id="onboarding-heading"
            className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-primary mb-2"
          >
            Set up your study desk
          </h1>
          <p className="text-[15px] text-text-secondary leading-relaxed">
            Tell us your semester and attendance goal to organize your desk. Everything else can be updated later in Profile.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 px-4 py-3 rounded-xl border border-border-strong bg-surface-sunken text-sm text-text-primary"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="onboard-name" className="block text-sm font-medium text-text-primary mb-2">
              Display name <span className="text-text-muted font-normal">(required)</span>
            </label>
            <input
              id="onboard-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              autoComplete="name"
              required
              className="w-full h-11 px-3.5 rounded-xl bg-surface border border-border-subtle text-[15px] text-text-primary placeholder:text-text-muted focus:border-border-strong outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border-subtle">
            <div>
              <label htmlFor="onboard-semester" className="block text-sm font-medium text-text-primary mb-2">
                Current semester
              </label>
              <select
                id="onboard-semester"
                value={currentSemester}
                onChange={(e) => setCurrentSemester(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-surface border border-border-subtle text-[15px] text-text-primary focus:border-border-strong outline-none transition-colors"
              >
                {Array.from({ length: semCount }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={String(n)}>
                    Semester {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="onboard-target" className="block text-sm font-medium text-text-primary mb-2">
                Attendance goal (%)
              </label>
              <input
                id="onboard-target"
                type="number"
                min={50}
                max={95}
                value={targetAttendance}
                onChange={(e) => setTargetAttendance(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-surface border border-border-subtle text-[15px] text-text-primary font-mono focus:border-border-strong outline-none transition-colors"
              />
              <p className="mt-1.5 text-xs text-text-muted">Used to flag safe miss margins per subject.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border-subtle">
            <div>
              <label htmlFor="onboard-university" className="block text-sm font-medium text-text-primary mb-2">
                University <span className="text-text-muted font-normal">(optional)</span>
              </label>
              <input
                id="onboard-university"
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="e.g. Delhi Technological University"
                className="w-full h-11 px-3.5 rounded-xl bg-surface border border-border-subtle text-[15px] text-text-primary placeholder:text-text-muted focus:border-border-strong outline-none transition-colors"
              />
            </div>

            <div>
              <label htmlFor="onboard-degree" className="block text-sm font-medium text-text-primary mb-2">
                Program / Degree <span className="text-text-muted font-normal">(optional)</span>
              </label>
              <input
                id="onboard-degree"
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                placeholder="e.g. B.Tech CSE"
                className="w-full h-11 px-3.5 rounded-lg bg-surface border border-border-subtle text-[15px] text-text-primary placeholder:text-text-muted focus:border-border-strong outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label htmlFor="onboard-total-sem" className="block text-sm font-medium text-text-primary mb-2">
              Total semesters in program <span className="text-text-secondary font-normal">(optional)</span>
            </label>
            <select
              id="onboard-total-sem"
              value={totalSemesters}
              onChange={(e) => setTotalSemesters(e.target.value)}
              className="w-full sm:w-56 h-11 px-3.5 rounded-lg bg-surface border border-border-subtle text-[15px] text-text-primary focus:border-border-strong outline-none transition-colors"
            >
              {[4, 6, 8, 10, 12].map((count) => (
                <option key={count} value={String(count)}>
                  {count} semesters
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleSkip}
              disabled={saving}
              className="min-h-[44px] px-4 rounded-lg border border-border-subtle bg-surface text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors disabled:opacity-50 cursor-pointer"
            >
              Skip for now
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-full bg-accent-ink text-text-on-dark text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
            >
              <span>{saving ? 'Saving...' : 'Continue to workspace'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </main>

      <footer className="max-w-xl w-full mx-auto py-2 text-xs text-text-secondary">
        Optional student or creator verification can be added later inside Profile settings. No ID upload is required to study.
      </footer>
    </div>
  );
}
