-- ============================================================================
-- ÁLBUM COLABORATIVO · FIESTA DE FIN DE AÑO (SOLCAN LAB)
-- Ejecuta este script completo en el SQL Editor de tu proyecto Supabase.
-- Soporta fotos en calidad 100% original sin pérdida ni restricción baja de MB.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Bucket de Storage para fotos en calidad original (límite amplio: 100 MB por archivo)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fiesta-fotos',
  'fiesta-fotos',
  true,
  104857600,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif', 'image/gif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 104857600,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif', 'image/gif'];

-- Políticas de Storage para subida y lectura pública del evento
drop policy if exists "Lectura publica fiesta-fotos" on storage.objects;
create policy "Lectura publica fiesta-fotos"
on storage.objects for select
using (bucket_id = 'fiesta-fotos');

drop policy if exists "Subida invitados fiesta-fotos" on storage.objects;
create policy "Subida invitados fiesta-fotos"
on storage.objects for insert
with check (bucket_id = 'fiesta-fotos');

drop policy if exists "Actualizacion invitados fiesta-fotos" on storage.objects;
create policy "Actualizacion invitados fiesta-fotos"
on storage.objects for update
using (bucket_id = 'fiesta-fotos')
with check (bucket_id = 'fiesta-fotos');

drop policy if exists "Borrado objetos fiesta-fotos" on storage.objects;
create policy "Borrado objetos fiesta-fotos"
on storage.objects for delete
using (bucket_id = 'fiesta-fotos');

-- 2. Tabla de invitados y nombres de mesa
create table if not exists public.fiesta_guests (
  guest_token text primary key,
  display_name varchar(60) not null,
  mesa_name varchar(60) not null,
  updated_at timestamptz not null default now()
);

-- 3. Tabla principal de fotografías
create table if not exists public.fiesta_photos (
  id uuid primary key default gen_random_uuid(),
  guest_token text not null,
  author_name varchar(60) not null,
  mesa_name varchar(60) not null,
  caption varchar(200) not null default '',
  original_path text not null,
  original_url text not null,
  thumb_path text not null,
  thumb_url text not null,
  file_size_bytes bigint not null default 0,
  mime_type varchar(60) not null default 'image/jpeg',
  width integer not null default 0,
  height integer not null default 0,
  orientation varchar(16) not null default 'portrait',
  taken_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  likes_count integer not null default 0,
  comments_count integer not null default 0,
  status varchar(16) not null default 'visible' check (status in ('visible', 'hidden'))
);

create index if not exists idx_fiesta_photos_created on public.fiesta_photos (created_at desc);
create index if not exists idx_fiesta_photos_likes on public.fiesta_photos (likes_count desc);
create index if not exists idx_fiesta_photos_taken on public.fiesta_photos (taken_at asc);
create index if not exists idx_fiesta_photos_guest on public.fiesta_photos (guest_token);

-- 4. Tabla de Likes (1 like único por dispositivo y foto)
create table if not exists public.fiesta_likes (
  photo_id uuid not null references public.fiesta_photos(id) on delete cascade,
  guest_token text not null,
  created_at timestamptz not null default now(),
  primary key (photo_id, guest_token)
);

-- 5. Tabla de Comentarios
create table if not exists public.fiesta_comments (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.fiesta_photos(id) on delete cascade,
  guest_token text not null,
  author_name varchar(60) not null,
  mesa_name varchar(60) not null default '',
  body varchar(200) not null,
  created_at timestamptz not null default now()
);

-- 6. Trigger para limitar cuota a máximo 10 fotos activas por dispositivo
create or replace function public.enforce_fiesta_photo_quota()
returns trigger
language plpgsql
as $$
declare
  v_active_count integer;
begin
  select count(*)
    into v_active_count
    from public.fiesta_photos
   where guest_token = NEW.guest_token
     and status = 'visible';

  if v_active_count >= 10 then
    raise exception 'Alcanzaste el límite de 10 fotos. Borra una foto tuya en Mis Fotos si deseas subir otra.';
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_enforce_fiesta_quota on public.fiesta_photos;
create trigger trg_enforce_fiesta_quota
before insert on public.fiesta_photos
for each row execute function public.enforce_fiesta_photo_quota();

