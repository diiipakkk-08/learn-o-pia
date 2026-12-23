# Learnopia full product redesign plan

**Purpose:** Turn the current paper-and-forest visual direction into a professional, recognizable study product across public pages, the student workspace, attendance, legal content, and edge states.  
**Status:** Working plan with partial implementation. The application already contains substantial visual changes; see [DESIGN_REDESIGN_HANDOFF.md](DESIGN_REDESIGN_HANDOFF.md) for implemented work, build evidence, and unverified areas. This plan tracks remaining priorities and recommendations; it is not a claim that every recommendation is complete. No user data was changed.

## Design direction

Build Learnopia as a **quiet academic workspace with a clear editorial voice**. Keep the warm paper background, charcoal text, forest status color, and restrained serif display face. Use the product itself—real course lists, a semester folder tree, the attendance logger—as the visual proof. Avoid generic tech gradients/dot patterns, fake testimonials, decorative metric cards, and literal stationery props repeated on every screen.

### Shared rules

- **Use containers with meaning.** Keep distinct containers for real objects such as semester folders, a current course, a dialog, or a destructive action. Use open layout, whitespace, section headings, and divider rows for ordinary content. Aim for one strong surface per screen; use a second only when it improves task grouping.
- **Protect the folder identity.** “Academics,” “Docs,” “Links,” and “Personal” are core product concepts, not interchangeable dashboard tiles. Keep the Academics folder visibly tied to semesters and its pinned semester; let Docs and Links have their own content cues; make Personal privacy visible. Do not flatten these into generic “Resources” rows just to remove cards.
- **Make hierarchy do the work.** One H1, one obvious primary action, a short explanation, and a clear next step per page. Avoid making every section heading uppercase or every status a pill.
- **Keep typography readable.** Sans serif for controls and body copy, editorial serif for selected page headlines, monospace only for dates, IDs, and numeric data. Target 16px body copy, 14px supporting copy, and 12px minimum for metadata.
- **Use color semantically.** Forest for safe/positive, amber for caution, red for risk/destructive actions, charcoal for primary actions. Status must also be named in text and must not depend on color alone.
- **Use real product evidence.** Use actual screenshots or realistic interactive previews clearly labeled “Preview.” Do not invent student counts, review quotes, institutional partnerships, security guarantees, or learning results.
- **Make the system accessible by default.** 44px touch targets, visible keyboard focus, semantic buttons/links, programmatic labels, accessible dialogs, reduced-motion support, and verified text contrast in both themes.

## Priority 0 — Fix before polishing

1. **Correct the broken 404 destination.** `NotFound404.jsx` sends “Academics” to `academics`, but `App.jsx` whitelists that view without rendering a page for it. That link can land on a blank screen. Point it to the supported Resources view or implement the intended page; then validate every nav and recovery destination.
2. **Make the landing CTA honest.** The unauthenticated “Start Studying” action currently goes to sign-in. Label it “Create a free account” or make the primary action “Browse courses” and keep sign-in secondary. Never imply the button opens a usable workspace if it opens an auth wall.
3. **Resolve the distraction-free claim.** About/FAQ and marketing copy promise click-to-play with no autoplay or recommendations; the inspected embedded YouTube player started playback and exposed an end-screen. Align embed behavior and product claims before using this as the hero differentiator.
4. **Replace placeholder-like legal content with approved copy.** The current full terms are rendered as a preformatted text block and contain only a short subset of clauses. They include high-impact assertions about eligibility, copyright, liability, a contact address, encryption, and data sales. Have the actual policy owner/legal reviewer confirm the text, contact route, effective date, and claims. Design must not make draft wording look like a verified contract.
5. **Make semester rollover safe.** The current new-semester warning says the routine and logs will be permanently deleted and tells students to take a screenshot. Prefer archive-and-start-new behavior with prior semesters viewable, or define and clearly explain export, recovery, and deletion before launch.

## Page-by-page design plan

| Page or flow | Recommended hierarchy and treatment | Keep / change |
|---|---|---|
| **Landing page** | A two-part hero: left side with a direct headline, one-sentence explanation, and two actions; right side with a real product preview focused on a course/syllabus or a useful attendance answer. Below: one interactive preview, three open feature explanations, a simple “how it works,” trust/privacy/free details, one closing CTA, and a real footer with About, Terms, Privacy, and contact. | Keep the memorable “quiet study workspace” promise and interactive preview. Replace the empty centered hero with proof of the product. Use **Explore courses** as the low-friction primary action and **Create account / Sign in** as secondary. Remove conflicting CTA labels and unsupported claims. Avoid a decorative hero illustration that could belong to any AI dashboard. |

