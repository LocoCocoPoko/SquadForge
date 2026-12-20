# SquadForge — Project status and implementation plan

**Current phase** — Phase 10, Deployment and GitHub  
**Status** — Phase 10 complete for the deployed SquadForge hackathon prototype. Private GitHub source, Vercel production deployment, hosted feature and authentication tests, access-control checks and temporary fixture cleanup have all been verified. Roadmap implementation complete, awaiting owner review.  
**Product** — SquadForge, a team formation platform for RSET students  
**Tagline** — Find Your Team. Forge Your Future.

## 1. Repository inspection

- At Phase 0 inspection, `D:\SquadForge` was empty. It now contains the implemented React/Vite application, a Git repository tracking the private GitHub source, and deployment configuration.
- Node.js 22.17.1, npm 10.9.2 and Git 2.49.0 are available locally.
- At Phase 0, backend credentials and connected account access were unavailable. Phase 8 configured Supabase, and Phase 10 established authorized GitHub and Vercel access. Local credentials remain ignored by Git.
- All four supplied reference screenshots were reviewed. There is no existing code to preserve or migrate.
- Phase 0 produced the approved architecture and sequence. Phase 1 created the frontend foundation and component preview. Phase 2 established the public landing page. Phase 3 implemented Open Slot and the persistent demo recruitment service. Phase 4 implemented opportunity discovery, bookmarks and linked team formation. Phase 5 implemented idea discovery, interest management, student profile previews and team formation with selected collaborators.

## 2. Product and design direction

The primary journey is opportunity or idea discovery → team creation → applications → acceptance → an updated team composition. Open Slot is the main recruitment destination; Opportunities, Ideas and Profiles contribute to that journey.

| Reference | SquadForge design decision |
| --- | --- |
| Unstop competition listing | Scannable opportunity cards with organizer, category chips, team size, mode, eligibility, deadline and a prominent team formation action. |
| Wellfound listings | Search-first Open Slot board, structured team cards, concise descriptions, position counts and visible apply actions. |
| Peerlist feed | Compact left navigation with recognizable icons, clear active states and generous space for the main content. |
| Peerlist profile | A focused profile header, grouped skills, availability and sections for projects and interests. |

SquadForge will have an original identity with a light canvas, indigo primary actions, strong contrast, Inter typography and approximately 12–16px card rounding. A consistent skill color system will distinguish frontend, backend, design, database and other disciplines. Filled and open roles will be distinguished through text, icons and color. Use responsive navigation, keyboard-accessible controls, visible focus states, readable type, and clear feedback for every consequential action.

### Proposed layout

- **Landing (`/`)** — public header, headline, Find Your Team and Explore Opportunities actions, a SquadForge application preview, brief three-step explanation, feature highlights and footer.
- **Application shell** — desktop sidebar with Opportunities, Open Slot, Ideas, My Profile, user identity and account controls. Mobile uses a compact drawer or bottom navigation depending on available space. The content region adapts to device size.
- **Open Slot (`/open-slots`)** — heading, search and filters, recruiting team cards, Create Team, recommended matches, team detail and application management.
- **Opportunities (`/opportunities`)** — category navigation, filters, saved opportunities, event details, registration action and recruiting team counts.
- **Ideas (`/ideas`)** — idea cards, create/edit actions, interest management and creator views.
- **Profiles (`/profile`, `/profile/:userId`)** — own profile editor and student profile views. Projects are optional.
- **Team details (`/teams/:teamId`)** — role-by-role composition, completion progress, membership and applications visible according to the signed-in student's permissions.

The visual preview and all page designs will be reviewed at their designated phases.

## 3. Proposed architecture

| Layer | Technology and responsibility |
| --- | --- |
| UI | React, TypeScript, Vite, Tailwind CSS, Lucide React and React Router. |
| State and business logic | Typed React context and hooks around a small data service. Pure functions handle filtering, matching, eligibility, counts and validation. |
| Demo | Versioned, persistent browser storage containing fictional students and interconnected records. Clearly labeled account switching supports a full recruitment demonstration. |
| Production | Supabase Authentication, PostgreSQL, Row Level Security and the Supabase browser client using a public client key. |
| External integration | GitHub public REST endpoints for repository details and activity. Manual projects provide a dependable fallback. |
| Hosting | Vercel with SPA routing, Supabase for production services, and GitHub as the source repository once access is available. |

The demo and production implementations will use the same TypeScript data-service contract. Pages will consume that contract through feature hooks, with consistent loading, success, empty and error states. Demo mode is selected explicitly or when backend configuration is absent. Production mode must use actual authenticated sessions and expose no demo account switching. Partially configured production environments should give a clear configuration error.

Store related demo records together with a schema version and persist successful changes as a single write. Validate invariants when applying or accepting an application. A demo reset control can restore the fictional scenario, with confirmation. Production uses database constraints and transactions to enforce the same rules across concurrent sessions. Backend failures remain visible and allow safe retries.

### Proposed folder structure

```text
SquadForge/
├── public/
├── src/
│   ├── app/                  # router, providers and app entry
│   ├── assets/               # SquadForge brand assets
│   ├── components/
│   │   ├── ui/               # shared presentation components
│   │   └── layout/           # public and authenticated shells
│   ├── features/
│   │   ├── landing/
│   │   ├── open-slots/
│   │   ├── opportunities/
│   │   ├── ideas/
│   │   ├── profiles/
│   │   └── teams/
│   ├── data/                 # common service contract and demo seed data
│   │   ├── demo/             # local storage adapter
│   │   └── supabase/         # authenticated database adapter
│   ├── lib/                  # validation, matching, GitHub API utilities
│   ├── styles/               # tokens and global styles
│   └── types/                # domain models and database types
├── supabase/
│   ├── migrations/
│   └── seed.sql              # explicitly designated development seed
├── .env.example
├── README.md
├── PROJECT_STATUS.md
├── package.json
└── vercel.json
```

Feature folders keep page-specific forms, hooks and views together. The common data layer and domain types are shared across features so changes to a team or opportunity propagate everywhere.

### Reusable component inventory

| Component | Primary use |
| --- | --- |
| Button, icon button | Primary, secondary, destructive and loading actions |
| Input, select, textarea, search bar | Labeled fields, search and validation |
| Card, badge, filter chip | Team, opportunity, idea and project listings |
| Skill chip, role slot | Consistent skill categories and filled/open status |
| Progress bar, avatar | Team completeness and student identity |
| Modal and confirmation dialog | Create, apply, edit and management workflows |
| Empty state, loading skeleton, toast | Search results, initial loading and feedback |
| Sidebar, mobile navigation | Shared application shell |

Use native semantic elements when possible. Dialog interactions must support focus management, Escape, labeling and keyboard navigation.

## 4. Relational database proposal

Production schema uses UUID primary keys, timestamps, foreign keys and enumerated or checked statuses. Profiles reference the Supabase Auth identity (`auth.users.id`). Private account email stays in the authentication system. Public-facing student profile data lives in a separate `profiles` table.

| Table | Core fields and integrity |
| --- | --- |
| `profiles` | `id`, name, avatar URL, department, year, bio, GitHub username, LinkedIn URL, availability, created/updated timestamps |
| `skills` | `id`, name, category, unique normalized name |
| `user_skills` | `user_id`, `skill_id`, familiarity; composite primary key |
| `preferred_roles` | `id`, role name, unique normalized name; `user_preferred_roles` joins students to their preferred roles |
| `interests`, `user_interests` | Normalized interest names with a student-to-interest join |
| `opportunities` | `id`, title, organizer, description, category, mode, location, eligibility, min/max team size, deadline, registration URL, sample flag, timestamps; valid size range |
| `opportunity_skills` | `opportunity_id`, `skill_id`; composite primary key |
| `teams` | `id`, leader ID, optional opportunity ID or idea ID, standalone project/event title, name, description, maximum size, mode, event type, optional deadline, recruiting status, timestamps |
| `team_roles` | `id`, team ID, role name, position order; one row per required position |
| `team_role_skills` | `role_id`, `skill_id`; composite primary key; supports several skills per role |
| `team_members` | `id`, team ID, user ID, role ID, joined timestamp; unique `(team_id, user_id)` and unique assigned `role_id`; composite FK ensures membership's role belongs to its team |
| `applications` | `id`, team ID, applicant ID, requested role ID, introduction, status, created/updated timestamps; unique `(team_id, applicant_id)` and composite FK to a role belonging to the same team |
| `saved_opportunities` | `user_id`, `opportunity_id`, saved timestamp; composite primary key |
| `ideas` | `id`, creator ID, title, description, category, collaborator preferences, desired team size, publication status, timestamps |
| `idea_skills` | `idea_id`, `skill_id`; composite primary key |
| `idea_interests` | `id`, idea ID, user ID, status, timestamps; unique `(idea_id, user_id)` |
| `projects` | `id`, user ID, title, description, repository URL, source, timestamps |

Indexes will cover role/team membership lookups, application team and status, opportunity category and registration deadline, team recruiting status and opportunity ID, idea creator, and interested-student lookups. The final migration will define foreign-key deletion rules to preserve membership and application history where required. All dates are stored consistently and displayed in the relevant local format.

