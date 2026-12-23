# Learnopia editorial redesign brief

**Audience:** product designer and implementation integrator  
**Goal:** redesign the existing Learnopia product as a precise, modern editorial workspace for university study. Keep the real product workflows and data. Replace generic marketing sections, placeholder dashboards, and repeated card layouts with a coherent, responsive interface.

## Product direction

Learnopia helps a student organize course playlists, semester materials, weekly classes, and attendance. The design should feel like a well-made academic publication translated into software: confident typography, measured grid lines, strong dark green actions, neutral pages, and charts that answer practical questions.

Use an editorial corporate visual language without pretending Learnopia is a large enterprise or an established institution. Do not add clients, offices, testimonials, case studies, student totals, or outcomes unless the product owner supplies verified material. The product’s real workflows are the proof.

The strongest product surface is **attendance**. Students should be able to log a class quickly, understand their current position against a target, see the classes or subjects that need attention, and inspect every underlying count when they want it. Show the necessary information across the page in a clear order; do not compress all metrics into the first viewport.

## Design principles

1. **Use the product, not a made-up product preview.** Remove fake course history, fabricated progress, invented course examples, placeholder metrics, and sample playlist or resource content from the public site. Use a real screenshot of the app with permission and anonymized account data. If no honest screenshot is available, use a typographic explanation and real workflow steps; do not draw a fake dashboard.
2. **Let the page grid create structure.** Use aligned columns, page numbers or labels where useful, whitespace, and hairline dividers. Most content sections should sit directly on the page. A bordered surface is for an actual object or task that needs separation, such as a form, video, dialog, or focused analytics summary.
3. **Give every page one clear job.** Use one H1, one short explanation, one primary action, and a visible next step. Put secondary information behind a named disclosure, local tab, or secondary route.
4. **Keep all real information available.** Simplify the first view without deleting data or controls. Attendance details, archives, settings, editing, and export remain available in deliberate secondary layers.
5. **Be factual.** Do not imply video-watch tracking, privacy guarantees, cloud sync, institutional acceptance, or attendance outcomes beyond what the app demonstrably supports. No fake counters, lorem ipsum, generated reviews, or “sample student” activity.
6. **Design phone layouts first.** At phone width, prioritize the active task and stack sections. No tiny side-by-side statistic grids, compressed tables, or controls that require precision taps.

## Token contract

Use these exact base colors across the app. Do not introduce blue or purple SaaS accents, gradients, mesh backgrounds, or arbitrary colors.

| Token | Value | Use |
|---|---|---|
| `--color-page` | `#F5F5F5` | Main warm off-white page background |
| `--color-surface` | `#FFFFFF` | Elevated white surface, sparingly, with a 1px border |
| `--color-ink` | `#0A0D0C` | Main text, high-contrast controls, dark sections |
| `--color-brand` | `#39413D` | Primary CTA, selected navigation, one feature emphasis |
| `--color-muted` | `#7B8481` | Supporting labels and non-essential metadata only |
| `--color-line` | `#BCC2BF` | Structural dividers and 1px borders |
| `--color-caution` | `#F2C94C` | The only added color: warning or attention states, always paired with ink text/icon |

The yellow token is a controlled exception to the six-color base palette because the product owner specifically asked for a clear green, yellow, and black hierarchy. Use it only for caution, below-target attendance, or a selected data point that needs attention. It is not a decorative accent or background for whole pages.

Use ink on the yellow surface. Pair every status color with a written label or icon. Do not rely on color alone. The supplied muted gray may not reach 4.5:1 contrast for small text on the page background. Before release, measure token combinations. Use ink for essential small text wherever the muted token fails; reserve muted for non-essential metadata or combinations that pass the contrast check. Do not alter the required base value silently.

### Theme behavior

Make the light palette the reference design. If the existing dark theme remains, map roles using only the approved tokens, preserve readable body copy, and review every chart, status, border, input, and focus state independently. Never simply invert a page and assume contrast is correct.

## Typography

