begin;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (
    id,
    display_name
  )
  values (
    new.id,
    nullif(
      left(
        trim(
          coalesce(
            new.raw_user_meta_data ->> 'display_name',
            new.raw_user_meta_data ->> 'full_name',
            ''
          )
        ),
        100
      ),
      ''
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;


revoke all
on function public.handle_new_user()
from public, anon, authenticated;


create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();


insert into public.profiles (id)
select id
from auth.users
on conflict (id) do nothing;

commit;