### Relationship overview

```mermaid
erDiagram
    PROFILES ||--o{ USER_SKILLS : lists
    SKILLS ||--o{ USER_SKILLS : describes
    PROFILES ||--o{ TEAMS : leads
    OPPORTUNITIES o|--o{ TEAMS : motivates
    IDEAS o|--o{ TEAMS : inspires
    TEAMS ||--o{ TEAM_ROLES : needs
    TEAM_ROLES ||--o{ TEAM_ROLE_SKILLS : requires
    SKILLS ||--o{ TEAM_ROLE_SKILLS : describes
    TEAMS ||--o{ TEAM_MEMBERS : contains
    TEAM_ROLES ||--o| TEAM_MEMBERS : fills
    PROFILES ||--o{ TEAM_MEMBERS : joins
    TEAM_ROLES ||--o{ APPLICATIONS : receives
    PROFILES ||--o{ APPLICATIONS : submits
    PROFILES ||--o{ SAVED_OPPORTUNITIES : saves
    OPPORTUNITIES ||--o{ SAVED_OPPORTUNITIES : bookmarked
    PROFILES ||--o{ IDEAS : creates
    IDEAS ||--o{ IDEA_INTERESTS : attracts
    PROFILES ||--o{ IDEA_INTERESTS : expresses
    IDEAS ||--o{ IDEA_SKILLS : needs
    SKILLS ||--o{ IDEA_SKILLS : describes
    PROFILES ||--o{ PROJECTS : showcases
```

### Recruitment and integrity rules

- During creation, the leader selects their own role and occupies that position. Define one role position per team member capacity, so a four-person team has four role slots. Validate maximum team size against linked opportunity size limits.
- Role availability is derived from the existence of a membership assignment. Filled count, team size, open roles and completion percentage use the same source. Count the recruiting teams for an opportunity from actual recruiting teams with an available position.
- Prevent applying to one's own team, applying twice, applying when already a member, and applying for occupied roles or fully staffed teams. Show the current application status to the applicant.
- Acceptance is a single atomic operation in production, via a restricted database function. Check the acting leader, pending application, team capacity and unassigned role while locking the team row. Insert membership, accept the application and resolve other pending applications for that newly filled role. Rejecting a pending application changes its status only. The demo service applies equivalent checks and persists the change together.
- Expression of interest is unique per user and idea. Creators can view interested students and update their own ideas. Closing an idea prevents further interest.

### Access control plan

- Only authenticated campus members with verified enrollment access student profiles and internal collaboration records in production. Confirm the approved campus email domain or verification process with RSET before enabling public production sign-up.
- Students can update their own profiles, skills, interests, projects and saved opportunities. Authenticated students browse published listings; only leaders can manage their own teams, and only creators can manage their own ideas.
- Applicants can see their own applications; team leaders can see applications for teams they lead. Idea interests are visible to the concerned student and idea creator. Only authorized functions may create membership through acceptance.
- Opportunity records are curated; a trusted operator manages them. Public registration links are displayed only when provided and verified.
- Enable Row Level Security on exposed tables and check write ownership on the database, including function permissions. Keep privileged service keys out of the application. Avoid public exposure of campus email, application introductions or interest records.

## 5. Skill matching rules

Use a transparent, rule-based score for each open role. Compare normalized skill identifiers, preferred roles, shared interests and availability. An initial weighting is 60% skill overlap, 20% role preference, 10% interest overlap, and 10% availability compatibility. Availability is evaluated against the team's participation mode and recruiting requirements where available; missing optional data contributes no score for that factor. Exact role skills are counted as overlap. A role with no skills specified uses the other available criteria with an explanatory label.

The best open-role score determines each team recommendation. Exclude full teams, a student's own teams, and teams they already joined or applied to. Display reasons using the actual matched signals, for example, “Your Figma and UI design skills match an open UI/UX Designer role.” In team details, leaders can see suitable fictional/demo or authorized campus profiles when the same matching criteria align.

Phase 7 implements these weights against existing demo records. The skill and interest factors are proportional to the normalized overlap, while preferred role and evidenced compatible availability contribute their respective fixed weights. Shared topics come from the leader's profile, linked idea interests, and explicit topic mentions in a linked opportunity. Availability compares recognized days and times against the leader's listed availability, with explicit participation preferences checked against the team mode. Missing and unrecognized details receive no points for the relevant factor. Score ties prioritize complementary skills that close actual team skill gaps, followed by stable ordering. Scores quantify alignment with the listed criteria.

## 6. Demo strategy

Seed a clearly labeled fictional campus dataset with students from computing, electronics, electrical and mechanical departments. Include a leader, an applicant and another student, several ideas, opportunity categories, teams with mixed role availability, pending applications, and profiles with and without projects. Demo event deadlines will be relative to the seeded demo date and clearly marked as examples. Sample events will have a sample-detail view, with official registration unavailable unless a genuine verified link is provided.

The demo supports this full journey using fictional accounts:

1. Browse Opportunities and select a demo hackathon.
2. Form a Team for This, retaining the linked opportunity and relevant fields.
3. Publish the team with the leader's role filled and additional positions open.
4. Switch to a student whose skills match an open position and apply.
5. Switch back to the leader, view the applicant profile and accept.
6. Verify the membership, role status and progress update. Refresh to verify persistence.

Also demonstrate saving opportunities, publishing an idea and recording interest, viewing student profiles, and a manual project entry. No real account or credentials are needed locally. Demo data remains isolated from the production database.

## 7. Phased development roadmap

Phases follow the supplied order, with approval and review stops as requested. Each phase updates this file and records checks actually executed.

| Phase | Implementation and deliverables | Review/verification checkpoint |
| --- | --- | --- |
| 0 — Inspect and plan | Inspect repository, architecture, database, components, risks and dependencies | Complete and approved. |
| 1 — Design system | Initialize project, global tokens, shared components, responsive shell, component previews | Complete and approved. Browser verification passed. |
| 2 — Landing | Public landing page, application preview and CTAs | Complete and approved. Navigation, responsive behavior and visual hierarchy verified. |
| 3 — Open Slot | Demo data service, search/filtering, team creation, apply and management workflows, team details | Complete and approved. Browser and service checks passed. |
| 4 — Opportunities | Categories, search/filtering/sorting, details, saved events, prefilled team workflow and recruiting count | Complete and approved. Browser checks, service checks and Open Slot regressions passed. |
| 5 — Ideas | Publish/edit/close ideas, idea details, interest and creator management, linked team formation | Complete and approved. |
| 6 — Profiles | Profile editor, public campus profile view, skills, manual projects, GitHub integration | Complete and approved. |
| 7 — Matching and team dashboard | Rule-based recommendations, teammate suggestions, role progress and composition | Complete and approved. |
| 8 — Backend | Schema migrations, RLS, authentication, Supabase data adapter and environment configuration | Complete and approved. Actual signup, email confirmation, redirect and login verified. Test-account cleanup verified. |
| 9 — Stability | Audit routes, forms, filters, workflow invariants, responsive layouts, errors and persistence | Execute type checking, build and focused workflow tests; fix defects and document any remaining gaps. |
| 10 — Deployment | README, environment template, migration instructions, Vercel configuration, GitHub and hosted demo | Verify production build and deployment. Provide actual repository/hosted URLs if available, or precise deployment steps. |

Phase 3 establishes role consistency during acceptance, while Phase 7 develops the complete visual dashboard and matching experience. The service contract is defined before feature implementation so the persistence adapter can change in Phase 8 without redesigning each screen.

## 8. Risks and dependencies

| Risk or dependency | Plan |
| --- | --- |
| Empty repository and uninstalled packages | Initialize Vite and install the selected stack in Phase 1, then verify development server and build. Check dependency compatibility at initialization. |
| Supabase credentials and campus authentication rules unavailable | Deliver the persistent demo first. Obtain project URL, public client key and campus access requirements before connecting production. |
| Concurrent acceptance and stale role availability | Enforce constraints and lock the team during an atomic acceptance operation. Verify duplicate requests and stale applications. |
| GitHub rate limits or failed repository requests | Validate usernames, handle empty and failure cases, cache successful public responses briefly and retain manual project input. Show repository activity in context. |
| Sample opportunities mistaken for real registrations | Explicit sample labeling and demo-relative deadlines. Only display a usable registration action when a genuine registration URL exists. |
| Student data and permissions | Use fictional data in the demo. Restrict campus profiles, private applications and interest records with production authentication and RLS. |
| Refreshes or local demo storage failure | Use versioned validated storage, error feedback and a confirmed demo reset. Check refresh persistence as features are built. |
| Deployment access | GitHub repository and Vercel deployment still require connected account access or user configuration. Verify the real URLs once deployed. |

## 9. Completed, outstanding and next steps

**Completed**