- Use **Inter** as the primary interface typeface; provide a system sans-serif fallback. Avoid mixing a decorative serif and a coding typeface across ordinary product UI.
- H1: sentence case, 500–600 weight, tight `-0.03em` tracking, approximately 36–48px desktop and 30–36px phone.
- H2: sentence case, 500–600 weight, approximately 24–32px.
- Body: 15–16px with 1.5 line-height. Keep paragraphs at or below `60ch`.
- Secondary copy: 14px minimum when it contains useful instructions. Avoid tiny uppercase body copy.
- Micro-labels: 11–12px uppercase, `0.08em` tracking, only for short section markers or data labels. Do not turn every heading into a micro-label.
- Tabular numerals may be used for dates, percentages, counts, and times. Avoid monospace for normal navigation and prose.
- Long headings use sentence case. Short navigation labels may use title case if the whole system is consistent.

## Layout and interaction rules

- Desktop: 12-column grid, maximum content width about 1,200px, consistent 24px gutters.
- Tablet: 8-column grid with 20px gutters. Collapse dense multi-column sections before text becomes cramped.
- Phone: 4-column grid with 16px page gutters. Stack content in reading order and keep primary controls reachable without horizontal scrolling.
- Section spacing: approximately 80px desktop, 56px tablet, 40px phone. Use smaller spacing inside a single task.
- Use `#BCC2BF` 1px rules to divide editorial sections. Avoid enclosing each section in its own card.
- Set radius to 8–12px for actual surfaces and dialogs. Reserve full pills for the primary CTA and compact filter toggles. No rounded-xl-everywhere treatment.
- Remove all drop shadows. Use page/surface contrast and a 1px border for depth. Remove glow and hover lift effects.
- Buttons, date controls, filters, and icon actions need at least a 44px hit area on touch screens. Give icon-only controls an accessible name and visible focus.
- Use real headings, buttons, links, labels, tables, disclosures, and dialogs. A clickable `div` is not an acceptable control.
- Respect reduced-motion preferences. Avoid animation that delays a task or decorates an empty state.

## Global shell and navigation

### Desktop

- Keep a stable left navigation rail for **Study**, **Courses**, **Attendance**, **Resources**, and **Studio**. Use text labels with icons; keep the current destination obvious through label weight and a restrained brand marker, not color alone.
- Place search and account controls in a calm top bar. Do not put every secondary action in the header.
- Keep About and administrative controls in clearly separate secondary navigation. Admin appears only for authorized roles.

### Phone

- Keep the bottom bar to the frequent destinations: Study, Courses, Attendance, Resources, and Studio where the account role supports it. Add safe-area padding and enough bottom content clearance.
- If a menu drawer is needed, use a white, full-height, left-aligned navigation sheet with large stacked links and a clear close button. Do not invent office locations or contact details. Include support/contact only if a real route is configured.
- Keep a route’s selected state and destination consistent. The Learnopia mark must have a predictable destination; do not send users from the workspace to marketing unexpectedly.

## Page-by-page specification

### 1. Public landing page (`LandingPage.jsx`)

**Purpose:** explain Learnopia and get a visitor into real courses or account access.

**Remove:** the fictional dashboard illustration, interactive mock player, invented course progress, fake activity, repeated generic feature tiles, and any promise that the YouTube player has no suggestions or sidebars. Remove “case study,” “client,” logo-strip, and testimonial sections unless the owner supplies verifiable assets and approval. Do not replace these with another generic bento grid.

**Structure:**

1. Compact header: brand, Courses, About, and Sign in. On phone, use brand, one primary action, and a menu.
2. Hero: asymmetrical two-column grid on desktop, one column on phone. Left: short eyebrow, one direct sentence-case H1, a concise factual paragraph, primary **Explore courses** button, secondary **Sign in** text/button. Right: real product screenshot only, with a short caption naming what the screenshot shows. No device frame or fake dataset.
3. One open workflow section with three short steps: find a course, organize semester material, log attendance. Use hairline separators, not three cards.
4. Attendance feature: one strong deep-green panel or a real analytics screenshot showing how the tracker answers “How many classes can I miss?” or “How many must I attend?” Only use real or clearly described formula examples; no fabricated personal data.
5. Course/player feature: explain that Learnopia organizes playlists and syllabus material. State that the embedded YouTube player may show provider controls and end suggestions.
6. A concise “Who it is for / What it helps with” section using factual product behavior, not emotional filler.
7. Final CTA with Explore courses and Sign in. Do not ask the same question in three consecutive sections.
8. Footer: About, Terms, and a real Privacy/support destination if supplied. Do not make a non-existent link.

