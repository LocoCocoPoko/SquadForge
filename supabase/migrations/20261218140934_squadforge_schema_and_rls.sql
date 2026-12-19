-- SquadForge: relational workspace schema and verified-user access.
-- Catalog values are application metadata. No fictional workspace records are seeded.
create schema if not exists squadforge_private;
revoke all on schema squadforge_private from public, anon, authenticated;
grant usage on schema squadforge_private to authenticated;

create table public.skills (
  name text primary key,
  category text not null check (category in ('frontend','backend','design','database','other'))
);
insert into public.skills(name,category) values
 ('React','frontend'),('TypeScript','frontend'),('JavaScript','frontend'),('HTML & CSS','frontend'),
 ('Node.js','backend'),('Python','backend'),('Java','backend'),('C/C++','other'),('Git','other'),
 ('Figma','design'),('UI/UX Design','design'),('Illustration','design'),('PostgreSQL','database'),('SQL','database'),('Supabase','database'),
 ('Arduino','other'),('Embedded Systems','other'),('Circuit Design','other'),('CAD','other'),('Data Analysis','other'),
 ('Machine Learning','other'),('Research','other'),('Project Management','other'),('Communication','other'),('Presentation','other'),
 ('Teamwork','other'),('Problem solving','other'),('Leadership','other'),('Writing','other');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  department text not null check (department in ('CSE','IT','ECE','EEE','ME','CE')),
  year smallint not null check (year between 1 and 4),
  bio text not null default '' check (length(bio) <= 500),
  preferred_roles text[] not null default '{}' check (preferred_roles <@ array['Frontend developer','Backend developer','UI/UX designer','Database developer','Hardware engineer','Data analyst','Researcher','Product designer','Project coordinator','Presenter']::text[] and array_position(preferred_roles,null) is null),
  interests text[] not null default '{}' check (interests <@ array['Accessibility','Campus innovation','Data','Design','Education','Energy','Embedded systems','Entrepreneurship','IoT','Open source','Prototyping','Research','Sustainability','Web development']::text[] and array_position(interests,null) is null),
  availability text not null default '' check (length(availability) <= 100),
  github_username text check (github_username ~ '^[a-z0-9]([a-z0-9]|-[a-z0-9]){0,38}$' and length(github_username)<=39),
  linkedin_url text check (linkedin_url ~ '^https://([a-zA-Z0-9-]+\.)*linkedin\.com/(in|pub)/[a-zA-Z0-9_%.-]+(/[^[:space:]]*)?([?#][^[:space:]]*)?$'),
  portfolio_url text check (portfolio_url ~ '^https?://[^/@[:space:]]+\.[^/@[:space:]]+([/?#][^[:space:]]*)?$'),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.profile_skills (
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill text not null references public.skills(name), primary key(user_id,skill)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 80),
  description text not null default '' check (length(description)<=500),
  technologies text[] not null default '{}' check (cardinality(technologies)<=12 and array_position(technologies,null) is null),
  repository_url text check (repository_url ~ '^https?://[^/@[:space:]]+\.[^/@[:space:]]+([/?#][^[:space:]]*)?$'),
  project_url text check (project_url ~ '^https?://[^/@[:space:]]+\.[^/@[:space:]]+([/?#][^[:space:]]*)?$'),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.opportunities (
  id uuid primary key default gen_random_uuid(), title text not null check (length(btrim(title)) between 1 and 100),
  organiser text not null, description text not null, event_type text not null check (event_type in ('Hackathon','Competition','Project','Workshop','Other')),
  mode text not null check (mode in ('Online','Offline','Hybrid')),
  min_size smallint not null check (min_size between 2 and 8), max_size smallint not null check (max_size between min_size and 8),
  deadline date, event_date date, location text, eligibility text[] not null default '{}' check (eligibility <@ array['CSE','IT','ECE','EEE','ME','CE']::text[] and array_position(eligibility,null) is null),
  registration_url text check (registration_url ~ '^https?://[^/@[:space:]]+\.[^/@[:space:]]+([/?#][^[:space:]]*)?$'),
  created_at timestamptz not null default now()
);
create table public.opportunity_skills (opportunity_id uuid not null references public.opportunities(id) on delete cascade, skill text not null references public.skills(name), primary key(opportunity_id,skill));
create table public.saved_opportunities (user_id uuid not null references public.profiles(id) on delete cascade, opportunity_id uuid not null references public.opportunities(id) on delete cascade, saved_at timestamptz not null default now(), primary key(user_id,opportunity_id));

