-- 0028: saved templates keep whether each question is required, and choice options.
-- Choice questions (field_type select) keep their options in allowed_mime, the text[] column already copied everywhere.
-- Same function as 0019, now also reading f->>'required'. Safe to run more than once.
-- Save: _sections = [{ "title": text, "fields": [{ "label", "help", "type", "limit", "required" }] }]
create or replace function public.save_org_template(_org uuid, _name text, _sections jsonb)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  tid uuid;
  sid uuid;
  s jsonb;
  f jsonb;
  si int := 0;
  fi int;
  n int;
begin
  if not public.is_org_member(_org) then
    raise exception 'no_access' using errcode = '42501';
  end if;
  if coalesce(btrim(_name), '') = '' then
    raise exception 'template_name_required' using errcode = '22023';
  end if;
  select count(*) into n from public.templates where org_id = _org and is_active;
  if n >= 50 then
    raise exception 'template_limit' using errcode = '22023';
  end if;
  if jsonb_typeof(_sections) <> 'array' or jsonb_array_length(_sections) = 0 or jsonb_array_length(_sections) > 30 then
    raise exception 'template_empty' using errcode = '22023';
  end if;

  insert into public.templates (slug, name, description, org_id)
  values ('org-' || gen_random_uuid(), left(btrim(_name), 80), 'Saved template', _org)
  returning id into tid;

  for s in select * from jsonb_array_elements(_sections) loop
    if jsonb_array_length(coalesce(s->'fields', '[]'::jsonb)) = 0 then continue; end if;
    insert into public.template_sections (template_id, title, order_index)
    values (tid, left(coalesce(nullif(btrim(s->>'title'), ''), 'Page'), 200), si)
    returning id into sid;
    si := si + 1;
    fi := 0;
    for f in select * from jsonb_array_elements(s->'fields') limit 100 loop
      insert into public.template_fields (section_id, label, help_text, field_type, is_required, char_limit, allowed_mime, order_index)
      values (
        sid,
        left(coalesce(nullif(btrim(f->>'label'), ''), 'Question'), 200),
        nullif(left(coalesce(f->>'help', ''), 300), ''),
        case when f->>'type' in ('text', 'textarea', 'image', 'file', 'select') then (f->>'type')::public.field_type else 'text' end,
        coalesce((f->>'required')::boolean, false),
        case when (f->>'limit') ~ '^\d+$' and (f->>'limit')::int between 1 and 20000 then (f->>'limit')::int end,
        case when f->>'type' = 'select' and jsonb_typeof(f->'options') = 'array' then array(select left(o, 80) from jsonb_array_elements_text(f->'options') o limit 20) end,
        fi
      );
      fi := fi + 1;
    end loop;
  end loop;

  if si = 0 then
    raise exception 'template_empty' using errcode = '22023';
  end if;
  return tid;
end;
$$;
