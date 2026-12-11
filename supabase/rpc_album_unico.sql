-- ============================================================================
-- RPC ÚNICO DE LECTURA DEL ÁLBUM + ÍNDICES COMPUESTOS (ALTA CONCURRENCIA 150+)
-- Ejecuta este script en Supabase -> SQL Editor -> New query -> Run.
-- Es 100% seguro volver a ejecutarlo (idempotente).
-- ============================================================================

-- 1. Índices compuestos para evitar escaneos completos en ráfagas de 150+ celulares
create index if not exists idx_fiesta_photos_status_created
  on public.fiesta_photos (status, created_at desc);

create index if not exists idx_fiesta_likes_guest_photo
  on public.fiesta_likes (guest_token, photo_id);

create index if not exists idx_fiesta_comments_photo_created
  on public.fiesta_comments (photo_id, created_at asc);

-- 2. RPC único que consolida fotos, conteo exacto de likes, liked_by_me y comentarios
--    en una sola respuesta JSONB (elimina 3 peticiones REST y evita enviar toda la tabla de likes)
create or replace function public.get_fiesta_album_state(
  p_guest_token text default '',
  p_include_hidden boolean default false
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with filtered_photos as (
    select
      p.id,
      p.guest_token,
      p.author_name,
      p.mesa_name,
      p.caption,
      p.original_path,
      p.original_url,
      p.thumb_path,
      p.thumb_url,
      p.file_size_bytes,
      p.mime_type,
      p.width,
      p.height,
      p.orientation,
      p.taken_at,
      p.created_at,
      p.likes_count,
      p.status
    from public.fiesta_photos p
    where (p_include_hidden or p.status = 'visible')
    order by p.created_at desc
  ),
  likes_agg as (
    select
      l.photo_id,
      count(*)::integer as likes_count,
      coalesce(bool_or(l.guest_token = p_guest_token), false) as liked_by_me
    from public.fiesta_likes l
    where l.photo_id in (select id from filtered_photos)
    group by l.photo_id
  ),
  comments_agg as (
    select
      c.photo_id,
      count(*)::integer as comments_count,
      jsonb_agg(
        jsonb_build_object(
          'id', c.id,
          'photo_id', c.photo_id,
          'author_name', c.author_name,
          'mesa_name', c.mesa_name,
          'body', c.body,
          'created_at', c.created_at
        )
        order by c.created_at asc
      ) as comments
    from public.fiesta_comments c
    where c.photo_id in (select id from filtered_photos)
    group by c.photo_id
  ),
  photo_rows as (
    select
      jsonb_build_object(
        'id', fp.id,
        'guest_token', case when coalesce(p_guest_token, '') <> '' and fp.guest_token = p_guest_token then fp.guest_token else '' end,
        'author_name', fp.author_name,
        'mesa_name', fp.mesa_name,
        'caption', fp.caption,
        'original_path', fp.original_path,
        'original_url', fp.original_url,
        'thumb_path', fp.thumb_path,
        'thumb_url', fp.thumb_url,
        'file_size_bytes', fp.file_size_bytes,
        'mime_type', fp.mime_type,
        'width', fp.width,
        'height', fp.height,
        'orientation', fp.orientation,
        'taken_at', fp.taken_at,
        'created_at', fp.created_at,
        'status', fp.status,
        'likes_count', coalesce(la.likes_count, 0),
        'comments_count', coalesce(ca.comments_count, 0),
        'liked_by_me', case when coalesce(p_guest_token, '') <> '' then coalesce(la.liked_by_me, false) else false end,
        'comments', coalesce(ca.comments, '[]'::jsonb)
      ) as item,
      fp.created_at
    from filtered_photos fp
    left join likes_agg la on la.photo_id = fp.id
    left join comments_agg ca on ca.photo_id = fp.id
  )
  select jsonb_build_object(
    'photos', coalesce(
      (select jsonb_agg(pr.item order by pr.created_at desc) from photo_rows pr),
      '[]'::jsonb
    ),
    'mesas', coalesce(
      (
        select jsonb_agg(m.mesa_name order by m.mesa_name)
        from (
          select distinct fp.mesa_name
          from filtered_photos fp
          where fp.status = 'visible'
            and coalesce(fp.mesa_name, '') <> ''
        ) m
      ),
      '[]'::jsonb
    )
  );
$$;

grant execute on function public.get_fiesta_album_state(text, boolean) to anon, authenticated;

-- 3. Recargar caché de esquema de PostgREST al instante para que el RPC esté disponible de inmediato
notify pgrst, 'reload schema';
