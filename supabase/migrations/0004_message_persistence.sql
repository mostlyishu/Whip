
begin;

alter table public.messages
add column request_id uuid;

create unique index messages_request_role_idx
on public.messages (
    conversation_id,
    request_id,
    role
)
where request_id is not null;

create unique index messages_active_generation_idx
on public.messages (conversation_id)
where role = 'assistant'
and status = 'streaming';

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

    -- Check whether this request already exists.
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

    -- Prevent concurrent generation.
    if exists (
        select 1
        from public.messages
        where conversation_id = p_conversation_id
          and role = 'assistant'
          and status = 'streaming'
    ) then
        raise exception 'GENERATION_IN_PROGRESS';
    end if;

    -- Calculate the next available message position.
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

    -- Create the assistant placeholder.
    insert into public.messages (
        conversation_id,
        request_id,
        role,
        content,
        status,
        model,
        position
    )
    values (
        p_conversation_id,
        p_request_id,
        'assistant',
        '',
        'streaming',
        p_model,
        v_position + 1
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

revoke all on function public.begin_generation(
    uuid, uuid, uuid, text, text
) from public, anon, authenticated;

grant execute on function public.begin_generation(
    uuid, uuid, uuid, text, text
) to service_role;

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

    perform id
    from public.conversations
    where id = p_conversation_id
      and user_id = p_user_id
    for update;

    if not found then
        raise exception 'CONVERSATION_NOT_FOUND';
    end if;

    update public.messages
    set
        content = p_content,
        status = p_status
    where id = p_assistant_message_id
      and conversation_id = p_conversation_id
      and role = 'assistant'
      and status = 'streaming';

    if not found then
        return false;
    end if;

    update public.conversations
    set updated_at = now()
    where id = p_conversation_id;

    return true;
end;
$$;

revoke all on function public.finish_generation(
    uuid, uuid, uuid, text, text
) from public, anon, authenticated;

grant execute on function public.finish_generation(
    uuid, uuid, uuid, text, text
) to service_role;

commit;