- [x] Inspected the workspace and available system tools.
- [x] Reviewed all four visual references.
- [x] Established routes, architecture, folder structure, design direction and shared component inventory.
- [x] Planned the relational data model, authorization and transaction boundaries.
- [x] Defined demo behavior, rule-based matching and phased implementation roadmap.
- [x] Initialized React, TypeScript, Vite, Tailwind CSS, React Router, Lucide React and locally bundled Inter typography. Locked dependencies in `package-lock.json`.
- [x] Built reusable buttons, card, input, textarea, select, search, filter and skill chips, avatars, role slots, status badges, progress, empty/loading states, modal, confirmation dialog and notifications.
- [x] Built the desktop shell, responsive mobile drawer, active navigation, component preview and temporary preview identity/sign-out flow.
- [x] Verified the production build and browser interactions at desktop, laptop, tablet and mobile widths. Captured review screenshots.
- [x] Built the public, responsive landing page with its brand header, primary and secondary calls to action, sample workspace preview, three-step workflow, four feature highlights, and footer.
- [x] Connected all landing-page links to existing application routes or in-page sections and verified navigation, mobile menu behavior, deep links and route recovery.
- [x] Retained the Phase 1 component gallery at `/component-preview` and updated the application shell link accordingly.
- [x] Implemented the Open Slot board with six fictional teams, six student profiles, five sample event/project choices, three existing applications, six filters, three sort options and team/application views.
- [x] Implemented team creation, multi-skill role configuration, application submission, leader-only review with applicant profiles, acceptance and rejection, and membership-driven role updates.
- [x] Implemented a validated, versioned local demo snapshot, fictional account switching, safe reset with confirmation, storage failure recovery, and synchronization across tabs via browser storage events.
- [x] Verified 79 browser assertions, 17 service integrity checks, TypeScript compilation and the production build.
- [x] Implemented the Opportunities Hub with nine fictional events and projects, category navigation, search, mode, team-size, eligibility, event-date and deadline filters, sorting, a closing-soon panel and individual event details.
- [x] Implemented per-student saved opportunities using the existing validated, persistent demo transactions.
- [x] Connected the opportunity cards and details to the existing team creation form, with linked event data, team-size constraints and recruitment deadline prefilled.
- [x] Implemented live recruiting-team counts, opportunity-specific Open Slot listings, and reciprocal team-detail links.
- [x] Upgraded Phase 3 snapshots from version 1 to version 2 in place, retaining student identity, original event deadlines, teams, roles, members and applications.
- [x] Verified 85 opportunity browser assertions and 16 opportunity service checks, and reran the 79 Open Slot browser checks and 17 recruitment service checks.
- [x] Built the Idea-to-Team board and details with six sample ideas, searchable descriptions and creators, five filters, sorting, personal views, category badges and skill/interest tags.
- [x] Implemented validated idea publishing, editing, closure and reopening, persistent unique student interests, withdrawal and creator-only profile review and decline management.
- [x] Connected the shared team creation form to ideas, including selected interested students and vacant positions, linked the resulting teams to their ideas and Open Slot, and synchronized interest records when remaining applicants are accepted through Open Slot.
- [x] Upgraded prior demo snapshots to version 3 without resetting existing recruitment records, opportunity metadata, bookmarks or student identity.
- [x] Passed 88 final Idea-to-Team browser assertions, 17 dedicated service checks, TypeScript compilation and production build.
- [x] Reran all 85 Opportunities browser assertions, 79 Open Slot browser assertions, 16 opportunity service checks and 17 recruitment service checks against the final Phase 5 build.
- [x] Built editable and public student profiles, new demo identities, academic details, technical and non-technical skills, preferences, availability, social links and optional manual projects.
- [x] Added public profile links from team listings, opportunity recruiting teams, applications, idea creators and interested students. Existing application and idea profile previews link to full profiles.
- [x] Integrated public GitHub repository metadata, language information and latest default-branch commit activity with cached responses and informative error states.
- [x] Upgraded the local demo snapshot to version 4 while retaining previous student, recruitment, opportunity and idea records.
- [x] Passed 38 profile and integration browser assertions and 12 related service checks, plus the 88 Idea-to-Team, 85 Opportunities and 79 Open Slot browser checks and their 50 service regression checks.
- [x] Implemented rule-based student and team recommendations, score breakdowns, complementary skill explanations, and best-match sorting.
- [x] Added live skill coverage, team composition, vacancy and missing-skill visualization derived from current members and configured role requirements.
- [x] Added confirmed leader-only member removal with atomic application-history and idea-interest synchronization.
- [x] Integrated the matching and coverage results into profiles, Open Slot, opportunity recruiting teams and linked Idea-to-Team details.
- [x] Passed 39 dedicated browser assertions, 19 matching and team service checks, 290 previous-phase browser assertions, and 62 previous-phase service checks.
- [x] Created the free SquadForge Supabase project in Mumbai and connected the frontend using its public project URL and publishable key.
- [x] Applied the two Phase 8 migrations with 15 RLS-protected relational tables, foreign keys, unique constraints, indexes and validated transactional commands.
- [x] Implemented live email/password authentication, profile onboarding, authenticated feature data and separate local demo mode.
- [x] Passed the rollback-only hosted database workflow and access-control checks, 29 live browser assertions, 3 no-credentials fallback checks, 39 demo regression assertions and all 81 previous service checks. Temporary test records and credentials were removed.

**Outstanding**

- [x] Verified actual Resend signup email delivery, confirmation link, local authentication redirect, password login, refresh and logout.
- [x] Obtain Phase 8 approval and complete verified authentication test-account cleanup.
- [x] Obtain explicit approval to start Phase 9.
- [x] Complete the Phase 9 application audit, repair verified defects, rerun affected checks and verify temporary fixture cleanup.
- [x] Obtain explicit approval for Phase 10 after Phase 9 review.
- [x] Complete Phase 10 after approval, including hosted testing and verified cleanup.
- [ ] Confirm the campus enrollment policy and broader email delivery configuration before a general campus rollout. The deployed prototype retains the approved verified-email development policy.
- [x] Establish GitHub and Vercel access for deployment.

**Known issues and phase boundaries** — Demo mode uses fictional opportunities and local browser storage, isolated from the authenticated Supabase workspace. Web Locks serialize demo writes across tabs when supported. The fallback re-reads the latest snapshot but cannot guarantee cross-tab transaction isolation on browsers without Web Locks. The live opportunity catalog starts empty and is curated separately. GitHub requests remain subject to unauthenticated API rate limits. Scheduling compatibility is approximate. Resend SMTP and the local and hosted authentication redirects have been verified with an authorized development inbox. Delivery to arbitrary recipients was not tested. Broader email delivery requires appropriate sender-domain configuration, and general campus enrollment policy remains for the owner to confirm before broader rollout.

**Next step** — Owner review of the completed original roadmap and deployed prototype.

## 10. Setup instructions

Node.js, npm and Git are already present and Phase 1 dependencies are installed. To run from `D:\SquadForge`:

```powershell
npm ci
npm run dev
```

Open the development URL printed by Vite (normally `http://127.0.0.1:5173/`). The landing page at `/`, Open Slot at `/open-slots`, team details at `/teams/:teamId`, Opportunities Hub at `/opportunities`, opportunity details at `/opportunities/:opportunityId`, Ideas at `/ideas`, idea details at `/ideas/:ideaId` and Phase 1 component preview at `/component-preview` work in demo mode without credentials. Run `npm run typecheck` for TypeScript validation and `npm run build` to verify the production bundle. Installation, production configuration and demo instructions are provided in `.env.example`, `README.md` and `supabase/README.md`.

Hosted prototype: https://squadforge-rosy.vercel.app/. Private source repository: https://github.com/LocoCocoPoko/SquadForge.

## 11. Phase 1 implementation and verification

| Files | Responsibility |
| --- | --- |
| `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore` | Project setup, dependencies, build and local development configuration |
| `src/main.tsx`, `src/app/App.tsx` | Entry point, router and shared providers |
| `src/app/ComponentPreview.tsx` | Interactive review gallery for the shared UI |
| `src/components/layout/Brand.tsx`, `AppShell.tsx` | Original brand mark, desktop sidebar, mobile drawer, breadcrumb, content layout and preview account controls |
| `src/components/ui/Button.tsx`, `Fields.tsx`, `Display.tsx`, `Modal.tsx`, `Toast.tsx` | Reusable typed UI primitives |
| `src/styles/global.css` | Global typography, theme tokens, colors, focus and responsive styling |

**Executed checks**

- `npm run build` completed TypeScript compilation and Vite production packaging successfully.
- Local Chromium browser checks passed 27 assertions with zero runtime errors. Verified role completion and reopening, notifications, skill filters and search/reset, empty state, form validation and submission, Escape dismissal, loading state, confirmation cancel/reset, navigation and active route indicators, preview sign-out, and mobile drawer navigation.
- Verified no page-level horizontal overflow at 1440, 1024, 768, 390 and 320 CSS pixel widths. Visually reviewed desktop, mobile, drawer and form captures.
- Screenshots were captured as `phase-1-desktop.png`, `phase-1-full.png`, `phase-1-mobile.png`, `phase-1-mobile-nav.png` and `phase-1-dialog.png` in the review-artifact directory linked in the Phase 1 summary.
- The review development server started successfully at `http://127.0.0.1:5173/`.

## 12. Phase 2 implementation and verification

