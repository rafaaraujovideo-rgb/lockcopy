-- Deleting an agency cascades to its members; the last-owner guard must not
-- block that cascade (it made "Delete account" fail for solo agencies).
create or replace function public.protect_last_owner()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  n bigint;
begin
  -- The agency row is already gone when this runs as part of its deletion.
  if not exists (select 1 from public.organizations where id = old.org_id) then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;

  if tg_op = 'DELETE' and old.role = 'owner' then
    select count(*) into n from public.org_members where org_id = old.org_id and role = 'owner';
    if n <= 1 then
      raise exception 'ultimo_proprietario: the agency must keep at least one owner.'
        using errcode = '42501';
    end if;
  end if;

  if tg_op = 'UPDATE' and old.role = 'owner' and new.role <> 'owner' then
    select count(*) into n from public.org_members where org_id = old.org_id and role = 'owner';
    if n <= 1 then
      raise exception 'ultimo_proprietario: the agency must keep at least one owner.'
        using errcode = '42501';
    end if;
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$function$;
