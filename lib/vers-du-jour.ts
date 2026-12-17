// Le vers du jour : un vrai vers, pris dans un calage, qui change chaque jour (côté serveur).
import {
  estReprise,
  finDuRepere,
  nombreDeMots,
  numerosDesVers,
  tempsDesMots,
  type Calage,
  type PageCalage,
} from "./calage";
import { chargerCalage, listerCalages } from "./calages-serveur";

export type VersDuJour = {
  slug: string;
  /** Page de la xassida, ouverte sur ce vers. */
  href: string;
  titre: string;
  titreArabe: string;
  kourel: string;
  dadj: string | null;
  numero: number;
  /** La page, réduite au seul rang du vers (rang 0). */
  page: PageCalage;
  debut: number;
  fin: number;
  /** Début et fin de chaque mot, en secondes dans l'enregistrement. */
  debuts: number[];
  fins: number[];
};

type Candidat = { calage: Calage; i: number; numero: number; mots: number };

/** Jour du calendrier (heure de Dakar = UTC), pour que tout le monde ait le même vers. */
export const numeroDuJour = (date: Date) => Math.floor(date.getTime() / 86_400_000);

export async function versDuJour(date = new Date()): Promise<VersDuJour | null> {
  const resumes = await listerCalages();
  const calages = (await Promise.all(resumes.map((r) => chargerCalage(r.slug)))).filter(
    (c): c is Calage => Boolean(c),
  );

  // Les vers chantés une première fois (pas les reprises), d'une durée raisonnable.
  const candidats: Candidat[] = [];
  for (const calage of calages) {
    const numeros = numerosDesVers(calage);
    calage.cues.forEach((cue, i) => {
      const rang = calage.pages[cue.page]?.rows[cue.row];
      const numero = numeros[cue.page]?.[cue.row];
      const duree = finDuRepere(calage, i) - cue.t;
      if (rang?.kind === "vers" && numero && !estReprise(calage, i) && duree >= 3 && duree <= 40)
        candidats.push({ calage, i, numero, mots: nombreDeMots(rang, calage.pages[cue.page]) });
    });
  }
  // De préférence un vers découpé en mots : c'est là qu'on voit chaque mot s'éclairer.
  const decoupes = candidats.filter((c) => c.mots >= 3);
  const liste = decoupes.length ? decoupes : candidats;
  if (!liste.length) return null;

  // Un pas premier pour que deux jours qui se suivent tombent loin l'un de l'autre.
  const { calage, i, numero } = liste[(numeroDuJour(date) * 7919) % liste.length];
  const cue = calage.cues[i];
  const page = calage.pages[cue.page];
  const { debuts, fins } = tempsDesMots(calage, i);
  const debut = cue.t;
  const version = calage.oeuvre ? `?version=${calage.slug}` : "";
  return {
    slug: calage.slug,
    href: `/khassidas/${calage.oeuvre ?? calage.slug}${version}#t=${debut}`,
    titre: calage.title,
    titreArabe: calage.titleArabic,
    kourel: calage.kourel,
    dadj: calage.dadj ?? null,
    numero,
    page: { ...page, rows: [page.rows[cue.row]] },
    debut,
    fin: finDuRepere(calage, i),
    debuts,
    fins,
  };
}