| Files | Responsibility |
| --- | --- |
| `src/features/landing/LandingPage.tsx` | Public header, mobile menu, hero, product preview, steps, feature cards, calls to action and footer |
| `src/features/landing/landing.css` | Scoped landing-page layout, responsive breakpoints and visual styling using approved theme tokens |
| `src/app/App.tsx` | Public root route, relocated component preview, existing destination routes, scroll behavior and unknown route recovery |
| `src/components/layout/AppShell.tsx` | Updated the component preview and workspace breadcrumb links for the new preview location |
| `index.html` | Public product title |

The design uses the existing Brand, Card, Avatar, SkillChip, StatusBadge, RoleSlot, ProgressBar, Modal and button styling. The workspace illustration is a genuine HTML composition using the shared UI and explicitly labeled fictional example data, keeping it sharp and lightweight at every viewport size.

**Executed checks**

- `npm run build` completed TypeScript validation and Vite production packaging successfully.
- 57 final browser assertions passed against the locally served production bundle, with zero runtime errors. All header, footer, hero, feature, preview and final CTA links reached the expected routes or sections. The mobile menu opened, closed on navigation or Escape, and closed when resized to desktop.
- Verified public and application logo navigation, the relocated Phase 1 component gallery, direct production route loading and unknown-route redirection.
- Verified no page-level horizontal overflow at 1440, 1024, 900, 768, 390 and 320 CSS pixel widths. Reviewed desktop, full-page, mobile and mobile menu screenshots.
- In the final local Chromium production run, the measured navigation load was 137 ms and first contentful paint was 416 ms, with four initial resources and zero third-party requests. These are local observations and depend on the environment.
- Captured `phase-2-desktop.png`, `phase-2-full.png`, `phase-2-mobile.png`, `phase-2-mobile-full.png` and `phase-2-mobile-menu.png` in the review-artifact directory linked in the Phase 2 summary.

## 13. Phase 3 implementation and verification

| Files | Responsibility |
| --- | --- |
| `src/types/recruitment.ts` | Typed student, opportunity, team, role, membership, application and demo state models |
| `src/data/recruitmentCatalog.ts`, `src/data/demo/seed.ts` | Shared role/skill catalog and fictional, interconnected sample data |
| `src/data/demo/recruitment.ts` | Pure recruitment operations, validation, ownership, capacity, role availability and acceptance/rejection consistency |
| `src/data/demo/DemoProvider.tsx` | Shared demo service contract, active identity, local storage transactions, reset and storage-event integration |
| `src/features/open-slots/OpenSlotsPage.tsx` | Search, filters, sort, team board and personal tabs |
| `src/features/open-slots/CreateTeamModal.tsx` | Validated team creation and role/skill editor |
| `src/features/open-slots/RecruitmentParts.tsx` | Team cards, application form, statuses, student profile previews and shared recruitment presentation |
| `src/features/open-slots/TeamDetailPage.tsx` | Team details, role composition, member list, applicant review and leader decision workflows |
| `src/features/open-slots/open-slots.css` | Responsive recruitment-specific styles |
| `src/components/layout/DemoAccountControl.tsx`, `demo-account.css` | Fictional account switcher and confirmed demo reset |
| `src/app/App.tsx`, `src/components/layout/AppShell.tsx` | Open Slot and team detail routes, demo provider, active navigation, account and storage status |

The demo service stores a single, versioned snapshot under `squadforge.demo.recruitment.v1`. Role occupancy derives from member assignments, avoiding duplicated role state. Team creation occupies the first position with the leader and requires a role and skills for each remaining position. Acceptance updates membership and application status in the same storage write, while resolving competing pending applications for that role. Rejection retains the vacant role. Ownership, duplicate applications, existing membership, deadlines, event team-size limits and occupied-role checks are enforced in the service as well as the interface.

The department filter matches a team leader's department or the team's specified preference. Required skill and role filters match the same available position when both are selected. The sample events are fictional and have demonstration dates only; no external registration links have been added.

### Phase 3 demo walkthrough

1. Open `/open-slots` as Maya Thomas and select **Manage team** on Neural Nomads.
2. View Diya Paul's fictional profile and accept her UI/UX designer application. Observe the progress change from 2/4 (50%) to 3/4 (75%) and the competing application resolve.
3. Return to the board, apply for a role on Circuit Collective as Maya, and switch the demo account to Arjun Joseph using the top-right control.
4. Open Circuit Collective and reject Maya's application. Switch to Maya again to verify the updated status.
5. Create a team using the sample event choices or a custom project, enter required roles and skills, and publish. Switch to another fictional student to submit an application. Switch back to the leader to accept it and confirm the membership update.
6. Refresh to verify persistence. To restore the seed scenario, open the account switcher and select **Reset demo data**, then confirm.

### Executed checks

- `npm run build` completed TypeScript validation and production bundling successfully.
- 79 final Chromium browser assertions passed against the production bundle with zero runtime errors. Checked initial sample data, all six filters, combined skill/role filters, search, sorted listings, personal tabs, create-team field errors, linked event constraints, multiple required skills, application role selection, applicant profiles, application submission and decisions, role/member/progress updates up to 100%, duplicate and full-team UI restrictions, demo account switching, refresh persistence, reset confirmation, corrupt-storage recovery, unknown team handling and retained routes from prior phases.
- 17 separate recruitment service checks passed. They include unauthorized leader decisions, duplicate applications, self-application, already-filled and cross-team roles, full teams, invalid introductions, expired deadlines, stale identity, accepted/rejected application invariants, linked event size and deadline limits, invalid roles and malformed snapshots.
- Responsive verification covered desktop, laptop, tablet, 390px and 320px mobile board/detail widths, and mobile application and creation dialogs. No horizontal overflow was detected in the tested board/detail and dialog layouts.
- Captured desktop board and full listings, team details, accepted composition, student profile, application form, create-team and role-editor views, mobile board/detail/application, and account switcher screenshots in the review-artifact directory linked in the Phase 3 summary.

## 14. Phase 4 implementation and verification

| Files | Responsibility |
| --- | --- |
| `src/features/opportunities/OpportunitiesPage.tsx` | Opportunity category navigation, search, filters, sort, saved view, list and closing-soon panel |
| `src/features/opportunities/OpportunityDetailPage.tsx` | Event detail, eligibility, registration information and linked recruiting teams |
| `src/features/opportunities/OpportunityParts.tsx`, `opportunities.css` | Reusable event cards, bookmark controls, deadline badges, form-team actions and responsive styles |
| `src/types/recruitment.ts`, `src/data/demo/opportunitySeed.ts`, `dates.ts`, `seed.ts` | Extended opportunity metadata, nine fictional events, calendar calculations and version 2 seed |
| `src/data/demo/recruitment.ts`, `DemoProvider.tsx`, `opportunities.ts` | Bookmark transactions and validation, compatible snapshot migration, date/filter helpers and recruiting-team derivation |
| `src/features/open-slots/CreateTeamModal.tsx`, `OpenSlotsPage.tsx`, `TeamDetailPage.tsx`, `open-slots.css` | Prefilled team formation, exact opportunity-filtered recruiting listings and links back to event detail |
| `src/app/App.tsx` | Opportunities Hub and individual opportunity routes |

The registered demo storage key is retained for compatibility. Version 1 records are enriched with the Phase 4 metadata and additional fictional opportunities, then validated and persisted as version 2 using the existing transaction lock. This retains existing recruitment records, original linked event deadlines and active student identity. Saved opportunities are records keyed by student and opportunity, with idempotent writes, uniqueness validation and referential integrity. Resets restore the original nine opportunity records and six teams.

The Hub exposes five categories in addition to All Opportunities. Mode, team size, eligibility, event-date ranges and registration-deadline states combine with search and sorting. Unrestricted opportunities appear in department-filtered results. Team-size filters test the eligible size range. Date and deadline comparisons use calendar days. Fictional deadlines are explicitly identified, and an expired opportunity cannot be used for new recruitment.

The shared team creation form locks the selected opportunity when launched with Form a Team for This, preloads its deadline, and uses its permitted team-size range. The service stores the opportunity ID and canonical title, organiser, event type and mode. Recruiting counts use actual linked teams that still have unfilled roles and active recruitment. The count updates after team creation, refresh, and final-slot acceptance. Clicking a recruiting count opens Open Slot filtered by that opportunity ID and recruiting status.

### Phase 4 demo walkthrough

1. Open `/opportunities` and explore the category and date filters. Save Campus Build Challenge, switch to another demo student to see independent bookmarks, then return to Maya Thomas.
2. Open Campus Build Challenge, inspect its sample deadline and existing recruiting team, then select **Form a Team for This**.
3. Enter a team name, description and desired roles. The event information and deadline are already filled. Publish the team.
4. Open the linked opportunity through the new team details. The recruiting count increases from one to two, and the event-specific Open Slot listing contains both teams.
5. Switch to another fictional student and apply for an open position. Accept that student as the leader. When the team fills its final role, it disappears from the recruiting count and the recruiting-only board while remaining accessible in Open Slot.

### Executed checks