**Copy direction:** “Keep your semester in order.” / “Bring course playlists, class materials, and attendance planning into one study workspace.” This is a direction only; keep the final copy short and factual.

### 2. About (`About.jsx`)

- Open editorial introduction: who it is for, what it helps organize, and a short factual paragraph.
- Describe the real workflow in order: follow a course, keep materials under a semester, log and review attendance.
- Keep the attendance calculator only if its numbers are calculated from visible inputs and its assumptions are stated nearby. Separate sample calculations from the user’s own records.
- Replace exaggerated “YouTube versus Learnopia” copy with a calm feature explanation. Explicitly note when YouTube controls or suggestions can appear.
- Use a compact FAQ with direct answers on free use, saved data, attendance calculations, and third-party video behavior. Confirm every data claim against the actual app. Link to the real Terms and Privacy documents.

### 3. Study dashboard (`MyLearningView.jsx`)

**Purpose:** orient the student and expose their next useful action without recreating the entire tracker.

Order the page as follows:

1. Greeting or date and **Study** H1. Do not add a generic motivational quote.
2. Attendance at a glance: overall percent only when recorded data exists, attended/total count, the target, and one practical result (safe future misses or classes needed). When no attendance exists, show “Not started” and a direct **Set up timetable** action. Never show invented percentages.
3. Today’s classes: chronological open rows with name, time, and attendance state. Link to the daily logger. On empty days, say so without a large illustration.
4. Continue course only when a real last-opened course exists. Say **Resume course** or **Pick up where you left off**; do not imply watch completion if the app does not measure it. Otherwise use a quiet **Browse courses** entry.
5. First-class areas: **Academics**, **Docs**, **Links**, **Personal**. Show semester context and honest folder/item counts. Do not label Personal private if an item can be shared. Use distinct icons or a narrow color marker, not four boxed dashboard cards.

### 4. Attendance (`AttendanceTracker.jsx`)

The attendance screen is the main product priority. Keep the complete feature set but separate the daily task from analysis and configuration.

#### Daily logger

- Header: **Attendance**, selected date, previous/next, and a date picker. Show a compact factual count such as “3 classes · 2 marked · 1 remaining” only when the schedule exists.
- Show class rows with subject, time, optional room/lab indicator, current status, and two primary actions: **Present** and **Absent**. Put Mass bunk, Cancelled, and other infrequent statuses behind one named **Other** action.
- Keep one-time class creation collapsed until requested.
- If no timetable exists, show one concise empty state with **Add your first class**, which opens timetable setup. Do not load demo lectures.
- If a schedule exists but that weekday is empty, say “No classes scheduled today” and keep the one-time class path available.
- Put semester rules and start date behind **Semester settings**.

#### Weekly timetable

- One vertical week schedule with weekday headings and rows separated by hairlines. Do not use seven equal-weight cards.
- Include subject, time, room, and lab/weight when set. Empty days use a short “No classes” line.
- Keep Add class visible. Edit/delete actions stay tied to the class row; confirm deletion with a precise, non-alarmist dialog.
- Provide import/share only as secondary actions and clearly state what is shared.

#### Attendance analytics

Default screen order:

1. Overall percentage and attended/total count. If no sessions exist, show “Log a class to see attendance here,” not a zero percent.
2. Threshold interpretation: **On target**, **Below target**, **Can miss N**, or **Attend the next N**. State the configured threshold, usually 75%, beside the result.
3. Subject list: subject, target result, current percentage, and attended/total. Use rows, not nested cards. Unlogged subjects sit behind a clear “Show unlogged subjects” disclosure.
4. One **View details** disclosure reveals secondary information and the class-duration setting.
5. Per-subject Edit exposes theory/lab/point configuration in place; keep it closed by default.
6. Past semesters in a collapsible archive section.

Keep these current metrics available through details: conducted, attended, absent, mass-bunk, cancelled, attendance excluding mass bunks, theory percent, lab percent, class time, subject-level counts, threshold, point weight, and archived semester summaries. Do not show all of them in the initial viewport. Add trend charts only if the data supports a truthful time series; explain the date range and omit charts without enough data. Use ink/green/yellow semantically and label statuses.

