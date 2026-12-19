-- Atomic server-side workspace commands. All acting identities derive from auth.uid().
create function squadforge_private.text_array(value jsonb) returns text[]
language sql immutable set search_path='' as $$
 select coalesce(array(select distinct btrim(item) from jsonb_array_elements_text(coalesce(value,'[]'::jsonb)) item where btrim(item)<>'' order by btrim(item)),'{}'::text[])
$$;

create function squadforge_private.team_open(t public.teams) returns boolean
language sql stable set search_path='' as $$
 select (t.deadline is null or t.deadline >= (now() at time zone 'Asia/Kolkata')::date)
 and not exists(select 1 from public.opportunities o where o.id=t.opportunity_id and o.deadline < (now() at time zone 'Asia/Kolkata')::date)
$$;

create function squadforge_private.create_team(actor uuid,draft jsonb,linked_idea uuid default null) returns uuid
language plpgsql set search_path='' as $$
declare
 t_id uuid; rid uuid; r jsonb; pos integer; assignee uuid; size integer;
 o public.opportunities%rowtype; i public.ideas%rowtype; opp uuid;
 event_title text; organiser text; event_type text; mode text; deadline date;
begin
 opp:=nullif(draft->>'opportunityId','')::uuid;
 size:=(draft->>'maximumSize')::integer;
 event_title:=btrim(draft->>'eventTitle'); organiser:=coalesce(btrim(draft->>'organiser'),''); event_type:=draft->>'eventType'; mode:=draft->>'mode';
 deadline:=nullif(draft->>'deadline','')::date;
 if linked_idea is not null then
   select * into i from public.ideas where id=linked_idea for update;
   if not found or i.creator_id<>actor or i.status<>'open' then raise exception 'Only the creator of an open idea can form its team.'; end if;
   opp:=null; size:=i.desired_team_size; event_title:=i.title; organiser:=''; event_type:=i.kind; mode:=i.mode;
 elsif opp is not null then
   select * into o from public.opportunities where id=opp for share;
   if not found then raise exception 'Opportunity not found.'; end if;
   if o.deadline < (now() at time zone 'Asia/Kolkata')::date then raise exception 'This opportunity has closed.'; end if;
   if size not between o.min_size and o.max_size then raise exception 'Team size is outside the opportunity limits.'; end if;
   if cardinality(o.eligibility)>0 and not exists(select 1 from public.profiles p where p.id=actor and p.department=any(o.eligibility)) then raise exception 'Your department is not eligible for this opportunity.'; end if;
   event_title:=o.title; organiser:=o.organiser; event_type:=o.event_type; mode:=o.mode;
   deadline:=coalesce(deadline,o.deadline);
   if o.deadline is not null and deadline>o.deadline then raise exception 'Recruitment must end by the event deadline.'; end if;
 end if;
 if size is null or size not between 2 and 8 or jsonb_array_length(draft->'roles') is distinct from size then raise exception 'Set one role for each team position (2 to 8).'; end if;
 if deadline < (now() at time zone 'Asia/Kolkata')::date then raise exception 'Choose a deadline today or later.'; end if;
 insert into public.teams(name,description,leader_id,opportunity_id,idea_id,event_title,organiser,event_type,mode,preferred_department,maximum_size,deadline)
 values(btrim(draft->>'name'),btrim(draft->>'description'),actor,opp,linked_idea,event_title,organiser,event_type,mode,draft->>'preferredDepartment',size,deadline) returning id into t_id;
 for r,pos in select value,ordinality::integer from jsonb_array_elements(draft->'roles') with ordinality loop
   if cardinality(squadforge_private.text_array(r->'skills'))=0 then raise exception 'Choose at least one valid skill for every role.'; end if;
   insert into public.team_roles(team_id,name,position) values(t_id,btrim(r->>'name'),pos) returning id into rid;
   insert into public.team_role_skills(role_id,skill) select rid,unnest(squadforge_private.text_array(r->'skills'));
   assignee:=nullif(r->>'studentId','')::uuid;
   if pos=1 then
     if assignee is not null and assignee<>actor then raise exception 'The first position belongs to the leader.'; end if;
     insert into public.team_members(team_id,user_id,role_id) values(t_id,actor,rid);
   elsif assignee is not null then
     if linked_idea is null or assignee=actor or not exists(select 1 from public.idea_interests where idea_id=linked_idea and user_id=assignee and status='interested') then raise exception 'Select a student with active interest in this idea.'; end if;
     insert into public.team_members(team_id,user_id,role_id) values(t_id,assignee,rid);
   end if;
 end loop;
 if linked_idea is not null then
   update public.ideas set status='formed',updated_at=now() where id=linked_idea;
   update public.idea_interests ii set status=case when exists(select 1 from public.team_members m where m.team_id=t_id and m.user_id=ii.user_id) then 'accepted' else 'declined' end,
      resolution=case when exists(select 1 from public.team_members m where m.team_id=t_id and m.user_id=ii.user_id) then 'Selected when team was formed' else 'Team formed. See Open Slot for remaining positions.' end,updated_at=now() where ii.idea_id=linked_idea and ii.status='interested';
 end if;
 return t_id;