- `npm run build` passed TypeScript compilation and Vite production packaging.
- 85 Chromium browser assertions against the production bundle passed with zero runtime errors. Covered all categories, search fields, mode/size/eligibility/date/deadline filters, sorting, saved state across students and refreshes, event details, form prefill from cards/details/filtered Open Slot, closed registration, linked team creation, count updates, final-slot acceptance, mobile layouts, version 1 migration and reset.
- 16 opportunity service checks passed, covering idempotent and per-student bookmarks, duplicate/foreign-key validation, safe registration URL handling, date boundaries, expired-opportunity prevention, canonical prefill, count derivation and non-destructive migration.
- Reran the Phase 3 verification against the final Phase 4 code. All 79 recruitment browser assertions and 17 service checks passed, with zero runtime errors. The prior route assertion was updated to verify the newly implemented Opportunities Hub.
- Verified board and detail layouts on desktop, laptop, tablet, 390px mobile and 320px mobile. Tested mobile filter disclosure and the shared prefilled creation dialog, with no horizontal overflow detected.
- Captured the Hub, full listing, filtered and saved views, event detail, linked teams, prefilled team creation form, updated recruiting count, new Open Slot listing and mobile screenshots in the review-artifact directory linked in the Phase 4 summary.

## 15. Phase 5 implementation and verification

| Files | Responsibility |
| --- | --- |
| `src/features/ideas/IdeasPage.tsx` | Ideas board, search, category/skill/interest/type/status filters, sorting and personal views |
| `src/features/ideas/IdeaEditorModal.tsx` | Validated idea creation/editing, desired team size, collaborator preferences and tag selection |
| `src/features/ideas/IdeaDetailPage.tsx` | Idea details, creator management, interested-student review, individual interest status and linked team |
| `src/features/ideas/IdeaParts.tsx`, `ideas.css` | Reusable idea cards, badges, skill/interest tags, interest actions and responsive styling |
| `src/types/recruitment.ts`, `src/data/demo/ideaSeed.ts`, `seed.ts` | Idea and interest models, six fictional starter ideas and four existing interests |
| `src/data/demo/ideas.ts`, `recruitment.ts`, `DemoProvider.tsx` | Creator and student operations, unique interests, version 3 migration, atomic team formation and interest-to-membership consistency |
| `src/features/open-slots/CreateTeamModal.tsx`, `RecruitmentParts.tsx`, `TeamDetailPage.tsx`, `open-slots.css` | Shared idea-team creation path, interested-student assignment, reciprocal idea links and identification of teams originating from ideas |
| `src/app/App.tsx` | Ideas listing and individual idea routes |

The Ideas board supports project and hackathon ideas, required skills, topic interests, desired capacity, collaborator preferences, and participation mode. Students can express interest once, withdraw a pending interest and re-express using the same record. The creator can view the relevant fictional student profiles, edit or close an unformed idea, reopen it, decline an active interest and review history. Visitors can see the count and their own interest status.

The shared formation form prefills the idea title, description, kind, mode and desired size. The creator occupies the first position and can assign active interested students to the remaining positions, with initial role/skill suggestions from existing demo profiles. Each selected student occupies one unique role. Vacancies remain open for recruitment. Publishing forms one linked team, marks selected interests accepted, resolves remaining interested students, and updates the idea status and team memberships within the same persisted transaction. A student who later joins via an accepted Open Slot application has their existing interest status updated accordingly.

Version 3 retains the existing storage key and validates the new idea and interest records, unique student/idea pairs, one linked team per idea, creator ownership, and accepted-interest membership consistency. Both Phase 3 and Phase 4 snapshots upgrade in place. The upgrade retains existing students, active identity, opportunity fields and bookmarks, team roles, membership and application history.

### Phase 5 demo walkthrough

1. Open `/ideas` as Maya Thomas and select **Manage idea** on Campus Companion. Review Diya Paul and Neha Varghese's interested-student profiles.
2. Select **Form a Team**, assign those students to their compatible roles, and configure the remaining open position. Publish the team and observe three filled positions out of four.
3. Open the linked team's detail page and inspect its 75% completion, assigned members and remaining open role.
4. Switch to another fictional student, apply for the remaining open role, switch back to Maya and accept. Verify that the team and linked idea both show 100% completion.
5. Alternatively, post your own project or hackathon idea, switch to another fictional student, express interest, then switch back to the creator to review and form a team. Use the confirmed demo reset to restore the sample workspace after judging.

### Executed checks

- `npm run build` passed TypeScript compilation and Vite production packaging.
- 88 final Chromium browser assertions passed with zero runtime errors. Covered discovery filters, search and sorting, creator-only management, profile previews, duplicate interest prevention, withdrawal/re-expression, editing, closing/reopening, posting validation, multi-skill/topic selection, collaboration selection, role assignment, linked team membership and progress, remaining-slot applications, persistence, migration and reset.
- 17 dedicated idea service checks passed, including permissions, invalid drafts, interest uniqueness, withdrawal/decline, invalid and repeated formation, assigned-member consistency, Open Slot acceptance synchronization, malformed snapshot rejection and v1/v2 migration.
- Previous-phase regression checks passed against the final Phase 5 production bundle. All 85 Opportunities browser assertions and all 79 Open Slot browser assertions completed with zero runtime errors, plus 16 opportunity service and 17 recruitment service checks. Route and schema-version expectations were updated for Phase 5.
- Verified board and detail layouts on desktop, laptop, tablet, 390px mobile and 320px mobile. Mobile creation and team-formation dialogs fit their viewports. The narrow card title layout was adjusted and verified with an additional text-width and height assertion.
- Captured the ideas board, creator views, interested student profile, idea posting and formation dialogs, selected positions, linked team at 75% and 100% completion, filtered board, Open Slot and mobile screenshots in the Phase 5 review-artifact directory.

## 16. Phase 6 implementation and verification

The profile module introduces `/profile` for the active demo student, `/profile/new` for creating a fictional student identity and `/profile/:userId` for read-only viewing within the demo workspace. The profile editor includes academic details, bio, skills, roles, interests, availability and optional GitHub, LinkedIn and portfolio links. Students can add, edit and remove manual project entries, and the empty project state supports students who are just starting their first project.

Student identities and project records use the existing validated demo transactions. Profile changes update names, skills and preferences throughout Open Slot, Opportunities and Idea-to-Team. The version 4 schema adds optional profile link fields and owned project records. Earlier snapshots migrate in place, including v1, v2 and v3 data.

The GitHub tab loads up to six recently pushed public repositories through GitHub's REST API on demand. Cards display repository descriptions, available programming languages, last push, and the latest default-branch commit where available. The app caches successful responses for five minutes and can show previously cached repository information when a refresh fails. Invalid or missing usernames, empty repository lists, rate limits, network failure and partial metadata failure have dedicated handling. Manual projects remain available in the profile overview. Repository activity is contextual project information and does not establish individual contributions.

### Phase 6 demo walkthrough

1. Open `/profile` as a sample student and select **Edit profile** to change academic details, skills and collaboration preferences.
2. Select **View public profile** to inspect the profile as another student would see it. Profile links also appear on recruiting teams, applications and idea interest rows.
3. Use the demo account switcher to select **Create demo profile**. Create a fictional first-year student with skills or interests and leave projects and external links empty.
4. Add a manual project, edit its information and remove it if desired.
5. Enter a public GitHub username, choose the GitHub repositories tab and inspect available repository metadata. The optional GitHub field can be cleared at any time.

### Executed checks

- `npm run build` passed TypeScript compilation and Vite production packaging.
- 38 dedicated Chromium browser assertions passed with zero runtime errors. Coverage includes profile creation and editing, field validation, project CRUD, refresh persistence, public profile routing from all relevant features, independent opportunity team and leader click targets, mobile layouts at 390px and 320px and v3 migration.
- The live GitHub REST API returned six public repositories for the public `octocat` demonstration account, including repository names, languages and latest commit metadata. A separate live request confirmed graceful handling of a nonexistent username. These tests used an isolated demo workspace.
- 12 dedicated profile and GitHub service checks passed, including owner-only edits, optional project history, invalid input rejection, project ownership, schema migration, public repository parsing, cache reuse, stale fallback, empty results, rate limit and partial failures.
- 252 previous-phase browser assertions passed with zero runtime errors (88 Idea-to-Team, 85 Opportunities and 79 Open Slot). All 50 previous-phase service checks passed (17 idea, 16 opportunity and 17 recruitment).
- Screenshots captured the profile overview, editor, public profile, fresher empty state, manual project, live GitHub results, GitHub error and mobile profile/editor in the Phase 6 review-artifact directory.

## 17. Phase 7 implementation and verification

The matching service in `src/data/demo/matching.ts` computes scores from the current student profiles, team role requirements and linked opportunity or idea information. Required skill overlap contributes up to 60 points, a preferred role 20 points, shared interests up to 10 points and compatible recorded availability 10 points. The best eligible open role determines the recommendation. Complementary skills that are missing from the current roster resolve score ties, followed by skill points and stable name and identifier ordering. A candidate must have a matching skill or preferred role to be recommended. The participant's own teams, existing memberships, previous applications, closed recruiting windows and filled positions are excluded from personal suggestions. The team leader can see matching new candidates and pending applicants, with applicants scored against the position they applied for.