Semester rollover must preserve the existing archive behavior. State exactly what is copied, reset, and retained before a student confirms. Keep a backup/export route available; do not claim recovery guarantees that have not been implemented.

### 5. Courses (`CoursesDashboard.jsx`)

- One H1, concise description, then search and subject/semester filters.
- Default to a readable responsive list if course art does not carry real information. Use a grid only when thumbnails help distinguish real courses.
- Each course row shows title, subject/provider, available lecture count where verified, and one primary **Open course** action. Save/like is secondary.
- Allow long titles to wrap. Use the local subject cover only as a deliberate fallback, not a random stock photo.
- Empty, loading, no-search-results, and failed-thumbnail states each have a specific next step.

### 6. Course player (`LearningPlayer.jsx`)

- Mobile: player first, title/current lecture next, syllabus as a clearly named expandable section, notes/materials below.
- Desktop: player and lecture detail in the main column, compact syllabus alongside. Avoid nested borders around every lesson.
- User starts playback; do not imply autoplay is absent unless behavior verifies it. Be honest that YouTube controls/suggestions are provider-controlled.
- Keep the selected lecture distinct with text and a simple rule. Show loading, unavailable, and retry states. Never fabricate course completion based on selected lecture position.

### 7. Resources and folders (`ResourcesView.jsx`)

- Separate Browse and Saved views with clear labels and visible search/filter context.
- Show resources as rows with title, type, subject, author/date where real, and one Open or Save action.
- Use Academics as a semester tree, Docs for files/notes, Links for URLs, and Personal for personal material. Preserve these distinctions across the dashboard and save dialog.
- Do not generate empty fake folder contents. Empty library and empty search results require different copy and actions.

### 8. Creator Studio (`CreatorStudio.jsx`)

- Keep Courses and Resources as clear local tasks, not competing dashboards.
- Default to the creator’s actual content list, with status and one next action per row.
- Creation forms disclose only the fields needed for the selected content type. Keep publish/save draft actions distinct and explain whether a submission is public.
- Empty state: one sentence and **Create a course** / **Add a resource** action. No large empty card illustration.

### 9. Sign in and onboarding (`Auth.jsx`, `OnboardingModal.jsx`)

- Sign-in: one form, clear labels, visible password recovery, and Google as a secondary option. Registration is a clear mode switch. Keep guest access secondary and state its limits.
- Show field-level errors and success feedback. Do not rely on toast alone for a failed or completed form.
- Onboarding: ask only the information needed to begin. One step at a time, clear progress, optional fields marked optional, and no early demand for identity documents unless a feature truly requires verification.

### 10. Profile and settings (`Profile.jsx`)

- Split account/profile, academic information, verification, security, preferences, and destructive actions into named sections.
- Keep the first screen about the person’s profile and common edits. Put deletion at the bottom with a deliberate confirmation. Do not present verification as required if it is optional.

### 11. Admin (`AdminDashboard.jsx`)

- Keep administrator work separate from the student dashboard. Use a compact job-based nav for creator queue, student verification, users, shared routines, ad controls, and announcements.
- On phone, use a labeled select or horizontally scrollable tab strip with accessible controls; do not squeeze six labels into a small row.
- Lists use readable rows or tables with a focused detail area. Put status, submitted date, and the next decision first. Clearly label destructive or identity-sensitive actions.
- Show honest counts and empty states. Avoid decorative KPI tiles for counts that do not change a decision.

### 12. Terms, error, and utility states

- **Terms (`TermsModal.jsx`):** move toward a readable standalone document route with title, effective date, contents list, semantic sections, and acceptance flow. Do not author legal promises, privacy claims, liability clauses, or contact details without owner-approved wording. The integrator should flag missing legal copy instead of inventing it.
- **404 (`NotFound404.jsx`):** small 404 marker, human headline, one short sentence, primary **Go to study home**, then simple valid links to Courses and Resources. Use an open page without a grid of mini cards. Verify all destinations.
- **Access denied:** state who can access the area, why the current account cannot, and one return action. Avoid technical jargon.
- **Maintenance:** state the service condition and a useful next step. Do not promise a return time or data safety unless verified.
- **Loading:** use restrained text/skeletons and preserve layout. No spinning decorative illustrations.

## Core component system

Build reusable primitives before styling every page independently:

