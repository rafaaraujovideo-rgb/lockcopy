-- 0031: change-request emails no longer carry the agency's free-text note.
-- The client reads the note inside the portal, so the app cannot be used to email arbitrary text to any address.
-- Run in the SQL Editor after 0030. Safe to re-run.
create or replace function public.review_field(_field uuid, _decision text, _note text default null)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  s public.submissions;
  r public.requests;
  f public.fields;
begin
  select * into s from public.submissions where field_id = _field;
  if not found then
    raise exception 'no_answer — there is no answer in this field yet.' using errcode = '42501';
  end if;

  if not public.request_in_org(s.request_id) then
    raise exception 'no_permission — no access to this request.' using errcode = '42501';
  end if;

  select * into r from public.requests where id = s.request_id;
  select * into f from public.fields where id = _field;

  if _decision = 'approve' then
    update public.submissions
    set status = 'approved', rejection_note = null, updated_by = 'agency', updated_at = now()
    where id = s.id
    returning * into s;

    insert into public.request_events (request_id, org_id, actor, actor_user_id, kind, detail)
    values (r.id, r.org_id, 'agency', auth.uid(), 'field_approved',
            jsonb_build_object('field_id', _field, 'label', f.label));
  elsif _decision = 'adjust' then
    if btrim(coalesce(_note, '')) = '' then
      raise exception 'note_required — explain what needs to be fixed.'
        using errcode = '22001';
    end if;

    update public.submissions
    set status = 'rejected', rejection_note = left(_note, 2000), updated_by = 'agency', updated_at = now()
    where id = s.id
    returning * into s;

    insert into public.request_events (request_id, org_id, actor, actor_user_id, kind, detail)
    values (r.id, r.org_id, 'agency', auth.uid(), 'field_adjust_requested',
            jsonb_build_object('field_id', _field, 'label', f.label, 'note', left(_note, 2000)));

    insert into public.notifications (org_id, request_id, channel, kind, recipient, subject, body)
    values (r.org_id, r.id, 'email', 'ajuste', r.client_email,
            'Please update "' || f.label || '"',
            E'Hi,\n\nYour agency asked for a change to "' || f.label || E'" in "' || r.title || E'".\n\n'
            || E'Open the client link you already have to read their note and update it.');
  else
    raise exception 'invalid_decision — use approve or adjust.'
      using errcode = '22001';
  end if;

  return jsonb_build_object('status', s.status, 'note', s.rejection_note);
end;
$$;

revoke execute on function public.review_field(uuid, text, text) from public;
grant execute on function public.review_field(uuid, text, text) to authenticated, service_role;

