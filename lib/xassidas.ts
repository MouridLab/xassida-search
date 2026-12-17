// Une xassida = une seule page : sa fiche du catalogue et, si elle existe, son calage (lire et écouter).
// Côté serveur seulement.
import { access } from "node:fs/promises";
import path from "node:path";
import { getCatalog } from "./catalog";
import { listerCalages, chargerCalage } from "./calages-serveur";
import { normalizeSearch } from "./normalize";
import { isConfigured, publicServerClient } from "./supabase";
import type { Calage } from "./calage";
import type { Chunk } from "@/types/database";

/** Une ligne de la liste de l'accueil. */
export type EntreeXassida = {
  slug: string;
  titre: string;
  titreArabe: string | null;
  detail: string;
  /** Durée de l'enregistrement calé, en secondes, si on peut l'écouter vers par vers. */
  ecoute: number | null;
  /** Ce qu'il y a d'autre : « Audio », « PDF »… */
  contenu: string;
  /** Texte où chercher (titres, autres noms), déjà normalisé. */
  recherche: string;
};

/** Ce qui est déjà synchronisé, pour l'accueil. */
/** Un kourel dont on entend la voix, et ce qu'il chante ici. */
export type Voix = { nom: string; initiales: string; image: string | null };

/** « Kourel 1 HT Rufisque » → « kourel-1-ht-rufisque » : nom du fichier de son image. */
export const fichierDuKourel = (nom: string) =>
  nom
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Photo ou logo du kourel, s'il a été déposé dans public/images/kourels/ (avec son accord). */
async function imageDuKourel(nom: string): Promise<string | null> {
  const base = fichierDuKourel(nom);
  for (const ext of ["webp", "jpg", "jpeg", "png"]) {
    const fichier = `images/kourels/${base}.${ext}`;
    try {
      await access(path.join(process.cwd(), "public", fichier));
      return `/${fichier}`;
    } catch {
      /* pas cette extension */
    }
  }
  return null;
}

export type Chiffres = { vers: number; mots: number; secondes: number; kourels: number; voix: Voix[] };

/** « Kourel 1 HT Rufisque » → « Kourel », « 1 HT Rufisque » ; initiales « HR ». */
export function partiesDuKourel(nom: string): { reste: string; initiales: string } {
  const reste = nom.replace(/^\s*(kourel|kurel)\s*/i, "").trim() || nom;
  const mots = reste.split(/[\s,\-–]+/).filter((m) => /^\p{Lu}/u.test(m));
  const initiales = (mots.length ? mots : [reste])
    .slice(0, 2)
    .map((m) => m.normalize("NFD").replace(/\p{M}/gu, "")[0])
    .join("")
    .toUpperCase();
  return { reste, initiales };
}

export async function chiffresDuChant(): Promise<Chiffres> {
  const calages = await listerCalages();
  return {
    vers: calages.reduce((n, c) => n + c.vers, 0),
    mots: calages.reduce((n, c) => n + c.mots, 0),
    secondes: calages.reduce((n, c) => n + c.duree, 0),
    kourels: new Set(calages.map((c) => c.kourel)).size,
    voix: await Promise.all(
      [...new Set(calages.map((c) => c.kourel))]
        .sort((a, b) => a.localeCompare(b, "fr"))
        .map(async (nom) => ({ nom, initiales: partiesDuKourel(nom).initiales, image: await imageDuKourel(nom) })),
    ),
  };
}

export async function listeDesXassidas(): Promise<EntreeXassida[]> {
  const [{ works, stats }, calages] = await Promise.all([getCatalog(), listerCalages()]);
  const parOeuvre = new Map(calages.filter((c) => c.oeuvre).map((c) => [c.oeuvre!, c]));
  const entrees: EntreeXassida[] = works.map((k) => {
    const c = parOeuvre.get(k.slug);
    const s = stats[k.id] ?? {};
    const vers = c?.vers ?? s.verses;
    return {
      slug: k.slug,
      titre: k.title,
      titreArabe: k.arabic_title ?? c?.titreArabe ?? null,
      detail: [vers ? `${vers} vers` : null, c?.kourel ?? k.themes?.[0] ?? null].filter(Boolean).join(" · "),
      ecoute: c?.duree ?? null,
      contenu: s.hasAudio ? "Audio" : s.hasPdf ? "PDF" : s.verses ? "Texte" : "Fiche",
      recherche: normalizeSearch([k.title, k.arabic_title, ...(k.aliases ?? [])].filter(Boolean).join(" ")),
    };
  });
  // Les calages dont l'œuvre n'est pas (encore) au catalogue ont aussi leur page.
  const auCatalogue = new Set(works.map((k) => k.slug));
  for (const c of calages) {
    if (c.oeuvre && auCatalogue.has(c.oeuvre)) continue;
    entrees.push({
      slug: c.slug,
      titre: c.titre,
      titreArabe: c.titreArabe,
      detail: `${c.vers} vers · ${c.kourel}`,
      ecoute: c.duree,
      contenu: "",
      recherche: normalizeSearch(`${c.titre} ${c.titreArabe}`),
    });
  }
  return entrees.sort(
    (a, b) => Number(b.ecoute !== null) - Number(a.ecoute !== null) || a.titre.localeCompare(b.titre, "fr"),
  );
}