- `PageFrame`: max width, responsive gutters, H1/description spacing.
- `SectionHeading`: title, optional one-sentence description, optional one action.
- `PrimaryButton`, `SecondaryButton`, `TextLinkButton`: 44px minimum target, clear focus, consistent enabled/disabled states.
- `DataRow`: title/metadata/status/action alignment and mobile stacking.
- `MetricValue`: label, value, unit, short interpretation, optional disclosure; no decorative chart by default.
- `Disclosure`: accessible expanded state, single predictable open/close control.
- `StatusLabel`: written status plus semantic icon/color.
- `EmptyState`: short situation statement, one practical next action, no filler art.
- `Dialog`: one purpose, title, concise explanation, cancel/confirm actions, focus management, Escape behavior where appropriate.

Do not create a `Card` component and use it as the default wrapper for every section. Create a bordered surface only when the task benefits from separation.

## Build sequence for the integrator

1. Inventory the actual route map, data sources, existing functionality, and current assets. Record which copy/data is verified and which is placeholder.
2. Replace old color/font/radius/shadow utilities with the token contract. Remove gradient and shadow rules, not just hide them with new classes.
3. Implement the responsive grid and shared controls/rows/typography primitives.
4. Redesign attendance first: empty timetable, daily logger, timetable, analytics, archive/settings. Preserve every existing metric and make details reachable.
5. Redesign the Study dashboard around actual attendance, today’s schedule, real resume state, and the four folders.
6. Rebuild Landing and About around real product facts and assets. Remove fake/mock sections rather than restyling them.
7. Apply the system to Courses/player, Resources/folders, Studio, Auth/onboarding, Profile, Admin, Terms, and all error/empty/loading states.
8. Audit every destination and copy promise against runtime behavior. Update the handoff with verified and unverified areas.
9. Run the project build and inspect rendered pages at 360px, 390px, 768px, 1024px, and 1440px. Review keyboard/focus, reduced motion, and light/dark themes.

## Acceptance checklist

- [ ] The first screen has one clear headline, one short factual value statement, one primary CTA, and no invented product preview data.
- [ ] The color system uses the exact base tokens; yellow appears only as the named caution exception.
- [ ] No gradients, glow, drop shadows, fake client logos, fake metrics, fake testimonials, or generic abstract hero art remain.
- [ ] There are no repeated “box inside a box” layouts; real forms, dialogs, media, and key analytics may use bounded surfaces.
- [ ] Attendance daily, weekly, analytics, settings, and archives remain available. The main analytics viewport is readable, with secondary counts behind a clear disclosure.
- [ ] The student dashboard displays only real course history, real timetable entries, and real attendance data.
- [ ] All main actions are at least 44px high on phone, keyboard operable, labeled, and visibly focused.
- [ ] Every route and recovery action leads to a valid, understandable destination.
- [ ] At phone widths there is no page-level horizontal scroll and no essential content hidden behind an unreachable menu.
- [ ] Legal, storage, privacy, video, and account claims match owner-approved copy and tested behavior.
- [ ] Screens have been visually reviewed at the required breakpoints; build succeeds; remaining limitations are listed.

## Copyable integrator prompt

> Redesign the existing Learnopia application according to `LEARNOPIA_EDITORIAL_DESIGN_BRIEF.md`. Treat that file as the product and visual specification. First inspect the repository and map current routes, data, and reusable components. Do not replace real feature behavior with static mockups. Preserve every attendance metric and workflow, but organize them with progressive disclosure so the phone view is calm and the full details remain accessible. Remove the current generic marketing mockups, fake course history/progress, invented logos, testimonials, statistics, and unsupported privacy or playback claims. Build the editorial grid and shared components, then update every listed page and state. Use the exact palette and typography rules in the brief; no gradients, shadows, blue/purple accents, or generic AI dashboard layouts. Use only real product screenshots or verified data. Do not invent legal copy, contact details, privacy promises, institutional approval, or product metrics. If required approved content or assets are absent, mark that item as a handoff dependency and continue with the rest. Verify all routes and primary flows, inspect 360/390/768/1024/1440px layouts, check contrast/focus/reduced motion and both themes, run the build, and update the handoff with concrete evidence and remaining gaps. Do not call the redesign complete until the acceptance checklist is satisfied.
