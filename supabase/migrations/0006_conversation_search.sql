BEGIN;

CREATE OR REPLACE FUNCTION public.search_whip_conversations(
    p_query TEXT,
    p_limit INTEGER DEFAULT 25,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    title TEXT,
    is_pinned BOOLEAN,
    updated_at TIMESTAMPTZ,
    match_type TEXT,
    matched_message_id UUID,
    matched_role TEXT,
    snippet TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_query TEXT;
BEGIN
    v_query := lower(btrim(p_query));

    IF v_query IS NULL
       OR char_length(v_query) < 2
       OR char_length(v_query) > 200
    THEN
        RAISE EXCEPTION
            'Search query must contain 2 to 200 characters.'
            USING ERRCODE = '22023';
    END IF;

    IF p_limit IS NULL
       OR p_limit < 1
       OR p_limit > 51
       OR p_offset IS NULL
       OR p_offset < 0
       OR p_offset > 100000
    THEN
        RAISE EXCEPTION
            'Invalid search pagination.'
            USING ERRCODE = '22023';
    END IF;

    RETURN QUERY
    SELECT
        c.id,
        c.title,
        c.is_pinned,
        c.updated_at,

        CASE
            WHEN strpos(
                lower(c.title),
                v_query
            ) > 0
            THEN 'title'
            ELSE 'message'
        END AS match_type,

        matched.id AS matched_message_id,

        matched.role AS matched_role,

        substring(
            matched.content
            FROM greatest(
                matched.match_position - 40,
                1
            )
            FOR 260
        ) AS snippet

    FROM public.conversations AS c

    LEFT JOIN LATERAL (
        SELECT
            m.id,
            m.role,
            m.content,

            strpos(
                lower(m.content),
                v_query
            ) AS match_position

        FROM public.messages AS m

        WHERE
            m.conversation_id = c.id

            AND m.status IN (
                'completed',
                'stopped'
            )

            AND strpos(
                lower(m.content),
                v_query
            ) > 0

        ORDER BY m.position DESC

        LIMIT 1

    ) AS matched ON TRUE

    WHERE
        c.user_id = (SELECT auth.uid())

        AND c.is_archived = FALSE

        AND (
            strpos(
                lower(c.title),
                v_query
            ) > 0

            OR matched.id IS NOT NULL
        )

    ORDER BY
        (
            strpos(
                lower(c.title),
                v_query
            ) > 0
        ) DESC,

        c.is_pinned DESC,
        c.updated_at DESC,
        c.id DESC

    LIMIT p_limit
    OFFSET p_offset;
END;
$$;

REVOKE ALL
ON FUNCTION public.search_whip_conversations(
    TEXT,
    INTEGER,
    INTEGER
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE
ON FUNCTION public.search_whip_conversations(
    TEXT,
    INTEGER,
    INTEGER
)
TO authenticated;

COMMIT;