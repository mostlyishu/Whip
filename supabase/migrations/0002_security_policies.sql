begin;
revoke all on table
  public.profiles,
  public.conversations,
  public.messages
from public, anon, authenticated;

grant select
on public.profiles
to authenticated;

grant update (display_name, avatar_url)
on public.profiles
to authenticated;

grant select, insert, delete
on public.conversations
to authenticated;

grant update (
  title,
  model,
  is_archived,
  is_pinned
)
on public.conversations
to authenticated;

grant select
on public.messages
to authenticated;

create policy "Users can read their own profile"
on public.profiles
for select
to authenticated
using (
  id = (select auth.uid())
);


create policy "Users can update their own profile"
on public.profiles
for update
to authenticated
using (
  id = (select auth.uid())
)
with check (
  id = (select auth.uid())
);

create policy "Users can read their own conversations"
on public.conversations
for select
to authenticated
using (
  user_id = (select auth.uid())
);


create policy "Users can create their own conversations"
on public.conversations
for insert
to authenticated
with check (
  user_id = (select auth.uid())
);


create policy "Users can update their own conversations"
on public.conversations
for update
to authenticated
using (
  user_id = (select auth.uid())
)
with check (
  user_id = (select auth.uid())
);


create policy "Users can delete their own conversations"
on public.conversations
for delete
to authenticated
using (
  user_id = (select auth.uid())
);

create policy "Users can read their own messages"
on public.messages
for select
to authenticated
using (
  exists (
    select 1
    from public.conversations as c
    where c.id = messages.conversation_id
      and c.user_id = (select auth.uid())
  )
);

commit;