end $$;

create function squadforge_private.mutate(action text,payload jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); d jsonb:=payload->'draft'; result uuid; item_id uuid; user_id_arg uuid; role_id_arg uuid;
 team public.teams%rowtype; idea public.ideas%rowtype; app public.applications%rowtype; interest public.idea_interests%rowtype;
 decision text; status_arg text; tech text[];
begin
 if actor is null or not squadforge_private.verified() then raise exception 'A verified email account is required.' using errcode='42501'; end if;
 if action='save_profile' then
   insert into public.profiles(id,name,department,year,bio,preferred_roles,interests,availability,github_username,linkedin_url,portfolio_url)
   values(actor,btrim(d->>'name'),d->>'department',(d->>'year')::smallint,coalesce(btrim(d->>'bio'),''),squadforge_private.text_array(d->'preferredRoles'),squadforge_private.text_array(d->'interests'),coalesce(btrim(d->>'availability'),''),nullif(lower(btrim(d->>'githubUsername')),''),nullif(btrim(d->>'linkedinUrl'),''),nullif(btrim(d->>'portfolioUrl'),''))
   on conflict(id) do update set name=excluded.name,department=excluded.department,year=excluded.year,bio=excluded.bio,preferred_roles=excluded.preferred_roles,interests=excluded.interests,availability=excluded.availability,github_username=excluded.github_username,linkedin_url=excluded.linkedin_url,portfolio_url=excluded.portfolio_url,updated_at=now();
   delete from public.profile_skills where user_id=actor;
   insert into public.profile_skills(user_id,skill) select actor,unnest(squadforge_private.text_array(d->'skills'));
   return actor;
 end if;
 if not exists(select 1 from public.profiles where id=actor) then raise exception 'Create your student profile first.'; end if;

 case action
 when 'add_project','edit_project','remove_project' then
   item_id:=nullif(payload->>'projectId','')::uuid;
   if action<>'add_project' and not exists(select 1 from public.projects where id=item_id and user_id=actor) then raise exception 'Only the project owner can manage this project.'; end if;
   if action='remove_project' then delete from public.projects where id=item_id and user_id=actor; return item_id; end if;
   tech:=squadforge_private.text_array(d->'technologies');
   if cardinality(tech)>12 or exists(select 1 from unnest(tech) as v where length(v)>40) then raise exception 'Use up to 12 technology labels, each within 40 characters.'; end if;
   if action='add_project' then
     insert into public.projects(user_id,title,description,technologies,repository_url,project_url) values(actor,btrim(d->>'title'),coalesce(btrim(d->>'description'),''),tech,nullif(btrim(d->>'repositoryUrl'),''),nullif(btrim(d->>'projectUrl'),'')) returning id into result;
   else
     update public.projects set title=btrim(d->>'title'),description=coalesce(btrim(d->>'description'),''),technologies=tech,repository_url=nullif(btrim(d->>'repositoryUrl'),''),project_url=nullif(btrim(d->>'projectUrl'),''),updated_at=now() where id=item_id and user_id=actor returning id into result;
   end if;
 when 'save_opportunity' then
   item_id:=(payload->>'opportunityId')::uuid;
   if (payload->>'saved')::boolean then insert into public.saved_opportunities(user_id,opportunity_id) values(actor,item_id) on conflict do nothing;
   else delete from public.saved_opportunities where user_id=actor and opportunity_id=item_id; end if;
   result:=item_id;
 when 'create_team' then result:=squadforge_private.create_team(actor,d);
 when 'form_idea_team' then result:=squadforge_private.create_team(actor,d,(payload->>'ideaId')::uuid);
 when 'apply','decide','remove_member' then
   if action='decide' then
     select * into app from public.applications where id=(payload->>'applicationId')::uuid;
     if not found then raise exception 'Application not found.'; end if;
     item_id:=app.team_id;
   else item_id:=(payload->>'teamId')::uuid; end if;
   select * into team from public.teams where id=item_id for update;
   if not found then raise exception 'Team not found.'; end if;
   if action='apply' then
     role_id_arg:=(payload->>'roleId')::uuid;
     if team.leader_id=actor or exists(select 1 from public.team_members where team_id=item_id and user_id=actor) then raise exception 'You already belong to this team.'; end if;
     if not squadforge_private.team_open(team) then raise exception 'Recruitment has ended.'; end if;
     if team.opportunity_id is not null and exists(select 1 from public.opportunities o join public.profiles p on p.id=actor where o.id=team.opportunity_id and cardinality(o.eligibility)>0 and not(p.department=any(o.eligibility))) then raise exception 'Your department is not eligible for this opportunity.'; end if;
     if not exists(select 1 from public.team_roles where id=role_id_arg and team_id=item_id) or exists(select 1 from public.team_members where role_id=role_id_arg) then raise exception 'That role is no longer available.'; end if;
     if exists(select 1 from public.applications where team_id=item_id and applicant_id=actor) then raise exception 'You have already applied to this team.'; end if;
     insert into public.applications(team_id,applicant_id,role_id,introduction) values(item_id,actor,role_id_arg,coalesce(btrim(payload->>'introduction'),'')) returning id into result;
   elsif team.leader_id<>actor then raise exception 'Only the team leader can manage applications or members.' using errcode='42501';
   elsif action='decide' then
     select * into app from public.applications where id=(payload->>'applicationId')::uuid for update;
     if app.status<>'pending' then raise exception 'This application has already been resolved.'; end if;
     decision:=payload->>'decision';
     if decision='rejected' then update public.applications set status='rejected',resolution='Declined by team leader' where id=app.id;
     elsif decision='accepted' then
       if exists(select 1 from public.team_members where role_id=app.role_id or (team_id=item_id and user_id=app.applicant_id)) then raise exception 'The role has already been filled or the applicant is a member.'; end if;
       if (select count(*) from public.team_members where team_id=item_id)>=team.maximum_size then raise exception 'This team is full.'; end if;
       insert into public.team_members(team_id,user_id,role_id) values(item_id,app.applicant_id,app.role_id);
       update public.applications set status='accepted',resolution=null where id=app.id;
       update public.applications set status='rejected',resolution='Role filled by another applicant' where team_id=item_id and role_id=app.role_id and status='pending';
       update public.idea_interests set status='accepted',resolution='Joined through Open Slot',updated_at=now() where idea_id=team.idea_id and user_id=app.applicant_id;
     else raise exception 'Choose a valid decision.'; end if;
     result:=app.id;
   else
     user_id_arg:=(payload->>'studentId')::uuid;
     if user_id_arg=actor then raise exception 'The leader must remain on the team.'; end if;
     delete from public.team_members where team_id=item_id and user_id=user_id_arg;
     if not found then raise exception 'This student is no longer a member.'; end if;
     update public.applications set status='removed',resolution='Removed from the team by the team leader' where team_id=item_id and applicant_id=user_id_arg and status='accepted';
     update public.idea_interests set status='removed',resolution='Removed from the team by the team leader',updated_at=now() where idea_id=team.idea_id and user_id=user_id_arg and status='accepted';
     result:=item_id;
   end if;
 when 'create_idea','edit_idea','set_idea_status','express_interest','withdraw_interest','decline_interest' then
   if action<>'create_idea' then
     item_id:=(payload->>'ideaId')::uuid;
     select * into idea from public.ideas where id=item_id for update;
     if not found then raise exception 'Idea not found.'; end if;
   end if;
   if action in ('create_idea','edit_idea') then
     if cardinality(squadforge_private.text_array(d->'skills'))=0 then raise exception 'Choose at least one required skill.'; end if;
     if action='create_idea' then
       insert into public.ideas(creator_id,title,description,category,kind,mode,interests,collaborators,desired_team_size)
       values(actor,btrim(d->>'title'),btrim(d->>'description'),d->>'category',d->>'kind',d->>'mode',squadforge_private.text_array(d->'interests'),btrim(d->>'collaborators'),(d->>'desiredTeamSize')::integer) returning id into item_id;
     else
       if idea.creator_id<>actor or idea.status='formed' then raise exception 'Only the creator can edit an unformed idea.' using errcode='42501'; end if;
       update public.ideas set title=btrim(d->>'title'),description=btrim(d->>'description'),category=d->>'category',kind=d->>'kind',mode=d->>'mode',interests=squadforge_private.text_array(d->'interests'),collaborators=btrim(d->>'collaborators'),desired_team_size=(d->>'desiredTeamSize')::integer,updated_at=now() where id=item_id;
       delete from public.idea_skills where idea_id=item_id;
     end if;
     insert into public.idea_skills(idea_id,skill) select item_id,unnest(squadforge_private.text_array(d->'skills'));
   elsif action='set_idea_status' then
     status_arg:=payload->>'status';
     if idea.creator_id<>actor or idea.status='formed' or status_arg not in ('open','closed') then raise exception 'Only the creator can change an unformed idea.' using errcode='42501'; end if;
     update public.ideas set status=status_arg,updated_at=now() where id=item_id;
   elsif action='express_interest' then
     if idea.creator_id=actor or idea.status<>'open' then raise exception 'This idea is not accepting your interest.'; end if;
     insert into public.idea_interests(idea_id,user_id) values(item_id,actor) on conflict(idea_id,user_id) do update set status='interested',resolution=null,updated_at=now() where public.idea_interests.status='withdrawn';
     if not found then raise exception 'You have already expressed interest.'; end if;
   elsif action='withdraw_interest' then
     update public.idea_interests set status='withdrawn',resolution='Withdrawn by student',updated_at=now() where idea_id=item_id and user_id=actor and status='interested';
     if not found then raise exception 'There is no active interest to withdraw.'; end if;
   else
     if idea.creator_id<>actor then raise exception 'Only the idea creator can decline interest.' using errcode='42501'; end if;
     update public.idea_interests set status='declined',resolution='Declined by idea creator',updated_at=now() where idea_id=item_id and id=(payload->>'interestId')::uuid and status='interested';
     if not found then raise exception 'That interest has already been resolved.'; end if;
   end if;
   result:=item_id;
 else raise exception 'Unknown workspace operation.';
 end case;
 return result;
end $$;

-- The only public write endpoint uses invoker rights; the private implementation
-- authenticates the caller and performs explicit ownership checks before every write.
revoke all on function squadforge_private.text_array(jsonb), squadforge_private.team_open(public.teams), squadforge_private.create_team(uuid,jsonb,uuid), squadforge_private.mutate(text,jsonb) from public,anon,authenticated;
grant execute on function squadforge_private.mutate(text,jsonb) to authenticated;
create function public.squadforge_mutate(action text,payload jsonb default '{}'::jsonb) returns uuid
language sql security invoker set search_path='' as $$ select squadforge_private.mutate(action,payload) $$;
revoke all on function public.squadforge_mutate(text,jsonb) from public,anon;
grant execute on function public.squadforge_mutate(text,jsonb) to authenticated;
