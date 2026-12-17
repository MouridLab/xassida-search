-- Vidéos « vers par vers » produites par MouridLab/xassida-videos.
-- Les fichiers restent dans le bucket privé (MinIO ou stockage S3 distant) ;
-- la table ne garde que les clés d'objet. Une vidéo n'est publique qu'une fois
-- l'accord du kourel enregistré ET la vidéo validée.
create table public.lyric_videos (
  id uuid primary key default gen_random_uuid(),
  khassida_id uuid not null references public.khassidas(id) on delete cascade,
  slug text not null unique,
  title text not null,
  kourel text not null,
  bucket text not null,
  video_object_key text not null,
  video_file_size bigint,
  short_object_key text,
  poster_object_key text,
  duration_seconds numeric(8, 2),
  youtube_url text,
  short_youtube_url text,
  audio_source_url text,
  kourel_consent boolean not null default false,
  is_verified boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lyric_videos_consent_before_publication check (not is_verified or kourel_consent)
);

create index lyric_videos_khassida on public.lyric_videos(khassida_id) where is_verified;

alter table public.lyric_videos enable row level security;
create policy "vidéos validées des œuvres publiées visibles" on public.lyric_videos
  for select using (
    (is_verified and exists(select 1 from public.khassidas k where k.id = khassida_id and k.is_verified))
    or public.is_staff()
  );
create policy "équipe gère les vidéos" on public.lyric_videos
  for all using (public.is_staff()) with check (public.is_staff());
