-- 0030: white-label only while billing is in good standing.
-- A past-due Agency keeps hiding the "Powered by Lockcopy" link only during its payment grace period.
-- Run in the SQL Editor after 0029. Safe to re-run.
create or replace function public.portal_load(_token uuid)
returns jsonb
language plpgsql stable security definer
set search_path = public
as $$
declare
  r public.requests;
begin
  select * into r from public.requests where token = _token;

  if not found or r.revoked_at is not null or r.expires_at <= now() or r.status = 'archived' then
    raise exception 'link_invalido — este link já não está disponível.'
      using errcode = '42501';
  end if;

  return jsonb_build_object(
    'request', (
      select to_jsonb(x) from (
        select r.id, r.title, r.client_name, r.client_email, r.status,
               r.due_date, r.expires_at,
               o.name as agency_name, o.logo_url, o.brand_color,
               not (o.hide_branding and o.plan = 'agency'
                    and (o.subscription_status = 'active'
                         or (o.subscription_status = 'past_due'
                             and o.grace_period_ends_at is not null
                             and o.grace_period_ends_at > now()))
                    and o.stripe_subscription_id is not null) as show_branding
        from public.organizations o
        where o.id = r.org_id
      ) x
    ),
    'sections', (
      select coalesce(jsonb_agg(sec.section order by sec.oi), '[]'::jsonb)
      from (
        select s.order_index as oi,
               jsonb_build_object(
                 'id', s.id,
                 'title', s.title,
                 'description', s.description,
                 'order_index', s.order_index,
                 'fields', (
                   select coalesce(jsonb_agg(fld.fld order by fld.oi), '[]'::jsonb)
                   from (
                     select fl.order_index as oi,
                            jsonb_build_object(
                              'id', fl.id,
                              'label', fl.label,
                              'help_text', fl.help_text,
                              'field_type', fl.field_type,
                              'is_required', fl.is_required,
                              'char_limit', fl.char_limit,
                              'allowed_mime', fl.allowed_mime,
                              'order_index', fl.order_index
                            ) as fld
                     from public.fields fl
                     where fl.section_id = s.id
                   ) fld
                 )
               ) as section
        from public.sections s
        where s.request_id = r.id
      ) sec
    ),
    'submissions', (
      select coalesce(jsonb_agg(sub.s order by sub.oi), '[]'::jsonb)
      from (
        select fl.order_index as oi,
               jsonb_build_object(
                 'field_id', sb.field_id,
                 'value_text', sb.value_text,
                 'status', sb.status,
                 'rejection_note', sb.rejection_note,
                 'version', sb.version,
                 'updated_at', sb.updated_at,
                 'files', (
                   select coalesce(jsonb_agg(fil.f order by fil.ct), '[]'::jsonb)
                   from (
                     select ff.created_at as ct,
                            jsonb_build_object(
                              'id', ff.id,
                              'file_name', ff.file_name,
                              'size_bytes', ff.size_bytes,
                              'mime_type', ff.mime_type,
                              'image_status', ff.image_status,
                              'storage_path', ff.storage_path,
                              'webp_storage_path', ff.webp_storage_path
                            ) as f
                     from public.submission_files ff
                     where ff.field_id = sb.field_id and ff.status = 'ready'
                   ) fil
                 )
               ) as s
        from public.submissions sb
        join public.fields fl on fl.id = sb.field_id
        where sb.request_id = r.id
      ) sub
    )
  );
end;
$$;

revoke execute on function public.portal_load(uuid) from public;
grant execute on function public.portal_load(uuid) to anon, authenticated, service_role;