create table public.ideas (
  id uuid primary key default gen_random_uuid(), creator_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 80), description text not null check (length(btrim(description)) between 1 and 500),
  category text not null check (category in ('Web & Apps','AI & Data','Hardware & IoT','Design','Sustainability','Campus & Community','Research','Other')),
  kind text not null check (kind in ('Project','Hackathon')), mode text not null check (mode in ('Online','Offline','Hybrid')),
  interests text[] not null check (cardinality(interests)>0 and interests <@ array['Accessibility','Campus innovation','Data','Design','Education','Energy','Embedded systems','Entrepreneurship','IoT','Open source','Prototyping','Research','Sustainability','Web development']::text[] and array_position(interests,null) is null),
  collaborators text not null check (length(btrim(collaborators)) between 1 and 200), desired_team_size smallint not null check (desired_team_size between 2 and 8),
  status text not null default 'open' check (status in ('open','closed','formed')), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.idea_skills (idea_id uuid not null references public.ideas(id) on delete cascade, skill text not null references public.skills(name), primary key(idea_id,skill));
create table public.idea_interests (
 id uuid primary key default gen_random_uuid(), idea_id uuid not null references public.ideas(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
 status text not null default 'interested' check (status in ('interested','accepted','declined','withdrawn','removed')), resolution text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(idea_id,user_id)
);
create table public.teams (
 id uuid primary key default gen_random_uuid(), name text not null check (length(btrim(name)) between 1 and 70), description text not null check (length(btrim(description)) between 1 and 500),
 leader_id uuid not null references public.profiles(id), opportunity_id uuid references public.opportunities(id), idea_id uuid unique references public.ideas(id),
 event_title text not null check (length(btrim(event_title)) between 1 and 100), organiser text not null default '',
 event_type text not null check (event_type in ('Hackathon','Competition','Project','Workshop','Other')),
 mode text not null check (mode in ('Online','Offline','Hybrid')),
 preferred_department text not null check (preferred_department in ('Any department','CSE','IT','ECE','EEE','ME','CE')),
 maximum_size smallint not null check (maximum_size between 2 and 8), deadline date, created_at timestamptz not null default now(),
 check (opportunity_id is null or idea_id is null)
);
create table public.team_roles (
 id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams(id) on delete cascade,
 name text not null check (length(btrim(name)) between 1 and 60), position smallint not null check (position between 1 and 8),
 unique(team_id,id), unique(team_id,position)
);
create table public.team_role_skills (role_id uuid not null references public.team_roles(id) on delete cascade, skill text not null references public.skills(name), primary key(role_id,skill));
create table public.team_members (
 team_id uuid not null references public.teams(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
 role_id uuid not null unique, joined_at timestamptz not null default now(), primary key(team_id,user_id),
 foreign key(team_id,role_id) references public.team_roles(team_id,id) on delete cascade
);
create table public.applications (
 id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams(id) on delete cascade, applicant_id uuid not null references public.profiles(id) on delete cascade,
 role_id uuid not null, introduction text not null default '' check (length(introduction)<=500),
 status text not null default 'pending' check (status in ('pending','accepted','rejected','removed')), resolution text, created_at timestamptz not null default now(),
 unique(team_id,applicant_id), foreign key(team_id,role_id) references public.team_roles(team_id,id) on delete cascade
);

create index profile_skills_skill_idx on public.profile_skills(skill);
create index projects_user_idx on public.projects(user_id);
create index opportunity_skills_skill_idx on public.opportunity_skills(skill);
create index saved_opportunities_opportunity_idx on public.saved_opportunities(opportunity_id);
create index ideas_creator_idx on public.ideas(creator_id);
create index idea_skills_skill_idx on public.idea_skills(skill);
create index idea_interests_user_idx on public.idea_interests(user_id);
create index teams_leader_idx on public.teams(leader_id);
create index teams_opportunity_idx on public.teams(opportunity_id);
create index team_role_skills_skill_idx on public.team_role_skills(skill);
create index team_members_user_idx on public.team_members(user_id);
create index team_members_role_team_idx on public.team_members(team_id,role_id);
create index applications_applicant_idx on public.applications(applicant_id);
create index applications_role_idx on public.applications(team_id,role_id);
create index applications_pending_idx on public.applications(team_id) where status='pending';

-- Only confirmed, non-anonymous email identities may access the workspace.
create function squadforge_private.verified() returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from auth.users where id=(select auth.uid()) and email_confirmed_at is not null and email is not null and not is_anonymous)
$$;
revoke all on function squadforge_private.verified() from public, anon;
grant execute on function squadforge_private.verified() to authenticated;

-- Clients read through RLS. Writes are restricted to validated transactional commands.
do $$ declare t text; begin
  foreach t in array array['skills','profiles','profile_skills','projects','opportunities','opportunity_skills','saved_opportunities','ideas','idea_skills','idea_interests','teams','team_roles','team_role_skills','team_members','applications'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
  end loop;
  foreach t in array array['skills','profiles','profile_skills','projects','opportunities','opportunity_skills','ideas','idea_skills','teams','team_roles','team_role_skills','team_members'] loop
    execute format('create policy verified_workspace_read on public.%I for select to authenticated using ((select squadforge_private.verified()))',t);
  end loop;
end $$;
create policy own_bookmarks on public.saved_opportunities for select to authenticated using ((select squadforge_private.verified()) and user_id=(select auth.uid()));
create policy applicant_or_leader on public.applications for select to authenticated using ((select squadforge_private.verified()) and (applicant_id=(select auth.uid()) or exists(select 1 from public.teams t where t.id=team_id and t.leader_id=(select auth.uid()))));
create policy interested_or_creator on public.idea_interests for select to authenticated using ((select squadforge_private.verified()) and (user_id=(select auth.uid()) or exists(select 1 from public.ideas i where i.id=idea_id and i.creator_id=(select auth.uid()))));

-- Shared counts contain no student identities or application details.
create function squadforge_private.idea_counts() returns jsonb
language sql stable security definer set search_path='' as $$
 select case when squadforge_private.verified() then coalesce((select jsonb_object_agg(idea_id, count) from (select idea_id,count(*) from public.idea_interests where status in ('interested','accepted') group by idea_id) c),'{}'::jsonb) else '{}'::jsonb end
$$;
revoke all on function squadforge_private.idea_counts() from public,anon;
grant execute on function squadforge_private.idea_counts() to authenticated;

-- One consistent read of the relational workspace, retaining RLS for private rows.
create function public.squadforge_snapshot() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_strip_nulls(jsonb_build_object(
 'version',4,'activeStudentId',auth.uid(),
 'students', coalesce((select jsonb_agg(to_jsonb(s) order by s.name) from (select p.id,p.name,p.department,p.year,p.bio,p.preferred_roles as "preferredRoles",p.interests,p.availability,p.github_username as "githubUsername",p.linkedin_url as "linkedinUrl",p.portfolio_url as "portfolioUrl",array(select skill from public.profile_skills where user_id=p.id order by skill) skills from public.profiles p) s),'[]'::jsonb),
 'projects', coalesce((select jsonb_agg(to_jsonb(s) order by s."createdAt" desc) from (select id,user_id "userId",title,description,technologies,repository_url "repositoryUrl",project_url "projectUrl",created_at "createdAt",updated_at "updatedAt",false "isSample" from public.projects) s),'[]'::jsonb),
 'opportunities',coalesce((select jsonb_agg(to_jsonb(s) order by s."createdAt" desc) from (select o.id,o.title,o.organiser,o.description,o.event_type "eventType",o.mode,o.min_size "minSize",o.max_size "maxSize",o.deadline,o.event_date "eventDate",o.location,o.eligibility,o.registration_url "registrationUrl",o.created_at "createdAt",false "isSample",array(select skill from public.opportunity_skills where opportunity_id=o.id order by skill) skills from public.opportunities o) s),'[]'::jsonb),
 'savedOpportunities',coalesce((select jsonb_agg(to_jsonb(s)) from (select user_id "userId",opportunity_id "opportunityId",saved_at "savedAt" from public.saved_opportunities) s),'[]'::jsonb),
 'ideas',coalesce((select jsonb_agg(to_jsonb(s) order by s."createdAt" desc) from (select i.id,i.creator_id "creatorId",i.title,i.description,i.category,i.kind,i.mode,i.interests,i.collaborators,i.desired_team_size "desiredTeamSize",i.status,i.created_at "createdAt",i.updated_at "updatedAt",array(select skill from public.idea_skills where idea_id=i.id order by skill) skills from public.ideas i) s),'[]'::jsonb),
 'ideaInterests',coalesce((select jsonb_agg(to_jsonb(s) order by s."createdAt" desc) from (select id,idea_id "ideaId",user_id "userId",status,resolution,created_at "createdAt",updated_at "updatedAt" from public.idea_interests) s),'[]'::jsonb),
 'ideaInterestCounts',squadforge_private.idea_counts(),
 'teams',coalesce((select jsonb_agg(to_jsonb(s) order by s."createdAt" desc) from (select id,name,description,leader_id "leaderId",opportunity_id "opportunityId",idea_id "ideaId",event_title "eventTitle",organiser,event_type "eventType",mode,preferred_department "preferredDepartment",maximum_size "maximumSize",deadline,created_at "createdAt" from public.teams) s),'[]'::jsonb),
 'roles',coalesce((select jsonb_agg(to_jsonb(s)-'position' order by s.position) from (select r.id,r.team_id "teamId",r.name,r.position,array(select skill from public.team_role_skills where role_id=r.id order by skill) skills from public.team_roles r) s),'[]'::jsonb),
 'members',coalesce((select jsonb_agg(to_jsonb(s)) from (select team_id "teamId",user_id "userId",role_id "roleId",joined_at "joinedAt" from public.team_members) s),'[]'::jsonb),
 'applications',coalesce((select jsonb_agg(to_jsonb(s) order by s."createdAt" desc) from (select id,team_id "teamId",applicant_id "applicantId",role_id "roleId",introduction,status,resolution,created_at "createdAt" from public.applications) s),'[]'::jsonb)
 ))
$$;
revoke all on function public.squadforge_snapshot() from public,anon;
grant execute on function public.squadforge_snapshot() to authenticated;
