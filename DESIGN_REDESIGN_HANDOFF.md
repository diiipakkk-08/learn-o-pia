# Learnopia editorial redesign handoff

## Design direction and token contract

Redesigned Learnopia as a calm editorial workspace built strictly on the specification in `LEARNOPIA_EDITORIAL_DESIGN_BRIEF.md`:

- **Base palette (7 approved tokens only):**
  - `--color-page: #F5F5F5` (Light page background)
  - `--color-surface: #FFFFFF` (Bounded surface / dialog background)
  - `--color-ink: #0A0D0C` (Primary text and high-contrast ink)
  - `--color-brand: #39413D` (Primary interactive CTA, active navigation indicator, editorial emphasis band)
  - `--color-muted: #7B8481` (Non-essential metadata only)
  - `--color-line: #BCC2BF` (Structural hairline dividers and 1px borders)
  - `--color-caution: #F2C94C` (Caution, Absent, and below-target attendance indicator paired exclusively with `#0A0D0C` ink text/icons)
- **Dark theme mapping:** Mapped `--bg-canvas`, `--bg-surface`, `--text-primary`, `--text-secondary`, `--text-muted`, `--border-subtle`, `--accent-ink`, `--accent-forest`, and `--caution` strictly from the approved token set (`#0A0D0C` canvas, `#39413D` surface, `#FFFFFF` / `#F5F5F5` text, `#BCC2BF` / `#7B8481` hairlines, `#F2C94C` caution with `#0A0D0C` ink).
- **Typography & geometry:** Loaded `Inter` (`400`, `500`, `600`, `700`) with `font-variant-numeric: tabular-nums` for dates, attendance counts, percentages, and time slots. Removed Instrument Serif and JetBrains Mono overrides across UI surfaces, eliminated all drop shadows (`box-shadow: none`), hover lift transforms, blue/purple/gold accents, and gradient utilities, standardized `8px–12px` radii (`9999px` reserved for primary pill CTAs and filter toggles), enforced `>= 44px` touch hit areas, added visible `:focus-visible` outlines, and respected `prefers-reduced-motion`.

## Implemented deliverables

1. **Token system & shared primitives (`index.html`, `tailwind.config.js`, `src/index.css`, `src/components/ui/EditorialPrimitives.jsx`):**
   - Built reusable editorial primitives: `PageFrame`, `SectionHeading`, `PrimaryButton`, `SecondaryButton`, `TextLinkButton`, `DataRow`, `MetricValue`, `Disclosure`, `StatusLabel`, `EmptyState`, and `Dialog` (supporting `Escape` dismissal, backdrop dismissal, and focus restoration).
2. **Gemini-style non-overlapping navigation & shell (`src/App.jsx`, `src/components/Sidebar.jsx`, `src/components/Header.jsx`, `src/components/MobileBottomNav.jsx`):**
   - Placed `Sidebar` in normal sticky flex flow on desktop (`>= 1024px`) adjacent to the right workspace column, removing overlapping `lg:pl-*` offsets and matching light/dark SVG brand assets (`/learnopia-logo-light-off.svg` on light, `/learnopia-logo-dark-on.svg` on dark).
   - Added a `createPortal`-backed white full-height left navigation drawer (`z-[99999]`) for `< 1024px`, predictable brand navigation to Study/Courses, calm top bar search/notices/account menu, and safe-area padded mobile bottom navigation showing `Studio` when signed in.
   - Cleaned `NotFound404.jsx`, `Maintenance404.jsx`, `AccessDenied`, `BroadcastToast.jsx`, `AdDonationModal.jsx`, and `AdProgressBar.jsx` (removed placeholder `$420/$500` server goal fallback unless real config exists). Added a readable standalone `terms` view in `TermsModal.jsx`.
3. **Priority 1 — Attendance Tracker (`src/components/AttendanceTracker.jsx`):**
   - Preserved full metric logic (attended, conducted, absent, mass-bunks, cancelled, percentage excluding mass bunks, theory %, lab %, class duration/time in class, point weight, lab toggle, archives, JSON backup export, share/import IDs).
   - Converted Absent buttons and Below-target indicators to `#F2C94C` caution + `#0A0D0C` ink text paired with written labels and explicit `Target: 75%`.
   - Replaced raw browser/inline-styled dialogs and instant delete buttons with accessible confirmation `Dialog` prompts supporting `Escape`, updated Share/Import copy to explain schedule-only sharing, and fixed mobile `[role="tablist"]` clipping without horizontal page overflow.