**Possible hero copy direction:** Eyebrow “A calmer way to study”; headline “Keep every course, note, and class in view.”; supporting line “Organize university lectures, semester materials, and attendance in one focused workspace.” Primary action **Explore courses**; secondary action **Create a free account**. Treat this as a starting point, not locked final copy.
| **About** | Start with who Learnopia helps and the concrete job it does. Follow with a short 1–2–3 “find course → study by syllabus → keep attendance safe” flow, one factual product comparison, the attendance calculator, privacy/data facts that have been verified, FAQs, and a terms/privacy link. | Keep the open, divider-based layout and useful calculator. Reduce the current feature copy repetition. Use respectful, factual comparison copy rather than a long list of YouTube “problems.” Correct the answer about autoplay/recommendations to match the real embed. Avoid product-engineering architecture as the main story. |
| **Terms and conditions** | Make a standalone, readable legal document page with title, effective date, short plain-language summary, a table of contents, numbered sections, and contact/update details. In the acceptance flow, summarize what changes for the user and provide direct links to the full Terms and Privacy Policy beside a deliberate unchecked acceptance control. | Replace the ASCII-style `<pre>` with semantic headings, paragraphs, lists, and links. Remove the three-card summary as the only useful preview. No tiny legal text, claims without an owner, or fake completeness. Keep the required acceptance explicit; ensure focus and scroll work in the modal. |
| **404 / missing page** | An open page, not a dialog-card: small “404” eyebrow, a human headline (“We couldn’t find that page”), one sentence that reassures and says what the user can do, one primary action (“Go to study home”), and two or three valid destinations as simple text links. If a search query or course was involved, offer a relevant recovery action. | Remove “Unresolved academic route” and “Quick Jump to Workspaces” jargon. Drop the row of three mini cards; retain clear Courses, Resources, and Attendance links only after routing is fixed. Do not show the full app’s bottom nav as a second competing recovery system on small screens. |
| **Access denied / maintenance** | State the problem plainly, explain who can proceed or when retrying may help, and provide one sensible action plus support/admin route if applicable. | Share the same calm error-page framework as 404, but do not reuse its wording. Keep role access specific; maintenance messaging must not promise data preservation unless it is verified. |
| **Sign in / registration / recovery** | Make sign-in and registration visually separate states with one primary submit action. Put Google sign-in as an alternative; place guest preview as a clearly labeled read-only option. Keep recovery, field errors, and success messages adjacent to the relevant field/action. | Keep helpful account value copy. Reduce competing full-width buttons and small uppercase labels. Explain guest limitations and do not hide form state in toast-only messages. |
| **Onboarding** | Show a short progress indicator, one step at a time, and ask only what is needed to personalize the workspace. Let students start with a semester and optional course import; collect verification only when required for a specific creator or community capability. | Defer extensive personal/academic fields. Mark optional fields, explain why data is requested, allow save/resume, and separate any identity document from normal profile setup. |
| **Study home / folders** | Keep Resume as the main action, then today’s schedule and a compact attendance status. Make Academics, Docs, Links, and Personal recognizable first-class areas below; show pinned semester, counts, and privacy at a glance. | Preserve the specific folder objects and an academic hierarchy. Remove surrounding dashboard frames and duplicate mini-card borders; use a simple open section and differentiated folder rows/tiles rather than turning everything into generic text. Folder actions must be keyboard-operable. |
| **Course catalog** | Put search, subject/semester filters, and result count in one clear toolbar. Present the course title, provider, instructor, and lecture count in a responsive list/grid whose density fits the screen. Make Open/Watch the only prominent action. | Remove blank gray thumbnails, avoid titles truncated before their distinguishing words, and move like/save into a quieter secondary action. Prefer the user’s subject/semester structure over repeated generic card chrome. |
| **Course player** | Let the video be a deliberate user-started action. Keep course title and current lecture above/below the player, a compact searchable syllabus in the adjacent pane, and notes/materials in a secondary tab. Add clear loading, unavailable, and retry states. | Disable autoplay by default where the embed allows it. Make current, completed, and next lectures distinct without adding cards around every row. Tell users when navigation leaves Learnopia. |
| **Attendance — daily logger** | Keep only the date, today’s classes, each class’s current status, and the two common actions (Present/Absent) in the default view. Put Mass bunk/Cancelled under “Other.” Keep extra-class entry collapsed until requested. Show a simple “2 of 3 marked” progress cue when useful. | The current hairline-row approach is a good direction; keep it. Move semester start, auto-mark rules, and new-semester controls into “Semester settings,” especially on mobile. Do not remove the subject name, time, or resulting status to achieve a cleaner screen. |
| **Attendance — weekly timetable** | Use a single week schedule with day headings and class rows/time blocks. Give empty days a quiet one-line treatment. Keep Add class visible; edit/delete at the class level with confirmation for destructive changes. | Replace seven equal-weight day cards. Use one shared schedule frame and dividers; expose the day groupings with headings, not nested capsules. |
| **Attendance — analytics** | Lead with overall status and the concrete answer: safe misses or classes needed. Follow with theory/lab summaries and a readable subject table containing attendance, risk, and next step. Place weights and lab configuration behind per-subject Edit. Put archives in a collapsed/history section. | Keep the current open KPI strip and subject rows. Collapse the six secondary counts until “More details”; remove repeated summary values. Keep only one strong summary surface and don't make all stats equally prominent. |
| **Resources / academic vault** | Separate “Browse all,” saved folder items, and published material. Clearly distinguish an empty library from an active search returning no results. In a populated state, make title, subject, type, author, and save/open action scannable. | Keep Academics linked to semester folders. Do not put a blank empty-state box around the whole page; use a short explanation and next step. Keep document rows rather than converting every item to a card. |
| **Creator studio** | Separate playlist curation from resource publishing, using clear task names, a focused form, draft/published state, preview, and a single publish action. | Keep creation capability but stop mixing student discovery and creator operations under one vague “Studio” screen. Use a list by default; use a grid only where imagery adds information. |
| **Profile / settings** | Split profile details, academic details, verification, security, app preferences, and account deletion into distinct sections with a simple local settings nav. | Keep irreversible deletion away from normal profile edits. Explain verification and privacy before collecting documents. Replace scattered inline styles with shared form and section patterns. |
| **Admin** | Organize by jobs: verification queues, user directory, shared schedules, announcements, and platform support. Put queue counts and statuses first; use readable tables for repeated records and a focused detail view for decisions. | Remove the competing second-sidebar/card treatment. Keep risk/action hierarchy clear and ensure identity review decisions show supporting context without unnecessary personal data. |
| **Shared shell, mobile navigation, dialogs, toasts** | Desktop shell should keep stable brand, search, primary navigation, and account controls. Mobile should expose only frequent destinations and provide the rest in a labeled menu. Dialogs need one title, one task, and a clear cancel/confirm pair. | Align “Home,” logo, and “Study desk” destinations. Keep touch targets and focus visible. Do not show toast-only confirmation for important or destructive actions. Reduce surprise interruptions from broadcast/funding prompts. |

