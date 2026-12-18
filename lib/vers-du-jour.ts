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

/** Les vers qui peuvent être montrés : chantés une première fois (pas les reprises), d'une durée
 *  raisonnable, de préférence découpés en mots (c'est là qu'on voit chaque mot s'éclairer). */
async function candidats(): Promise<Candidat[]> {
  const resumes = await listerCalages();
  const calages = (await Promise.all(resumes.map((r) => chargerCalage(r.slug)))).filter(
    (c): c is Calage => Boolean(c),
  );
  const tous: Candidat[] = [];
  for (const calage of calages) {
    const numeros = numerosDesVers(calage);
    calage.cues.forEach((cue, i) => {
      const rang = calage.pages[cue.page]?.rows[cue.row];
      const numero = numeros[cue.page]?.[cue.row];
      const duree = finDuRepere(calage, i) - cue.t;
      if (rang?.kind === "vers" && numero && !estReprise(calage, i) && duree >= 3 && duree <= 40)
        tous.push({ calage, i, numero, mots: nombreDeMots(rang, calage.pages[cue.page]) });
    });
  }
  const decoupes = tous.filter((c) => c.mots >= 3);
  return decoupes.length ? decoupes : tous;
}

function versDe({ calage, i, numero }: Candidat): VersDuJour {
  const cue = calage.cues[i];
  const page = calage.pages[cue.page];
  const { debuts, fins } = tempsDesMots(calage, i);
  const version = calage.oeuvre ? `?version=${calage.slug}` : "";
  return {
    slug: calage.slug,
    href: `/khassidas/${calage.oeuvre ?? calage.slug}${version}#t=${cue.t}`,
    titre: calage.title,
    titreArabe: calage.titleArabic,
    kourel: calage.kourel,
    dadj: calage.dadj ?? null,
    numero,
    page: { ...page, rows: [page.rows[cue.row]] },
    debut: cue.t,
    fin: finDuRepere(calage, i),
    debuts,
    fins,
  };
}

/** Un pas premier, pour que deux jours qui se suivent tombent loin l'un de l'autre. */
const choisir = <T,>(liste: T[], jour: number, sel = 0) => liste[((jour + sel) * 7919) % liste.length];

export async function versDuJour(date = new Date()): Promise<VersDuJour | null> {
  const liste = await candidats();
  return liste.length ? versDe(choisir(liste, numeroDuJour(date))) : null;
}

/** Un vers de chaque xassida calée, pour le défilé de l'accueil (change aussi chaque jour). */
export async function versQuiDefilent(date = new Date()): Promise<VersDuJour[]> {
  const liste = await candidats();
  const jour = numeroDuJour(date);
  const parCalage = new Map<string, Candidat[]>();
  for (const c of liste) parCalage.set(c.calage.slug, [...(parCalage.get(c.calage.slug) ?? []), c]);
  return [...parCalage.values()].map((siens) => versDe(choisir(siens, jour, 1)));
}