4. **Priority 2 — Study & Course Covers (`src/components/learning/MyLearningView.jsx`, `src/components/learning/CourseCover.jsx`):**
   - Reordered Study to Date + `Study` H1 -> Attendance at a glance (`Not started` + `Set up timetable` when empty) -> Today's classes -> Continue course (only when real `lastPlayed` history exists, zero fake % progress) or quiet Browse courses -> Academics, Docs, Links, Personal workspace folders.
   - Updated `CourseCover.jsx` SVG diagrams and fills cleanly onto the approved token palette.
5. **Public Landing & About (`src/components/LandingPage.jsx`, `src/components/About.jsx`):**
   - Replaced the fictional AVL dashboard illustration, invented `CS-301` player progress (`65% completed`), fake Vault file cards, and purple/gold accents with a factual two-column workflow hero, explicit `Threshold math` formula block on `#39413D` brand surface, honest third-party YouTube embed notice, live `About` sample attendance margin calculator, FAQ, and `Terms` route.
6. **Workspace Modules & Account Safety (`CoursesDashboard.jsx`, `LearningPlayer.jsx`, `ResourcesView.jsx`, `CreatorStudio.jsx`, `Auth.jsx`, `OnboardingModal.jsx`, `Profile.jsx`, `UserProfileModal.jsx`, `AdminDashboard.jsx`, `DatabaseContext.jsx`):**
   - Aligned max-width (`1200px`), `44px` hit areas, clean monochrome/caution styling, `Escape` dialog handling, optional field markers in Onboarding, clean `"More options"` popover menu in Profile, and mobile tab `select` in Admin.
   - Fixed `Profile` delete-account redirect target (`landing` instead of undefined `dashboard`) and guarded `deleteUserAccount` in `DatabaseContext.jsx` so Guest deletion clears local browser keys cleanly without firing an invalid `eq.guest` Supabase `DELETE` request.

## Verification & current status

- **Automated checks run after final edits:** `npm run design:check`, `npx oxlint --quiet src` (`0` errors), and `npm run build` (`vite build` succeeded cleanly).
- **Live browser verification (`http://localhost:5175/`):**
  - Inspected `1440x900` (desktop), `1024x768` (small desktop), `768x1024` (tablet), `390x844` (phone), and `360x780` (small phone) in both **Light** and **Dark** themes with zero page-level horizontal overflow (`scrollWidth <= innerWidth`), `0` JS console errors, and `0` failed network requests during interactive checks (Landing -> About calculator -> Terms -> Courses -> Learning Player -> Guest Study -> Attendance create/log/analytics/delete -> Resources -> Profile -> Guest account delete).
- **Observed visual caveat & handoff dependencies:**
  1. **Cross-origin iframe compositing screenshot caveat (`768x1024` Learning Player):** While the open tablet navigation drawer sits above the main column in the DOM accessibility tree (`main` and `header` marked `[occluded]`), Chromium webview frame redaction in the `768x1024` screenshot (`youtube-nocookie.com`) rendered a redacted rectangle over the video band; standard `isolate z-0` stacking is applied to the video container in `LearningPlayer.jsx`.
  2. **Owner Legal & Brand Assets Pending Sign-Off:** `TermsModal.jsx` intentionally marks operator privacy specifics, data-retention terms, and official contact channels as pending owner approval rather than inventing unverified legal text. Landing uses an honest workflow structure and formula block rather than fabricated previews until owner-approved workspace photography/copy is supplied.
  3. **Bundle Size Warning:** Vite reports the shared entry chunk above `500 kB` (`dist/assets/index-*.js` ~`552 kB` minified) alongside split route chunks. Workspace functionality builds and loads cleanly.
  4. **Role-Authenticated Live Coverage:** Live testing used public views and Guest preview; live authenticated Student, Verified Creator, and Owner/Admin Supabase sessions (including real creator approval and push broadcasts) should be exercised with staging credentials before public release.