The shared matching components provide recommendations and a Best match sort in Open Slot, current profile match counts, individual role recommendations with prefilled applications, leader-side teammate recommendations and applicant score explanations. Active role and skill filters constrain recommended positions. The score breakdown displays the actual four factors and points. The rules use explicitly recorded tags and approximate schedule compatibility.

The team dashboard displays filled and vacant positions using membership assignments. The separate skills view compares each unique required role skill with every current member's declared skills and identifies the member or members providing it. This distinction allows the dashboard to show complete skill coverage while recruitment is still open, or missing skills when all positions are filled. The bars, missing-skill indicators, eligible suggestions, opportunity recruiting counts and idea-linked results recalculate from updated records.

Team leaders may remove a non-leader member after confirming the change. The validated demo transaction removes the membership, reopens its role and updates associated accepted application and idea-interest records with the removed status. Application history and existing duplicate-application protections remain effective. If a directly selected idea collaborator has no previous Open Slot application, they can later apply for an available position and have their idea interest restored upon acceptance. The version 4 demo records support the additional terminal status without a destructive migration.

### Phase 7 demo walkthrough

1. Open `/open-slots` as Maya Thomas. Review the personalized recommendations and expand **How this score is calculated** to inspect the weighted factors.
2. Open the Neural Nomads team, which shows two of four positions filled and five of seven required skills covered. Review the applicant scores and recommended teammates.
3. Accept Diya Paul's UI/UX designer application. The team updates to 75% staffed and 100% skill coverage.
4. Remove Diya from the member list after confirming. The team returns to 50% staffed and the two design skill gaps reappear. Refresh to check persistence.
5. Inspect an opportunity-linked team's recruiting count and an idea-linked team's skill coverage, role progress and collaborator status after a membership change.

### Executed checks

- Passed TypeScript compilation and the Vite production build with `npm run build`.
- 39 dedicated Chromium assertions passed with zero runtime errors, covering recommendations, score explanations, role-filter alignment, matching application prefill, profile edits, acceptance, leader-only removal, persistence, linked opportunity and idea updates, and mobile layouts down to 320px.
- 19 service checks passed, covering exact and partial matching, missing data, incompatible schedules, complementary skills, ranking stability, eligibility, live coverage, membership removal authorization, and synchronized application and idea-interest histories.
- All 62 previous-phase service checks passed against the Phase 7 code (12 profile, 17 idea, 16 opportunity and 17 recruitment checks).
- All 290 previous-phase browser assertions passed during Phase 7 regression testing with zero runtime errors (38 profiles and integration, 88 Idea-to-Team, 85 Opportunities and 79 Open Slot). The profile regression also retrieved six live public GitHub repositories and showed the expected recoverable error for a nonexistent public username.
- Screenshots captured the dashboard before acceptance, after acceptance and after removal, candidate recommendations, score explanation, opportunity and idea integration, and mobile layouts.

## 18. Phase 8 backend and authentication

The hosted SquadForge project was created under the existing SquadForge organization on the free plan in Mumbai (`ap-south-1`, project reference `jrwvyqjxooszndjvaisk`). The project's public endpoint is `https://jrwvyqjxooszndjvaisk.supabase.co`. The frontend uses `@supabase/supabase-js` with the project URL and publishable key in ignored `.env.local` configuration. The `.env.example` template documents the available settings. Local review defaults to demo mode, and `/auth` enters the live workspace. A configured deployment can default to live mode.

### Database migration history

- `supabase/migrations/20261218140934_squadforge_schema_and_rls.sql` creates 15 tables, a 29-entry skill catalog, foreign keys, constraints, indexes, verified-email RLS, private interest aggregates and the consistent workspace snapshot function.
- `supabase/migrations/20261218141605_squadforge_atomic_workspace_commands.sql` provides validated transactions for profiles, projects, bookmarks, teams, applications, member removal, ideas, interests and linked team creation. The acting user is derived from the verified Auth session. Client writes to the underlying tables are revoked.

The production-facing development database contains the skill catalog only. No demo students, teams, opportunities, ideas or other sample records were copied. Live workspace reads use RLS and refresh after mutations, focus, and periodic visible-tab checks. The local demo provider retains its original storage key. Auth state, workspace selection and notifications are scoped separately. The opportunity catalog is maintained by an authorized operator.

### Executed checks

- `npm run build` passed TypeScript compilation and Vite production packaging. The Supabase client is in a separate vendor chunk.
- The hosted Auth settings endpoint returned HTTP 200, email signup enabled and automatic email confirmation disabled.
- A rollback-only hosted PostgreSQL transaction passed verification of anonymous and unverified access denial, verified shared reads, private application/interest/bookmark visibility, direct client write denial, profile and project commands, opportunity bookmarks, team publication, applications, duplicate prevention, leader decisions, removal, idea publication/editing, interest management, linked formation, subsequent acceptance and snapshot structure.
- 29 final live Chromium browser assertions passed with zero runtime errors, using two temporary pre-confirmed identities. These tested real password login and logout, invalid login, profile onboarding, persistence after reload, shared team visibility, matching-role applications, leader-side acceptance, live membership and coverage updates, demo isolation and mobile authentication layout.
- Three unconfigured-workspace browser assertions confirmed that the live auth screen offers a demo fallback and the demo board and profiles function without credentials. All 39 Phase 7 browser regression assertions also passed against the final Phase 8 build with zero runtime errors.
- All 81 previous-phase service checks passed (19 matching, 12 profiles, 17 ideas, 16 opportunities and 17 recruitment).
- Security advisor reported zero findings. Performance advisor reported six informational unused-index observations in the new database. The indexes support foreign-key and expected query paths and are retained as the workspace grows.
- Temporary test accounts, test teams, profiles, applications and credentials were removed. A database query confirmed zero test accounts and zero workspace profile, team, application, idea and opportunity rows after cleanup.

### Initial email configuration blocker (resolved for development testing)

Verified email signup is required by the development access policy. Initially, custom SMTP, the local redirect URL and a real authorized inbox were unavailable. Attempts using reserved non-deliverable addresses were correctly rejected and no session was issued. The existing login and protected data flow was verified using temporary pre-confirmed identities. The follow-up below records the completed configuration and actual signup verification. For setup details, see `supabase/README.md`.

### SMTP verification follow-up (19 December)

The project owner reported that Resend SMTP and the local `/auth` redirect URL have been configured. The existing signup and redirect implementation was inspected. Both the development application and Supabase Auth settings endpoint returned HTTP 200, with email signup enabled and automatic confirmation disabled. A deliverable test recipient is still required to verify email delivery, the actual confirmation link and subsequent password login. The supplied `onboarding@resend.dev` address is a Resend example sender. The owner chose to use the email address associated with their Resend account and will provide it before the test signup. Phase 8 remains open.

The owner subsequently supplied a test recipient. A real registration through the SquadForge `/auth` form succeeded, the confirmation message appeared, and the hosted Auth database recorded a new account and confirmation dispatch. The unverified password login was rejected with `Email not confirmed`. All four signup browser assertions passed without runtime errors. The account remains unconfirmed pending the owner's verification-link action. The test password is retained temporarily in an ignored local environment file for the subsequent login test. Phase 8 remains open until the real redirect and verified login are tested.

The owner received the signup email and clicked the confirmation link, reporting navigation to the Create Your Student Profile page. Supabase confirmed the email was verified, and the Auth/edge log query found the verification request with the exact local `/auth` redirect. A fresh isolated Chromium browser successfully logged in using the verified account, loaded the live profile onboarding page, restored its session on refresh, and signed out with the session removed. Four further browser assertions passed with zero runtime errors. Together, the eight real signup and login browser assertions complete the outstanding Phase 8 verification. The test account contains no profile or collaboration records. No feature code was modified during this verification follow-up. Phase 9 has not begun.

### Approved authentication test cleanup (19 December)

The project owner approved completion of Phase 8 and authorized removal of the temporary verification account. Before deletion, database queries identified exactly one matching test identity with one identity record and one session, and confirmed zero associated profiles, projects, teams, memberships, applications, ideas, interests or bookmarks. The exact test Auth user was deleted in a guarded transaction. Independent follow-up queries confirmed zero remaining test Auth users, identities, sessions, refresh tokens and application records associated with that identity. The temporary local verification credential file was removed, earlier test credentials were already absent, and no temporary authentication browser profile directories remained. All 15 application tables, their RLS settings and row counts, the 29 skill-catalog records, and both hosted migrations were unchanged. Both local migration files and the configured project environment files remain present. Verification evidence and service audit logs were retained. No application code was modified. Phase 9 is awaiting explicit approval.

## 19. Phase 9 implementation and verification

The owner approved the Testing and Stability audit from the original roadmap. The audit covered application routes, primary controls, form validation, search and filtering, recruitment, duplicate applications, acceptance and rejection, role and skill updates, matching, GitHub failures, responsive layouts, empty and error states, and persistence after browser refresh. The existing stack, feature designs and database migrations were preserved.

### Verified defects and fixes

