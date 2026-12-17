/**
 * Vidéos « vers par vers » (MouridLab/xassida-videos) : le kit d'un xassida chanté
 * (vidéo 16:9, Short 9:16, miniature) est rangé dans le bucket privé sous
 * `videos/{khassida_id}/{slug}/`, et décrit par une ligne de `lyric_videos`.
 */

export type LyricVideoKind = "video" | "short" | "poster";

export type LyricVideo = {
  id: string;
  slug: string;
  title: string;
  kourel: string;
  duration_seconds: number | null;
  youtube_url: string | null;
  short_youtube_url: string | null;
  short_object_key: string | null;
  poster_object_key: string | null;
};

/** Fichiers d'un kit xassida-videos : chemin dans `out/<slug>/`, type MIME, rôle. */
export const LYRIC_VIDEO_FILES: Record<LyricVideoKind, { file: string; mime: string }> = {
  video: { file: "video.mp4", mime: "video/mp4" },
  short: { file: "short.mp4", mime: "video/mp4" },
  poster: { file: "miniature.png", mime: "image/png" },
};

export function isLyricVideoKind(value: string): value is LyricVideoKind {
  return value in LYRIC_VIDEO_FILES;
}

/** Clé d'objet d'un fichier du kit dans le bucket. */
export function lyricVideoObjectKey(khassidaId: string, slug: string, kind: LyricVideoKind) {
  const safeSlug = slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-");
  if (!safeSlug.replace(/-/g, "")) throw new Error("Slug de vidéo invalide");
  return `videos/${khassidaId}/${safeSlug}/${LYRIC_VIDEO_FILES[kind].file}`;
}

/** Identifiant YouTube d'une adresse youtu.be, watch, embed ou shorts. */
export function youtubeId(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    let id: string | null | undefined = null;
    if (url.hostname === "youtu.be") id = url.pathname.slice(1).split("/")[0];
    else if (url.hostname.endsWith("youtube.com"))
      id =
        url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    return id && /^[\w-]{6,20}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

/**
 * Ce que la page d'une œuvre affiche pour une vidéo : le lecteur YouTube si la vidéo y est
 * publiée (aucun trafic sur notre stockage), sinon le fichier du bucket via une URL signée.
 */
export function lyricVideoSources(video: LyricVideo) {
  const route = (kind: LyricVideoKind) => `/api/lyric-videos/${video.id}/${kind}`;
  const embed = youtubeId(video.youtube_url);
  const shortEmbed = youtubeId(video.short_youtube_url);
  return {
    embed: embed ? `https://www.youtube-nocookie.com/embed/${embed}` : null,
    file: embed ? null : route("video"),
    poster: video.poster_object_key ? route("poster") : null,
    short: shortEmbed
      ? `https://www.youtube.com/shorts/${shortEmbed}`
      : video.short_object_key
        ? route("short")
        : null,
  };
}

/** Durée lisible : 41 min 56 s, 2 min 37 s, 54 s. */
export function formatDuration(seconds: number | null | undefined) {
  if (!seconds || seconds <= 0) return null;
  const total = Math.round(seconds),
    h = Math.floor(total / 3600),
    m = Math.floor((total % 3600) / 60),
    s = total % 60;
  if (h) return `${h} h ${String(m).padStart(2, "0")}`;
  if (m) return `${m} min ${String(s).padStart(2, "0")} s`;
  return `${s} s`;
}

/** Le strict nécessaire du `project.json` (format xassida-calage/1) d'un kit xassida-videos. */
export type KitManifest = {
  format?: string;
  slug: string;
  title: string;
  kourel?: string;
  sources?: { audio?: string };
};

/** Ligne `lyric_videos` à écrire pour un kit (hors champs de validation). */
export function lyricVideoRow(
  manifest: KitManifest,
  khassidaId: string,
  files: { video: number; short?: number; poster?: boolean },
  durationSeconds: number | null,
) {
  if (manifest.format && manifest.format !== "xassida-calage/1")
    throw new Error(`Format de paquet inconnu : ${manifest.format}`);
  if (!manifest.slug || !manifest.title) throw new Error("project.json sans slug ni titre");
  if (!manifest.kourel?.trim()) throw new Error("Le kourel doit être nommé avant l’import");
  const audio = manifest.sources?.audio;
  return {
    khassida_id: khassidaId,
    slug: manifest.slug,
    title: manifest.title,
    kourel: manifest.kourel.trim(),
    video_object_key: lyricVideoObjectKey(khassidaId, manifest.slug, "video"),
    video_file_size: files.video,
    short_object_key:
      files.short !== undefined ? lyricVideoObjectKey(khassidaId, manifest.slug, "short") : null,
    poster_object_key: files.poster
      ? lyricVideoObjectKey(khassidaId, manifest.slug, "poster")
      : null,
    duration_seconds: durationSeconds === null ? null : Math.round(durationSeconds * 100) / 100,
    audio_source_url: audio && /^https?:\/\//.test(audio) ? audio : null,
  };
}

/**
 * Durée d'un MP4 lue dans la boîte `mvhd` de `moov`, à partir des octets de `moov`
 * (en-tête compris). Renvoie null si la boîte est absente ou illisible.
 */
export function mp4MoovDuration(moov: Uint8Array) {
  const view = new DataView(moov.buffer, moov.byteOffset, moov.byteLength);
  for (let at = 8; at + 8 <= moov.byteLength;) {
    const size = view.getUint32(at);
    const type = String.fromCharCode(...moov.subarray(at + 4, at + 8));
    if (type === "mvhd") {
      const version = moov[at + 8];
      const timescale = view.getUint32(at + (version === 1 ? 28 : 20));
      const duration = version === 1 ? Number(view.getBigUint64(at + 32)) : view.getUint32(at + 24);
      return timescale ? duration / timescale : null;
    }
    if (size < 8) break;
    at += size;
  }
  return null;
}
