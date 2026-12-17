// Range le calage d'une xassida (project.json de xassida-videos) dans data/calages/<slug>.json.
// Seules la géométrie des pages et les moments chantés sont gardés : ni son, ni image, ni nom de fichier source.
//
//   bun scripts/importer-calage.ts <chemin/vers/project.json> [--oeuvre <slug du catalogue>] [--dadj <nom du dadj>]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Calage, LigneCalage, RangCalage } from "../lib/calage";

const [fichier, ...options] = process.argv.slice(2);
if (!fichier) {
  console.error("Usage : bun scripts/importer-calage.ts <project.json> [--oeuvre <slug>] [--dadj <nom>]");
  process.exit(1);
}
const i = options.indexOf("--oeuvre");
const oeuvre = i >= 0 ? options[i + 1] : null;

const p = JSON.parse(await readFile(fichier, "utf8"));
if (p.format !== "xassida-calage/1") throw new Error(`${fichier} : format inconnu (${p.format})`);
const j = options.indexOf("--dadj");
const dadj: string | null = j >= 0 ? options[j + 1] : (p.dadj ?? null);

const ligne = (l: LigneCalage): LigneCalage => ({
  top: l.top,
  bottom: l.bottom,
  left: l.left,
  right: l.right,
  inkTop: l.inkTop,
  inkBottom: l.inkBottom,
  words: l.words,
  texte: l.texte,
});
const rang = (r: RangCalage): RangCalage => ({
  ...ligne(r),
  kind: r.kind,
  ...(r.parts?.length ? { parts: r.parts.map(ligne) } : {}),
});
const audio: string = p.sources?.audio ?? "";

const calage: Calage = {
  format: "xassida-calage/1",
  slug: p.slug,
  oeuvre,
  title: p.title,
  titleArabic: p.titleArabic,
  author: p.author,
  kourel: p.kourel,
  ...(dadj ? { dadj } : {}),
  source: /^https?:\/\//.test(audio) ? audio.replace(/\?si=.*$/, "") : null,
  audio: { duration: p.audio.duration },
  verseCount: p.verseCount,
  firstVerse: p.firstVerse ?? 1,
  pages: p.pages.map((g: { file: string; width: number; height: number; rows: RangCalage[] }) => ({
    file: g.file,
    width: g.width,
    height: g.height,
    rows: g.rows.map(rang),
  })),
  cues: p.cues,
  ...(p.wordCues?.length ? { wordCues: p.wordCues } : {}),
};

const sortie = path.join("data", "calages", `${calage.slug}.json`);
await mkdir(path.dirname(sortie), { recursive: true });
await writeFile(sortie, JSON.stringify(calage) + "\n");
console.log(`${sortie} : ${calage.verseCount} vers, ${calage.pages.length} pages, ${calage.cues.length} repères${oeuvre ? `, œuvre ${oeuvre}` : ""}`);