## Attendance tracker: reduce overload without losing meaning

The current source already moves the daily logger and analytics toward open, hairline-divided rows. Continue that direction instead of removing every useful grouping.

### Daily logger default view

1. Header: **Daily attendance**, selected date, previous/next controls, and a calendar picker.
2. Optional one-line summary: `3 classes · 2 marked · 1 remaining`.
3. A list of class rows. Each row has subject and time at left; status and Present/Absent at right. `Other` opens Mass bunk and Cancelled.
4. A text link or quiet disclosure for “Add extra class.” Keep the form closed until requested.
5. A compact “Semester settings” entry for start date and unmarked-class behavior. Keep rollover out of the frequent task path.

### Weekly timetable

Use a single weekday schedule. Each day is a section label with class rows beneath it. Leave empty days as text (“No classes”) and omit day boxes. Add/edit uses one form, not a separate visual pattern for every day.

### Analytics

Default order: overall attendance and target risk → safe misses/required attendance answer → subject table → secondary breakdown → archived semesters. Hide conducted/attended/absent/mass-bunk/cancelled counts behind one “Show full breakdown” control until requested. Keep `Edit` per subject for point weight/lab configuration.

### Semester safety

Make rollover an archive action by default: close the current semester, preserve its routine and logs in history, then create a new one. If the underlying product truly deletes information, redesign the data behavior before polishing the warning. Do not ask the student to manually screenshot important records as the only recovery option.

## Rollout order

### 1. Content and route trust

Fix the broken Academic link, align all CTA destinations with labels, remove unsupported autoplay/privacy claims, and obtain approved legal text. This should precede visual polish because these details define what the screens can promise.

### 2. Shared visual system

Set typography, contrast, color, spacing, radius, focus, and container rules. Keep a short list of purposeful visual treatments: primary CTA, selected navigation, alert/safe status, real folder identity, and dialogs. Remove one-off card/border styles as each page is rebuilt.

### 3. Public pages and error states

Redesign Landing, About, Terms/Privacy, 404, Access Denied, and Maintenance. Use a real product screenshot in the landing hero and validate mobile/tablet crops.

### 4. Student study loop

Rework home/folders, catalog, player, and attendance daily → timetable → analytics. Make resume, study status, and next step obvious before exposing setup detail.

### 5. Secondary roles and settings

Separate resource discovery from creator publishing, simplify profile/onboarding, then reorganize admin operations.

## Completion checks

- Every public and app CTA reaches a real page; no “academics” or unknown view renders a blank screen.
- The landing first viewport explains the value in one glance and shows the real product; labels match their destinations.
- About, Terms, and error pages each have a distinct purpose and hierarchy; Terms text is approved and readable without ASCII formatting.
- The daily attendance view exposes only the immediate task; schedule settings, secondary statistics, and extra-class form are revealed on demand.
- Academic, Docs, Links, and Personal remain distinct and useful; fewer borders do not erase their meaning.
- At 360px, 768px, and desktop widths, navigation, tables, dates, course titles, dialogs, and primary actions remain readable and operable.
- Keyboard users can reach and identify every action; focus is visible; text contrast meets WCAG AA; reduced-motion settings are respected.
- Empty, loading, image-failure, validation, and success states are designed for each main workflow.

## Evidence note

This plan is grounded in the current source code and the earlier live preview screenshots recorded in the audit conversation. The current workspace has newer open-layout source for Landing, About, and Attendance than the earlier screenshot snapshot, so the recommendations above preserve that de-boxed direction and focus on hierarchy, content trust, progressive disclosure, and meaning. The proposed redesign has not been rendered or tested.
