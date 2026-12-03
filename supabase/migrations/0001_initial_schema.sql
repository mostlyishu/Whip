begin;

create table public.profiles (
  id uuid primary key
    references auth.users(id)
    on delete cascade,

  display_name text
    check (char_length(display_name) <= 100),

  avatar_url text,

  created_at timestamptz
    not null default now(),

  updated_at timestamptz
    not null default now()
);

alter table public.profiles
enable row level security;

create table public.conversations (
  id uuid primary key
    default gen_random_uuid(),

  user_id uuid not null
    references public.profiles(id)
    on delete cascade,

  title text not null
    default 'New chat'
    check (char_length(title) <= 200),

  model text not null
    default 'openai/gpt-oss-20b',

  is_archived boolean
    not null default false,

  is_pinned boolean
    not null default false,

  created_at timestamptz
    not null default now(),

  updated_at timestamptz
    not null default now()
);

alter table public.conversations
enable row level security;

create table public.messages (
  id uuid primary key
    default gen_random_uuid(),

  conversation_id uuid not null
    references public.conversations(id)
    on delete cascade,

  role text not null
    check (role in ('user', 'assistant')),

  content text not null
    default '',

  status text not null
    default 'completed'
    check (
      status in (
        'streaming',
        'completed',
        'stopped',
        'failed'
      )
    ),

  model text,

  position bigint not null
    check (position >= 0),

  created_at timestamptz
    not null default now(),

  updated_at timestamptz
    not null default now(),

  unique (conversation_id, position)
);

alter table public.messages
enable row level security;
create index conversations_user_updated_idx
on public.conversations (
  user_id,
  updated_at desc
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();


create trigger conversations_set_updated_at
before update on public.conversations
for each row
execute function public.set_updated_at();


create trigger messages_set_updated_at
before update on public.messages
for each row
execute function public.set_updated_at();


commit;