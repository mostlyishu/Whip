
begin;

-- Add an expiration timestamp to generation records.

alter table public.messages
add column generation_expires_at timestamptz;

-- Existing streaming records may belong to
-- generations abandoned before this migration.

update public.messages
set generation_expires_at =
    created_at + interval '180 seconds'
where role = 'assistant'
  and status = 'streaming';

-- Ensure every streaming assistant has a lease.

alter table public.messages
add constraint messages_streaming_expiration_check
check (
    role <> 'assistant'
    or status <> 'streaming'
    or generation_expires_at is not null
);

-- Replace the generation initialization function.

create or replace function public.begin_generation(
    p_user_id uuid,
    p_conversation_id uuid,
    p_request_id uuid,
    p_content text,
    p_model text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_position bigint;
    v_user_message_id uuid;
    v_assistant_message_id uuid;
    v_existing_content text;
begin
    if p_user_id is null
       or p_conversation_id is null
       or p_request_id is null then
        raise exception 'INVALID_REQUEST';
    end if;

    if p_content is null
       or char_length(btrim(p_content)) = 0
       or char_length(p_content) > 20000 then
        raise exception 'INVALID_MESSAGE';
    end if;

    if p_model is null
       or char_length(btrim(p_model)) = 0 then
        raise exception 'INVALID_MODEL';
    end if;

    -- Verify ownership and lock the conversation.

    perform id
    from public.conversations
    where id = p_conversation_id
      and user_id = p_user_id
    for update;

    if not found then
        raise exception 'CONVERSATION_NOT_FOUND';
    end if;

    -- Recover abandoned assistant generations.

    update public.messages
    set
        status = 'failed',
        generation_expires_at = null
    where conversation_id = p_conversation_id
      and role = 'assistant'
      and status = 'streaming'
      and generation_expires_at <= clock_timestamp();

    if found then
        update public.conversations
        set updated_at = now()
        where id = p_conversation_id;
    end if;

    -- Preserve request idempotency.

    select id, content
    into v_user_message_id, v_existing_content
    from public.messages
    where conversation_id = p_conversation_id
      and request_id = p_request_id
      and role = 'user';

    if found then
        if v_existing_content is distinct from p_content then
            raise exception 'REQUEST_ID_CONFLICT';
        end if;

        select id
        into v_assistant_message_id
        from public.messages
        where conversation_id = p_conversation_id
          and request_id = p_request_id
          and role = 'assistant';

        return jsonb_build_object(
            'duplicate', true,
            'user_message_id', v_user_message_id,
            'assistant_message_id', v_assistant_message_id
        );
    end if;

    -- Reject concurrent, unexpired generations.

    if exists (
        select 1
        from public.messages
        where conversation_id = p_conversation_id
          and role = 'assistant'
          and status = 'streaming'
    ) then
        raise exception 'GENERATION_IN_PROGRESS';
    end if;

    -- Calculate the next message position.

    select coalesce(max(position), -1) + 1
    into v_position
    from public.messages
    where conversation_id = p_conversation_id;

    -- Persist the user message.

    insert into public.messages (
        conversation_id,
        request_id,
        role,
        content,
        status,
        position
    )
    values (
        p_conversation_id,
        p_request_id,
        'user',
        p_content,
        'completed',
        v_position
    )
    returning id into v_user_message_id;

    -- Create an assistant placeholder with a lease.

    insert into public.messages (
        conversation_id,
        request_id,
        role,
        content,
        status,
        model,
        position,
        generation_expires_at
    )
    values (
        p_conversation_id,
        p_request_id,
        'assistant',
        '',
        'streaming',
        p_model,
        v_position + 1,
        clock_timestamp() + interval '180 seconds'
    )
    returning id into v_assistant_message_id;

    update public.conversations
    set updated_at = now()
    where id = p_conversation_id;

    return jsonb_build_object(
        'duplicate', false,
        'user_message_id', v_user_message_id,
        'assistant_message_id', v_assistant_message_id
    );
end;
$$;

-- Replace the generation finalization function.

create or replace function public.finish_generation(
    p_user_id uuid,
    p_conversation_id uuid,
    p_assistant_message_id uuid,
    p_content text,
    p_status text
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
    if p_status is null
       or p_status not in (
           'completed',
           'stopped',
           'failed'
       ) then
        raise exception 'INVALID_STATUS';
    end if;

    if p_content is null then
        raise exception 'INVALID_CONTENT';
    end if;

    -- Verify ownership and lock the conversation.

    perform id
    from public.conversations
    where id = p_conversation_id
      and user_id = p_user_id
    for update;

    if not found then
        raise exception 'CONVERSATION_NOT_FOUND';
    end if;

    -- Only an active, unexpired generation may finish.

    update public.messages
    set
        content = p_content,
        status = p_status,
        generation_expires_at = null
    where id = p_assistant_message_id
      and conversation_id = p_conversation_id
      and role = 'assistant'
      and status = 'streaming'
      and generation_expires_at > clock_timestamp();

    if not found then
        return false;
    end if;

    update public.conversations
    set updated_at = now()
    where id = p_conversation_id;

    return true;
end;
$$;

-- Preserve server-only execution permissions.

revoke all on function public.begin_generation(
    uuid, uuid, uuid, text, text
) from public, anon, authenticated;

grant execute on function public.begin_generation(
    uuid, uuid, uuid, text, text
) to service_role;

revoke all on function public.finish_generation(
    uuid, uuid, uuid, text, text
) from public, anon, authenticated;

grant execute on function public.finish_generation(
    uuid, uuid, uuid, text, text
) to service_role;

commit;
