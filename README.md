# SquadForge

**Find Your Team. Forge Your Future.**

SquadForge is a campus team formation and collaboration platform for students at Rajagiri School of Engineering & Technology (RSET). It supports recruitment for hackathons, competitions and projects.

- **Hosted prototype:** [SquadForge](https://squadforge-rosy.vercel.app/)
- **Source repository:** [LocoCocoPoko/SquadForge](https://github.com/LocoCocoPoko/SquadForge) (private)
- **Verification and release status:** [PROJECT_STATUS.md](PROJECT_STATUS.md)

## Features

- **Open Slot** — publish teams with vacant roles, search by skills and preferences, apply, review applicants and manage members.
- **Opportunities** — discover events, filter and bookmark listings, and create teams linked to an opportunity.
- **Idea-to-Team** — share ideas, express interest and form teams with selected collaborators.
- **Student profiles** — edit academic details, skills, roles, interests and availability. Projects and professional links are optional.
- **GitHub integration** — view public repositories, programming languages and recent activity with cached and error states.
- **Matching and team dashboard** — rule-based recommendations, role progress and missing-skills coverage.
- **Authentication and demo** — verified email sign-in for the shared workspace, with an independent fictional demo workspace.

## Technology stack

- React, TypeScript, Vite, Tailwind CSS, React Router and Lucide React.
- Supabase Authentication, PostgreSQL, Row Level Security and the Supabase JavaScript client.
- GitHub public REST API for profile repository information.
- Vercel for frontend hosting and GitHub for source control.

## Local development

Install Node.js (22.x was used for development) and npm, then run the following commands in the project folder.

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:5173/`. Without backend configuration, the application opens in demo mode.

```sh
npm run typecheck
npm run build
npm run preview
```

The production bundle is generated in `dist/`. Vite preview serves the built application locally, normally on port 4173.

## Configure Supabase

Copy `.env.example` to `.env.local` and set the following values for live mode.

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | The existing project's HTTPS API URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The project's browser-safe publishable key |
| `VITE_SQUADFORGE_DEFAULT_MODE` | `live` for authenticated mode, or `demo` for the local sample workspace |

All `VITE_` values are included in the browser bundle. Keep `.env.local`, service-role keys, database passwords, SMTP credentials and other secrets outside Git. The committed `.env.example` contains blank placeholders.

The existing SquadForge database already has both migrations in `supabase/migrations/` applied. Preserve that database and its data. For a separate, empty development project, apply the migrations in filename order. See [Supabase setup](supabase/README.md) for schema, permissions, authentication and email configuration.

## Deploy on Vercel

1. Create or connect the GitHub repository and push the project source, lockfile, documentation, placeholder environment template and migrations.
2. Import the repository into Vercel. Use the Vite framework preset and repository root. `vercel.json` specifies `npm ci` to install dependencies, `npm run build` to build, `dist` as the output directory and the SPA rewrite for React Router routes.
3. Configure the three environment variables listed above in the Vercel project settings. Set the production workspace mode to `live`. Use the existing SquadForge Supabase project's publishable key and API URL.
4. Deploy and obtain the production HTTPS URL from Vercel.
5. In Supabase Authentication URL Configuration, set the Site URL to the production origin and add the exact production `/auth` URL to the permitted redirects. Retain the local development redirect. Verify SMTP delivery using an authorized test inbox and complete the email confirmation from the hosted application.
6. Verify the deployed pages, direct links and refresh, authenticating and signing out, cross-account recruitment and idea workflows, database persistence, and the independent demo workspace. Remove temporary test records after verification.

Official references: [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) and [Supabase Auth redirects](https://supabase.com/docs/guides/auth/redirect-urls).

## Demonstration

The demo uses fictional students and sample records in browser storage. Open `/auth` and choose **Try demo workspace** (or **Open demo workspace** when Supabase is unavailable). No credentials are needed.

1. Open **Open Slot** as Maya Thomas and review matching teams and available roles.
2. Open Neural Nomads and inspect required skills, applicants and team progress. Accept a pending applicant and observe the role and skill coverage changes.
3. Use **Switch demo account** to experience the applicant perspective and browse open roles.
4. Open **Opportunities**, bookmark an event and form a team from it. See the linked team in Open Slot.
5. Open **Ideas**, explore project interests and form a team with selected students.
6. Open **My Profile** to edit skills and optional projects, and inspect GitHub repository information.

The demo account switcher offers **Reset demo data** with confirmation. This restores only the fictional browser workspace. A configured demo also offers **Sign in to live workspace**.

## Known limitations

- The live opportunity catalog is curated by an authorized database operator. Demo opportunities are fictional.
- Public GitHub requests are subject to external availability and rate limits. Cached results and manual projects remain available.
- Availability matching uses declared schedules and transparent rules.
- Demo cross-tab write serialization depends on Web Locks support in the browser.
- SMTP was verified with the authorized development inbox. Broader email delivery and the final production enrollment policy require confirmation.
- Phase 9 responsive verification used Chromium desktop and mobile viewport sizes down to 320px. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for executed tests and deployment status.