| Reproduced defect | Repair and verified outcome | Files |
| --- | --- | --- |
| An expired email verification callback reached the authentication screen without explaining the failure. | The authentication page handles failure parameters in the callback URL and displays actionable feedback. The simulated expired link displayed the expected error during the retest. | `src/features/auth/AuthPage.tsx` |
| A corrupt GitHub session cache containing an invalid timestamp and warning value produced an uncaught `RangeError` and interrupted the profile view. | Cache reads now reject invalid timestamps and warning types and recover through the existing network-loading path. The corrupt-cache retest completed with zero runtime errors. | `src/lib/github.ts` |
| The live workspace breadcrumb opened the demo component preview, and its direct URL was accessible within live mode. | The live breadcrumb opens Open Slot and the live route redirects direct gallery requests there. Both authenticated navigation checks passed, and demo gallery access was exercised in the existing demo tests. | `src/components/layout/AppShell.tsx`, `src/app/App.tsx` |

### Executed test results

All counts below refer to assertions actually executed. The initial edge-case failures are recorded above. The first no-credentials browser assertion ran before rendering completed and passed after the harness waited for the UI. An initial live test was interrupted by a production rebuild, then passed after the finished build was served. These harness interruptions were excluded from passing totals.

| Test suite | Result | Coverage |
| --- | ---: | --- |
| Final TypeScript check and Vite production build | Passed | Compilation, bundling and production artifacts |
| Shared components and navigation | 27 passed | Desktop and mobile shell, modal controls, component gallery, responsive behavior |
| Landing page and routes | 57 passed | Navigation, calls to action, mobile menus, deep links and unknown routes |
| Open Slot | 79 passed | Search, filters, applications, duplicate prevention, acceptance, rejection, role status, creation, refresh and responsive layouts |
| Opportunities | 85 passed | Search, categories, mode, date/deadline filters, bookmarks, linked team formation, recruiting counts, empty states and refresh |
| Idea-to-Team | 88 passed | Idea editing and publication, filters, interest, collaborator assignment, linked team formation, migration, persistence and responsive layouts |
| Profiles and GitHub | 26 passed | Validation, optional projects, editing, real GitHub public repositories, languages and recent activity, persistence and mobile forms |
| Profile visibility | 9 passed | Linked profiles, missing or cleared GitHub username and small-screen layout |
| Opportunity links | 3 passed | Team and leader profile links, 320px layout |
| Matching and team dashboard | 39 passed | Recommendation scores and explanations, role filters, membership, missing skills, removal and linked record updates |
| Missing Supabase configuration | 3 passed | Explicit demo fallback and independent demo functionality |
| Targeted edge cases | 9 passed | Empty signup form, expired verification callback, simulated GitHub rate limit/empty result/offline fallback, corrupted cache recovery and navigation |
| Authenticated browser workflow | 33 passed | Invalid and valid login, profile onboarding, live opportunity bookmark and linked team, matching application, acceptance, refreshed data, gallery redirect, demo isolation and logout |
| Controlled live connection failure | 7 passed | Loading failure, explicit recovery with retry, preservation of live mode, mobile layout and logout |
| Domain service regressions | 81 passed | Recruitment 17, opportunities 16, ideas 17, profiles/GitHub 12, matching 19. All rerun after the fixes. |
| Authenticated API and concurrency | 19 passed | Anonymous restrictions, verified login, shared profiles, simultaneous duplicate applications and acceptance, private application/interest visibility, unauthorized writes, member removal and linked idea formation |
| Hosted rollback-only SQL regression | Passed | Verified and unverified access, RLS, private and shared records, profiles/projects, bookmarks, recruitment, role updates, ideas and snapshot |

The 465 successful browser assertions reported zero uncaught runtime errors in the completed suites. The browser edge checks used controlled responses for reproducible external API failures; the separate live GitHub profile test retrieved six actual public repositories and confirmed languages and recent commits. The 19 authenticated API assertions used three isolated verified fixture accounts. The hosted SQL audit rolled back its transaction. The actual Resend delivery and verification click were independently completed in Phase 8. Phase 9 exercised signup form validation, expired-link handling, verified sign-in, session restoration and sign-out, with no additional email sent.

### Database preservation and cleanup

Before cleanup, the hosted fixture query identified three temporary users, three temporary teams, one temporary idea and one temporary opportunity, with no external member, application, interest, team or bookmark references. A guarded transaction deleted only these temporary fixture records and their associated data. An independent query confirmed zero fixture users, identities, sessions, refresh tokens, profiles, teams, ideas and opportunities. The separate table audit matched the initial row counts exactly, including the 29 skill-catalog records and zero rows in the other 14 application tables. All 15 tables retained RLS. Both hosted migrations matched the initial versions and names and both local migration files remain present. Supabase's security advisor reported zero findings. The temporary local test credential file was removed, the configured environment file remains, and no temporary SquadForge browser profile directories were found.

### Remaining limitations

- Existing Phase 8 development email policy and SMTP limitations remain, including the previously verified authorized inbox and untested delivery to arbitrary recipients.
- GitHub public API availability and unauthenticated rate limits remain external dependencies. The existing stale-cache and manual-project fallback paths were exercised.
- Demo cross-tab write serialization depends on Web Locks support. Matching availability is based on declared schedules.
- Responsive checks were performed in Chromium at desktop and mobile viewport sizes down to 320px. Native-device and cross-browser testing was outside the executed test environment.
- Phase 10 deployment and GitHub work were pending owner approval at the end of Phase 9.

## 20. Phase 10 deployment and GitHub

The owner approved the original roadmap's final deployment phase. The application source and the two existing migrations have been preserved. Local release preparation added `README.md` with setup, deployment, demo instructions and limitations; `vercel.json` with the Vite framework, locked dependency installation, build command, `dist` output and React Router SPA rewrite; and `.vercel/` to `.gitignore`. The existing placeholder `.env.example` and Supabase setup documentation were reviewed. A local Git repository was initialized on `main`.

### Executed local release checks

| Check | Result |
| --- | --- |
| `npm ci --no-audit --no-fund` | Passed, 98 packages installed from the lockfile |
| `npm run typecheck` | Passed |
| `npm run build` | Passed using a process-local `VITE_SQUADFORGE_DEFAULT_MODE=live` override; 1,689 modules transformed and `dist/index.html` generated |
| Local environment validation | Expected existing Supabase API URL, publishable-key format and recognized default mode confirmed; only the three expected `VITE_` variables were present |
| Supabase Auth settings endpoint | HTTP 200, email enabled and email confirmation required |
| Secret and ignore review | Candidate files contained no matching credential values or tested secret patterns; `.env.example` was the sole environment file eligible for version control; local credentials, build output, dependencies, TypeScript cache and Vercel metadata were excluded |
| Hosted database read-only audit | 15 tables retained RLS, the 29 skill catalog rows and all other application row counts matched Phase 9, and the two applied migration versions were unchanged |

The local environment file was hash-checked before and after the build and remained identical. No Supabase rows, authentication settings or migrations were modified during this stage. No temporary production test accounts or records were created.

### GitHub publication and Vercel import

Git Credential Manager browser authentication succeeded; GitHub's authenticated user endpoint verified `LocoCocoPoko`. A private, empty `LocoCocoPoko/SquadForge` GitHub repository was created, and the reviewed initial commit `c9c0f06ed3423cbf9a3d91555f76098ea2556949` was pushed. A remote SHA check matched the local commit exactly. The owner confirmed that the repository should remain private.

Vercel's signed-in Hobby dashboard recognized the new GitHub repository. The reviewed repository import form was opened with the Vite preset, repository root, `squadforge` project name and existing `vercel.json` deployment settings. The three validated production environment variables were imported from an ignored local file, including live workspace mode. The deployment submission returned an error saying the repository could not be found or accessed. Existing private repository visibility was retained and no database changes were made. The Vercel GitHub App must be granted access to SquadForge before retrying. A production project URL has not been verified.

After the owner granted repository access, the existing Vercel import form still contained all three correct environment settings for Production and Preview. A retry returned the same repository-access error. GitHub's installed Vercel App settings independently confirmed `LocoCocoPoko/SquadForge` was selected, but also showed an outstanding app permissions update requesting Actions read access and Workflows read/write access. The permission review page was opened for the owner to review and authorize. No additional project, repository, deployment or database record was created. Hosted verification remains pending.

The owner subsequently accepted the requested GitHub App permission update. Retrying the original Vercel import still returned the repository-access error. Vercel's standard New Project repository selector was then inspected without creating a project. It offered a GitHub provider connection instead of an authorized repository list. Selecting GitHub opened the Vercel **Verify to Connect** identity dialog, which requires the owner to request and enter an emailed six-digit code before connecting GitHub. The dialog was left open for manual verification. The original import form and its three environment variables remain available in the other Vercel tab.

### Production deployment and hosted checks

After the owner completed identity verification, Vercel's authentication settings showed the connected GitHub account. The refreshed repository selector listed the existing private SquadForge repository and its `main` branch. The authorized import created the single `squadforge` Vercel project on the Hobby plan, using the Vite configuration committed in `vercel.json`. Vercel reported **Deployed to Production** after a successful 24-second build. The verified production alias is `https://squadforge-rosy.vercel.app/`. The corresponding deployment inspection page is `https://vercel.com/steve-jacobs-projects/squadforge/4NLFPrmDZoEfnT9LmfcGETtGBLuq`.

