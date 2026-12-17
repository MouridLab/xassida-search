// Lecture des calages rangés dans data/calages/<slug>.json (côté serveur seulement).
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { resumer, type Calage, type ResumeCalage } from "./calage";

const DOSSIER = path.join(process.cwd(), "data", "calages");
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function chargerCalage(slug: string): Promise<Calage | null> {
  if (!SLUG.test(slug)) return null;
  try {
    const calage = JSON.parse(await readFile(path.join(DOSSIER, `${slug}.json`), "utf8")) as Calage;
    return calage.format === "xassida-calage/1" ? calage : null;
  } catch {
    return null;
  }
}

export async function listerCalages(): Promise<ResumeCalage[]> {
  let fichiers: string[] = [];
  try {
    fichiers = (await readdir(DOSSIER)).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
  const calages = await Promise.all(fichiers.map((f) => chargerCalage(f.slice(0, -5))));
  return calages
    .filter((c): c is Calage => Boolean(c))
    .map(resumer)
    .sort((a, b) => a.titre.localeCompare(b.titre, "fr"));
}

/** Calage associé à une œuvre du catalogue, s'il existe. */
export async function calageDeLOeuvre(oeuvre: string): Promise<ResumeCalage | null> {
  return (await listerCalages()).find((c) => c.oeuvre === oeuvre) ?? null;
}

/** Fichiers qu'un calage a le droit de servir : ses pages et son enregistrement. */
export function fichiersAutorises(calage: Calage) {
  return new Set([...calage.pages.map((p) => p.file), "audio.mp3"]);
}

/** Clé du fichier dans le stockage des médias. */
export const cleMedia = (slug: string, fichier: string) => `calages/${slug}/${fichier}`;
