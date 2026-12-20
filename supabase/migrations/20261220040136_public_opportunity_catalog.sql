-- Public event metadata only. The existing workspace tables, RLS policies and
-- mutation privileges are retained. Keep the privileged read in a separate,
-- unexposed schema and expose only an invoker wrapper.
create schema squadforge_catalog_private;
revoke all on schema squadforge_catalog_private from public, anon, authenticated;
grant usage on schema squadforge_catalog_private to anon, authenticated;

create function squadforge_catalog_private.read_opportunities()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_strip_nulls(coalesce(jsonb_agg(to_jsonb(event) order by event."createdAt" desc), '[]'::jsonb))
  from (
    select o.id, o.title, o.organiser, o.description,
      o.event_type as "eventType", o.mode, o.min_size as "minSize",
      o.max_size as "maxSize", o.deadline, o.event_date as "eventDate",
      o.location, o.eligibility, o.registration_url as "registrationUrl",
      o.created_at as "createdAt", false as "isSample",
      array(select s.skill from public.opportunity_skills s
        where s.opportunity_id = o.id order by s.skill) as skills
    from public.opportunities o
  ) event
$$;
revoke all on function squadforge_catalog_private.read_opportunities() from public, anon, authenticated;
grant execute on function squadforge_catalog_private.read_opportunities() to anon, authenticated;

create function public.squadforge_public_opportunities()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select squadforge_catalog_private.read_opportunities()
$$;
revoke all on function public.squadforge_public_opportunities() from public, anon, authenticated;
grant execute on function public.squadforge_public_opportunities() to anon, authenticated;