-- 7. Triggers automáticos de contadores (likes_count y comments_count)
create or replace function public.sync_fiesta_likes_count()
returns trigger
language plpgsql
as $$
begin
  if (TG_OP = 'INSERT') then
    update public.fiesta_photos set likes_count = likes_count + 1 where id = NEW.photo_id;
    return NEW;
  elsif (TG_OP = 'DELETE') then
    update public.fiesta_photos set likes_count = greatest(0, likes_count - 1) where id = OLD.photo_id;
    return OLD;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_fiesta_likes on public.fiesta_likes;
create trigger trg_sync_fiesta_likes
after insert or delete on public.fiesta_likes
for each row execute function public.sync_fiesta_likes_count();

create or replace function public.sync_fiesta_comments_count()
returns trigger
language plpgsql
as $$
begin
  if (TG_OP = 'INSERT') then
    update public.fiesta_photos set comments_count = comments_count + 1 where id = NEW.photo_id;
    return NEW;
  elsif (TG_OP = 'DELETE') then
    update public.fiesta_photos set comments_count = greatest(0, comments_count - 1) where id = OLD.photo_id;
    return OLD;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_fiesta_comments on public.fiesta_comments;
create trigger trg_sync_fiesta_comments
after insert or delete on public.fiesta_comments
for each row execute function public.sync_fiesta_comments_count();

-- 8. RPC seguro para que cada autor pueda borrar únicamente sus propias fotos
create or replace function public.delete_own_fiesta_photo(p_photo_id uuid, p_guest_token text)
returns boolean
language plpgsql
security definer
as $$
declare
  v_deleted integer;
begin
  delete from public.fiesta_photos
   where id = p_photo_id
     and guest_token = p_guest_token;
  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

-- 9. Row Level Security (RLS)
alter table public.fiesta_guests enable row level security;
alter table public.fiesta_photos enable row level security;
alter table public.fiesta_likes enable row level security;
alter table public.fiesta_comments enable row level security;

drop policy if exists "Guests public select" on public.fiesta_guests;
create policy "Guests public select" on public.fiesta_guests for select using (true);
drop policy if exists "Guests public upsert" on public.fiesta_guests;
create policy "Guests public upsert" on public.fiesta_guests for insert with check (true);
drop policy if exists "Guests public update" on public.fiesta_guests;
create policy "Guests public update" on public.fiesta_guests for update using (true);

drop policy if exists "Photos public select" on public.fiesta_photos;
create policy "Photos public select" on public.fiesta_photos for select using (true);
drop policy if exists "Photos public insert" on public.fiesta_photos;
create policy "Photos public insert" on public.fiesta_photos for insert with check (true);
drop policy if exists "Photos public update" on public.fiesta_photos;
create policy "Photos public update" on public.fiesta_photos for update using (true);
drop policy if exists "Photos public delete" on public.fiesta_photos;
create policy "Photos public delete" on public.fiesta_photos for delete using (true);

drop policy if exists "Likes public select" on public.fiesta_likes;
create policy "Likes public select" on public.fiesta_likes for select using (true);
drop policy if exists "Likes public insert" on public.fiesta_likes;
create policy "Likes public insert" on public.fiesta_likes for insert with check (true);
drop policy if exists "Likes public delete" on public.fiesta_likes;
create policy "Likes public delete" on public.fiesta_likes for delete using (true);

drop policy if exists "Comments public select" on public.fiesta_comments;
create policy "Comments public select" on public.fiesta_comments for select using (true);
drop policy if exists "Comments public insert" on public.fiesta_comments;
create policy "Comments public insert" on public.fiesta_comments for insert with check (true);
drop policy if exists "Comments public delete" on public.fiesta_comments;
create policy "Comments public delete" on public.fiesta_comments for delete using (true);

-- Permisos explícitos para roles públicos del Data API
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.fiesta_guests to anon, authenticated;
grant select, insert, update, delete on public.fiesta_photos to anon, authenticated;
grant select, insert, update, delete on public.fiesta_likes to anon, authenticated;
grant select, insert, update, delete on public.fiesta_comments to anon, authenticated;
grant execute on function public.delete_own_fiesta_photo(uuid, text) to anon, authenticated;

-- 10. Activar Realtime para actualización automática en celulares y Modo TV
do $$
begin
  alter publication supabase_realtime add table public.fiesta_photos;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.fiesta_likes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.fiesta_comments;
exception when duplicate_object then null;
end $$;