The three required environment-variable names and their Production/Preview scope were verified in the import form. The hosted JavaScript bundle was subsequently compared privately against the configured project and publishable key, and the email-based signup form was confirmed to use the live backend. No credential values were committed. The temporary environment import file was deleted after deployment. Supabase Auth's Site URL was saved as the production origin, and the exact hosted `/auth` callback was added to the redirect allowlist. The original local development callback remained present. No application tables, migration definitions or existing data were changed by these deployment settings.

| Executed hosted check | Result |
| --- | ---: |
| Public SPA HTTP routes | 8 passed (HTTP 200 and application shell) |
| Actual hosted configuration and anonymous access | 7 passed (correct public client, email verification required, unauthorized direct profile and snapshot access denied) |
| Hosted shared components and responsive shell | 27 passed |
| Hosted landing and navigation | 57 passed |
| Hosted demo Open Slot | 79 passed |
| Hosted demo Opportunities | 85 passed |
| Hosted demo Idea-to-Team | 88 passed |
| Hosted demo profiles and GitHub integration | 26 passed (six actual public repositories retrieved) |
| Hosted profile visibility | 9 passed |
| Hosted opportunity-link navigation | 3 passed |
| Hosted demo matching and dashboard | 39 passed |
| Actual hosted auth-to-demo entry | 9 passed (one per isolated browser suite) |
| Hosted real SMTP signup | 4 passed (registration, verification dispatch, retained unconfirmed state, unverified sign-in rejection) |

The successful browser suites reported zero uncaught runtime errors. Responsive layouts, refresh persistence in the isolated demo, role and acceptance/rejection workflows, idea formation, and GitHub API data were exercised on the actual production URL. The initial hosted signup harness still pointed to the old local server; correcting it to the production URL yielded the four successful hosted signup checks. The signup used the owner's previously authorized development inbox and the database independently confirmed a new temporary identity with confirmation dispatched. The owner subsequently clicked the hosted signup verification link. Supabase confirmed the exact temporary account was verified, and its edge logs contained a verification request with the deployed domain. A fresh browser then logged in using the verified account and reached actual student profile onboarding.

### Authenticated production workflow tests

| Executed check | Result |
| --- | ---: |
| Hosted email confirmation and redirect | Verified in Auth records and edge logs |
| Live recruitment and opportunity integration | 34 browser assertions passed (verified login, onboarding, profile, bookmark, event-linked team, second account application and matching, acceptance, skill coverage, refresh, logout and demo/live isolation) |
| Authenticated GitHub and Idea-to-Team | 24 browser assertions passed (profile edit and refresh, six real public repositories with language/activity, idea publication, second-account interest, creator review, collaborator formation and linked team persistence) |
| Selected collaborator, removal and rejection retest | 22 browser assertions passed (correct selected badge, membership and vacancy, mobile dashboard, removal, updated idea interest, reopened-role matching, application and rejection persistence) |
| Live API persistence and access control | 17 checks passed (separate authenticated identities and data visibility, private bookmarks, accepted applications, duplicate prevention, direct-write denial, creator-only edits, linked team membership and anonymous access denial) |

The initial live Idea-to-Team test stopped at an incorrect test expectation that the accepted interest badge read `Accepted`. The actual implemented label is `Selected`; the hosted database already showed the accepted status and two linked team members. The targeted browser retest used the expected label and passed, then exercised member removal and application rejection. No application code changes were necessary. The completed browser suites reported no uncaught runtime errors. Across Phase 10, 506 browser assertions passed, including nine hosted demo-entry assertions, four signup assertions and the authenticated workflow checks. The eight public HTTP route checks, seven deployed configuration/anonymous-access checks and 17 authenticated API checks also passed.

### Temporary record cleanup and integrity verification

Two temporary users and profiles (one real signup and one pre-confirmed applicant), two temporary teams, one temporary idea, one temporary catalog opportunity and two applications were used for the production workflows. Before cleanup, the database independently confirmed that no non-test users, members, applications, ideas, interests, teams or bookmarks were linked to these fixtures in either direction. A guarded transaction removed only the exact temporary records and their associated rows. An independent post-cleanup audit returned zero fixture users, identity records, sessions, refresh tokens, profiles, teams, ideas or opportunities. The before/after table and RLS audit matched exactly: all 15 tables retain RLS, 29 skills remain, and the other 14 tables returned to their pre-test row counts. Both migration versions and names match the original baseline, and Supabase's security advisor reported zero findings. The locally ignored temporary signup credentials and environment import file were removed. The original configured `.env.local` remains present.

### Completion and remaining limitations

- The GitHub App permission update, Vercel identity verification, repository publication, production deployment and Supabase Auth URL configuration have been completed and verified.
- The deployed prototype retains the approved verified-email development policy. Broad email delivery to arbitrary recipients and a campus-specific enrollment policy require separate confirmation before general campus rollout.
- GitHub requests remain subject to public API limits, GitHub and Supabase/Vercel availability, and the existing demo browser storage and Web Locks limitations. Hosted responsive verification used Chromium desktop and mobile viewport sizes down to 320px.
- The original ten-phase roadmap is complete for the deployed hackathon prototype. No further phase has been started.

**GitHub repository URL** — https://github.com/LocoCocoPoko/SquadForge (private, verified).  
**Hosted application URL** — https://squadforge-rosy.vercel.app/ (verified production deployment).  
**Hosted verification** — Public routes, deployment configuration, actual signup and hosted email redirect, authenticated feature workflows, live database persistence, access control, demo isolation, mobile layouts and temporary fixture cleanup verified.

## 21. Complete UI/UX visual refinement

This follow-up refines the existing application on `ui-redesign` from the earlier deployed UI commit `807cade`. The original `main` checkpoint remains `ecb5258`. The frontend uses a warm neutral canvas, forest-green workspace navigation and primary actions, Space Grotesk headings, Inter body text and JetBrains Mono technical metadata.

- Reworked the landing page hierarchy, product preview, workflow steps and feature navigation.
- Consolidated Opportunities, Open Slot and Idea-to-Team listings into structured, responsive rows, with clearer deadline, vacancy and collaboration states.
- Refined opportunity, idea and team detail pages, profile editing, public profiles, repositories, matching explanations, role composition and missing-skill visualizations.
- Standardized field, dropdown, button, modal, focus, loading, alert and empty-state treatments. Native role selections, reduced-motion scrolling, and keyboard, wheel and touch scrolling remain functional.
- Refined the sign-in and registration presentation and corrected an observed heading-contrast defect. The existing authentication handlers, routes, matching rules, persistence services, Supabase configuration, migrations and RLS policies were preserved.

### Actual regression results

| Executed check | Result |
| --- | ---: |
| TypeScript and production build | Passed |
| Open Slot recruitment and applications | 79 passed |
| Opportunities, bookmarks and recruitment links | 85 passed |
| Idea-to-Team, collaboration and linked team formation | 88 passed |
| Profile editing, public profiles and GitHub integration | 26 passed (6 actual public repositories retrieved) |
| Matching and team dashboard | 39 passed |
| Opportunity/profile link routing | 3 passed |
| Profile visibility and missing GitHub username | 9 passed |
| Editable role dropdown and validation | 43 passed |
| Final visual, route and responsive checks | 64 passed |
| Smooth navigation and reduced motion | 48 passed |
| Invisible scrollbar and desktop/mobile input | 29 passed |
| Verified-account Supabase browser workflows | 59 passed |

The completed Chromium suites passed 572 browser assertions, with zero uncaught runtime errors. Desktop, tablet and mobile views including 320px widths were checked. Test-harness issues caused by an obsolete role-input selector and browser debugging-port mismatch were corrected and rerun. The final visual suite specifically verified the sign-in panel contrast and registration field requirements.

The live-data browser suite used the existing Supabase connection with two temporary verified identities and a temporary event. It exercised anonymous catalog access, real password authentication, onboarding, profile persistence, bookmarks, team and application publication, acceptance, matching, idea publication, interest and linked team formation across separate accounts. All temporary accounts, sessions, profiles, teams, ideas, the event and associated bookmarks were removed after sign-out. Independent before/after audits confirmed identical row counts in all 15 application tables, all three existing migrations, and the original 15 RLS policies. The temporary ignored test credentials were removed.

Registration form requirements and invalid login handling were tested again. A fresh SMTP confirmation email was unnecessary for this visual-only refinement; actual delivery and confirmation were verified in the original authentication and deployment phases. Native Safari and Firefox devices were outside the executed Chromium test environment.

Vercel promoted UI refinement commit `1d851a9` to [production](https://squadforge-rosy.vercel.app/) using the existing production environment (deployment `5areE9Fii4CnF9v3NBKAz9ccZWes`). The public landing page served the new release title, and direct requests to `/opportunities`, `/auth`, `/open-slots`, `/ideas` and `/profile` all returned HTTP 200. The original Git checkpoint remains available for rollback.
