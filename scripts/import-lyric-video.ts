// Importe le kit d'une vidéo « vers par vers » (MouridLab/xassida-videos) dans le bucket
// et dans `lyric_videos`. Sans --apply : simple vérification, rien n'est envoyé.
//
//   npm run import:video -- <dossier xassida-videos> <slug> [--khassida=<slug du catalogue>]
//     [--youtube=<url>] [--short-youtube=<url>] [--apply]
//
// La vidéo arrive NON publiée (is_verified=false, kourel_consent=false) : l'accord du kourel
// puis la validation se font dans Supabase, par l'équipe.
import { createReadStream } from "node:fs";
import { open, readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { createClient } from "@supabase/supabase-js";
import {
  LYRIC_VIDEO_FILES,
  lyricVideoObjectKey,
  lyricVideoRow,
  mp4MoovDuration,
  youtubeId,
  type KitManifest,
  type LyricVideoKind,
} from "../lib/lyric-videos";
import { deleteMedia, ensureBucket, minioBucket, minioClient } from "../lib/minio";

const args = process.argv.slice(2);
const flag = (name: string) =>
  args.find((value) => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const [videosRoot, slug] = args.filter((value) => !value.startsWith("--"));
if (!videosRoot || !slug) {
  console.error(
    "Usage : npm run import:video -- <dossier xassida-videos> <slug> [--khassida=…] [--youtube=…] [--short-youtube=…] [--apply]",
  );
  process.exit(1);
}
const apply = args.includes("--apply");
const root = resolve(videosRoot);
const kitDir = join(root, "out", slug);
const manifest = JSON.parse(
  await readFile(join(root, "public", "projects", slug, "project.json"), "utf8"),
) as KitManifest;

for (const [label, url] of [
  ["--youtube", flag("youtube")],
  ["--short-youtube", flag("short-youtube")],
] as const)
  if (url && !youtubeId(url)) throw new Error(`${label} : adresse YouTube illisible`);

const sizes: Partial<Record<LyricVideoKind, number>> = {};
for (const kind of Object.keys(LYRIC_VIDEO_FILES) as LyricVideoKind[]) {
  const info = await stat(join(kitDir, LYRIC_VIDEO_FILES[kind].file)).catch(() => null);
  if (info?.isFile()) sizes[kind] = info.size;
}
if (sizes.video === undefined)
  throw new Error(`${kitDir}/video.mp4 introuvable : rendre le kit d'abord`);

/** Durée de la vidéo, lue dans l'en-tête MP4 sans charger le fichier. */
async function videoDuration(path: string) {
  const file = await open(path, "r");
  try {
    const { size } = await file.stat();
    const header = Buffer.alloc(16);
    for (let at = 0; at + 8 <= size;) {
      await file.read(header, 0, 16, at);
      let box = header.readUInt32BE(0);
      const type = header.toString("latin1", 4, 8);
      if (box === 1) box = Number(header.readBigUInt64BE(8));
      if (type === "moov") {
        const moov = Buffer.alloc(box);
        await file.read(moov, 0, box, at);
        return mp4MoovDuration(moov);
      }
      if (box < 8) return null;
      at += box;
    }
    return null;
  } finally {
    await file.close();
  }
}
const duration = await videoDuration(join(kitDir, "video.mp4"));
const mo = (bytes = 0) => `${Math.round(bytes / 1024 / 1024)} Mo`;

console.log(`Mode : ${apply ? "IMPORT" : "VÉRIFICATION (ajouter --apply pour envoyer)"}`);
console.log(`Kit : ${manifest.title} — ${manifest.kourel ?? "kourel non nommé"} (${slug})`);
for (const kind of Object.keys(sizes) as LyricVideoKind[])
  console.log(`  ${LYRIC_VIDEO_FILES[kind].file.padEnd(14)} ${mo(sizes[kind])}`);
console.log(`  durée ${duration ? `${Math.round(duration)} s` : "inconnue"}`);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Variables Supabase serveur manquantes");
const db = createClient(url, key, { auth: { persistSession: false } });
const khassidaSlug = flag("khassida") ?? slug;
const { data: work, error: workError } = await db
  .from("khassidas")
  .select("id,title")
  .eq("slug", khassidaSlug)
  .single();
// PGRST116 : aucune ligne. Toute autre erreur vient de la connexion à Supabase.
if (workError && workError.code !== "PGRST116")
  throw new Error(`Supabase injoignable : ${workError.message}`);
if (!work)
  throw new Error(`Œuvre « ${khassidaSlug} » absente du catalogue : préciser --khassida=<slug>`);

const row = {
  ...lyricVideoRow(
    manifest,
    work.id,
    { video: sizes.video, short: sizes.short, poster: sizes.poster !== undefined },
    duration,
  ),
  bucket: minioBucket,
  youtube_url: flag("youtube") ?? null,
  short_youtube_url: flag("short-youtube") ?? null,
};
console.log(`Œuvre : ${work.title} → ${row.video_object_key.replace(/\/video\.mp4$/, "/")}`);
if (!apply) process.exit(0);

await ensureBucket();
const sent: string[] = [];
try {
  for (const kind of Object.keys(sizes) as LyricVideoKind[]) {
    const objectKey = lyricVideoObjectKey(work.id, slug, kind);
    process.stdout.write(`Envoi de ${LYRIC_VIDEO_FILES[kind].file}… `);
    await minioClient().send(
      new PutObjectCommand({
        Bucket: minioBucket,
        Key: objectKey,
        Body: createReadStream(join(kitDir, LYRIC_VIDEO_FILES[kind].file)),
        ContentLength: sizes[kind],
        ContentType: LYRIC_VIDEO_FILES[kind].mime,
        CacheControl: "private, max-age=3600",
      }),
    );
    sent.push(objectKey);
    console.log("ok");
  }
  // Un nouvel envoi remplace les fichiers : la vidéo repasse en relecture, l'accord reste.
  const { error } = await db
    .from("lyric_videos")
    .upsert(
      { ...row, is_verified: false, updated_at: new Date().toISOString() },
      { onConflict: "slug" },
    );
  if (error) throw error;
} catch (error) {
  for (const objectKey of sent) await deleteMedia(objectKey).catch(() => undefined);
  throw error;
}
console.log(
  "✓ Importé, non publié. Pour publier : kourel_consent=true (accord écrit du kourel), puis is_verified=true.",
);
console.log(`  Les fichiers locaux de ${kitDir} peuvent ensuite être supprimés.`);