export type Document = { titre: string; detail: string; url: string };
export type Voisine = { slug: string; titre: string; titreArabe: string | null };

/** Tout ce que la page d'une xassida affiche. */
export type Xassida = {
  slug: string;
  titre: string;
  titreArabe: string | null;
  auteur: string;
  vers: number | null;
  description: string | null;
  themes: string[];
  autresNoms: string[];
  source: string | null;
  reluPar: string | null;
  texte: Pick<Chunk, "id" | "arabic_text" | "transcription" | "french_translation" | "verse_start" | "verse_end">[];
  pdf: string | null;
  audio: string | null;
  youtube: string | null;
  documents: Document[];
  voisines: Voisine[];
  calage: Calage | null;
  /** Toutes les versions chantées de l'œuvre (un kourel, un dadj) ; celle affichée est `calage`. */
  versions: Version[];
};

export type Version = { slug: string; kourel: string; dadj: string | null; duree: number };

const AUTEUR = "Cheikh Ahmadou Bamba";

export async function chargerXassida(slug: string, version?: string): Promise<Xassida | null> {
  const calages = await listerCalages();
  const siennes = calages.filter((c) => c.oeuvre === slug);
  if (!siennes.length) siennes.push(...calages.filter((c) => c.slug === slug && !c.oeuvre));
  const resume = siennes.find((c) => c.slug === version) ?? siennes[0];
  const calage = resume ? await chargerCalage(resume.slug) : null;
  const versions: Version[] = siennes.map((c) => ({ slug: c.slug, kourel: c.kourel, dadj: c.dadj, duree: c.duree }));

  const db = isConfigured ? publicServerClient() : null;
  const { data: k } = db
    ? await db.from("khassidas").select("*").eq("slug", slug).eq("is_verified", true).maybeSingle()
    : { data: null };

  if (!k) {
    if (!calage) return null;
    return {
      slug,
      titre: calage.title,
      titreArabe: calage.titleArabic,
      auteur: calage.author || AUTEUR,
      vers: calage.verseCount,
      description: null,
      themes: [],
      autresNoms: [],
      source: null,
      reluPar: null,
      texte: [],
      pdf: null,
      audio: null,
      youtube: null,
      documents: [],
      voisines: [],
      calage,
      versions,
    };
  }

  const [{ data: chunks }, { data: media }, { data: editions }, { data: autres }] = await Promise.all([
    db!
      .from("khassida_chunks")
      .select("id,arabic_text,transcription,french_translation,verse_start,verse_end")
      .eq("khassida_id", k.id)
      .eq("validation_status", "verified")
      .order("verse_start")
      .limit(400),
    db!.from("media_assets").select("id,kind,provider,external_url").eq("khassida_id", k.id).eq("is_primary", true),
    db!
      .from("khassida_editions")
      .select("id,language,edition_kind,title,translator,publisher,publication_year")
      .eq("khassida_id", k.id)
      .eq("validation_status", "verified")
      .order("language"),
    db!.from("khassidas").select("slug,title,arabic_title,themes").eq("is_verified", true).neq("id", k.id).limit(200),
  ]);
  const lien = (kind: string, repli: string | null) => {
    const m = media?.find((x) => x.kind === kind);
    if (!m) return repli;
    return m.provider === "external" ? m.external_url : `/api/media/${m.id}`;
  };
  const audio = lien("audio", k.audio_url);
  const youtube = idYoutube(audio);
  const memeTheme = (t: string[]) => t.some((x) => k.themes.some((y: string) => normalizeSearch(x) === normalizeSearch(y)));

  return {
    slug: k.slug,
    titre: k.title,
    titreArabe: k.arabic_title ?? calage?.titleArabic ?? null,
    auteur: AUTEUR,
    vers: calage?.verseCount ?? k.verse_count ?? null,
    description: k.description,
    themes: k.themes ?? [],
    autresNoms: k.aliases ?? [],
    source: k.source_name,
    reluPar: k.validated_by,
    texte: chunks ?? [],
    pdf: lien("pdf", k.pdf_url),
    audio: youtube ? null : audio,
    youtube,
    documents: (editions ?? []).map((e) => ({
      titre: e.title || `Édition ${e.language.toUpperCase()}`,
      detail: [
        e.edition_kind === "translation" ? "Traduction" : e.edition_kind === "transcription" ? "Transcription" : "Original",
        e.translator,
        e.publisher,
        e.publication_year,
      ]
        .filter(Boolean)
        .join(" · "),
      url: `/api/edition-media/${e.id}`,
    })),
    voisines: (autres ?? [])
      .filter((a) => memeTheme(a.themes ?? []))
      .slice(0, 4)
      .map((a) => ({ slug: a.slug, titre: a.title, titreArabe: a.arabic_title })),
    calage,
    versions,
  };
}

export function idYoutube(valeur: string | null | undefined) {
  if (!valeur) return null;
  try {
    const url = new URL(valeur);
    if (url.hostname === "youtu.be") return url.pathname.slice(1) || null;
    if (url.hostname.includes("youtube.com")) return url.searchParams.get("v") || url.pathname.split("/").pop() || null;
  } catch {
    return null;
  }
  return null;
}
