# SquadForge Supabase setup

The Phase 8 development project is [SquadForge](https://supabase.com/dashboard/project/jrwvyqjxooszndjvaisk) in Mumbai (`ap-south-1`). The project was created in the SquadForge organization. The frontend uses the official Supabase JavaScript client and the public project URL and publishable key from local environment variables.

## Environment and workspace selection

Copy `.env.example` to `.env.local` when configuring a new checkout. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the project's API settings. Use only the publishable key. Local development currently defaults to demo mode to preserve earlier review workflows. `VITE_SQUADFORGE_DEFAULT_MODE=live` chooses the authenticated workspace by default when the connection is configured. The `/auth` route enters the authenticated workspace. The explicit demo action enters the separate local demo workspace. Missing or invalid configuration leaves demo mode available.

## Applied migrations

1. `migrations/20261218140934_squadforge_schema_and_rls.sql` creates 15 relational tables, a 29-entry skill catalog, UUID identifiers, relational foreign keys, composite and unique constraints, indexes, verified-email RLS and the read snapshot function.
2. `migrations/20261218141605_squadforge_atomic_workspace_commands.sql` creates transactional operations for profile and project management, opportunity bookmarks, team creation, applications, decisions, removal, idea lifecycle, interests and idea-linked team formation. The private implementation checks the authenticated identity and edit ownership before each operation.

Both migration versions were applied to the hosted development database and confirmed in its migration history. The application schema starts with empty workspaces. Only the skill catalog is seeded. Real opportunities are curated by an authorized database operator.

## Auth and access

Email/password authentication and email confirmation are enabled. During development, verified non-anonymous email identities can view shared profiles, projects, opportunities, teams and ideas. Bookmarks are visible to their owner. Application introductions and individual idea interest records are visible to the applicant or interested student and the responsible team leader or idea creator. Shared interest counts are aggregated without disclosing individual records. Direct client inserts, updates and deletes are revoked. The public command function uses the current auth identity to invoke restricted transactional writes.

## Email delivery and redirects

Resend custom SMTP and the exact redirect URL `http://127.0.0.1:5173/auth` are configured. The real signup test verified email delivery to an authorized development inbox, the confirmation redirect, and password login after email confirmation. Delivery to arbitrary recipients has not been verified. Configure an appropriate verified sender domain for broader email delivery, and add the intended hosted URL before deployment. Enter provider credentials in the Supabase dashboard.

References: [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) and [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).

## Verification

The database test executed rollback-only temporary users and opportunity records to verify RLS and all command paths. A separate browser verification used two temporary pre-confirmed test identities to test real password login/logout, onboarding, cross-account visibility, recruitment, acceptance and demo separation. Those temporary identities and records were removed. The final signup test used an authorized development inbox and verified signup, email delivery, pre-confirmation login denial, actual confirmation and redirect, verified login, session persistence and logout. All eight browser assertions passed without runtime errors. Phase 8 is complete for the configured development environment.
