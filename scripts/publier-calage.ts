// Met en ligne les pages et l'enregistrement d'un calage : copie, à l'intérieur du stockage,
// depuis le coffre de xassida-videos vers le bucket des médias (calages/<slug>/…). Rien ne passe par le poste.
//
//   bun --env-file=.env.local scripts/publier-calage.ts <slug> [--sans-son] [--appliquer]
//
// Sans --appliquer, le script dit seulement ce qu'il copierait.
// ⚠️ Droits : l'enregistrement appartient au kourel, les pages à leur éditeur. Ne publier qu'avec leur accord
// (--sans-son publie seulement les pages).
import { CopyObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { minioBucket, minioClient } from "../lib/minio";
import { chargerCalage, cleMedia } from "../lib/calages-serveur";

const [slug, ...options] = process.argv.slice(2);
if (!slug) {
  console.error("Usage : bun --env-file=.env.local scripts/publier-calage.ts <slug> [--sans-son] [--appliquer]");
  process.exit(1);
}
const appliquer = options.includes("--appliquer");
const sansSon = options.includes("--sans-son");
const SOURCE = process.env.CALAGES_SOURCE_BUCKET ?? "xassida-atelier";
const PREFIXE = process.env.CALAGES_SOURCE_PREFIXE ?? "xassida-videos/public/projects";

const calage = await chargerCalage(slug);
if (!calage) throw new Error(`data/calages/${slug}.json introuvable`);
const fichiers = [...calage.pages.map((p) => p.file), ...(sansSon ? [] : ["audio.mp3"])];

const s3 = minioClient();
// Une liste (opération légère) suffit pour savoir ce qui existe des deux côtés.
async function lister(bucket: string, prefixe: string) {
  const tailles = new Map<string, number>();
  let jeton: string | undefined;
  do {
    const r = await s3.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: prefixe, ContinuationToken: jeton }));
    for (const o of r.Contents ?? []) if (o.Key) tailles.set(o.Key.slice(prefixe.length), o.Size ?? 0);
    jeton = r.IsTruncated ? r.NextContinuationToken : undefined;
  } while (jeton);
  return tailles;
}
const source = await lister(SOURCE, `${PREFIXE}/${slug}/`);
const deja = await lister(minioBucket, `calages/${slug}/`);

let manquants = 0;
for (const f of fichiers) {
  const taille = source.get(f);
  if (taille === undefined) {
    console.log(`absent du coffre  ${f}`);
    manquants++;
    continue;
  }
  if (deja.get(f) === taille) {
    console.log(`déjà en ligne     ${f}`);
    continue;
  }
  if (!appliquer) {
    console.log(`à copier          ${f} (${(taille / 1e6).toFixed(1)} Mo)`);
    continue;
  }
  await s3.send(
    new CopyObjectCommand({
      Bucket: minioBucket,
      Key: cleMedia(slug, f),
      CopySource: encodeURI(`${SOURCE}/${PREFIXE}/${slug}/${f}`),
      CacheControl: "public, max-age=86400",
      MetadataDirective: "REPLACE",
      ContentType: f.endsWith(".mp3") ? "audio/mpeg" : "image/png",
    }),
  );
  console.log(`copié             ${f}`);
}
if (!appliquer) console.log("\nRien n'a été copié : relancer avec --appliquer.");
if (manquants) process.exitCode = 1;
