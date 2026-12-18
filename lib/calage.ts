// Calage d'une xassida (format xassida-calage/1, produit par l'outil de calage MouridLab) :
// où sont les vers et les mots sur chaque page, et à quel moment le kourel les chante.
// Fonctions pures, utilisées par le serveur et par le lecteur.

/** Une ligne imprimée (en pixels de la page). */
export type LigneCalage = {
  top: number;
  bottom: number;
  left?: number;
  right?: number;
  inkTop?: number;
  inkBottom?: number;
  /** Mots, de droite à gauche : [gauche, droite] en pixels. */
  words?: [number, number][];
  /** Texte arabe lu automatiquement (OCR), non relu. */
  texte?: string;
};
/** Une ligne du document, ou un vers sur plusieurs lignes imprimées (`parts`, de haut en bas). */
export type RangCalage = LigneCalage & { kind: "vers" | "texte"; parts?: LigneCalage[] };
export type PageCalage = { file: string; width: number; height: number; rows: RangCalage[] };
/** Repère : à l'instant t, le kourel commence la ligne `row` de la page `page` (page -1 : avant le texte). */
export type Repere = { t: number; page: number; row: number };
/** Mot calé à la main : à l'instant t, le mot n° `word` (ordre de lecture) commence. */
export type RepereMot = Repere & { word: number };

export type Calage = {
  format: "xassida-calage/1";
  slug: string;
  /** Slug de l'œuvre correspondante dans le catalogue, si elle y est. */
  oeuvre?: string | null;
  title: string;
  titleArabic: string;
  author: string;
  kourel: string;
  /** Dadj : la manière (l'air) dont le kourel chante, s'il est connu. */
  dadj?: string | null;
  /** Lien public de l'enregistrement (YouTube…), s'il existe. */
  source?: string | null;
  audio: { duration: number };
  verseCount: number;
  firstVerse?: number;
  pages: PageCalage[];
  cues: Repere[];
  wordCues?: RepereMot[];
};

/** Ce que l'accueil et le catalogue montrent d'un calage. */
export type ResumeCalage = {
  slug: string;
  oeuvre: string | null;
  titre: string;
  titreArabe: string;
  kourel: string;
  dadj: string | null;
  vers: number;
  duree: number;
  /** Mots chantés, chacun synchronisé sur l'enregistrement. */
  mots: number;
};

export function resumer(c: Calage): ResumeCalage {
  return {
    slug: c.slug,
    oeuvre: c.oeuvre ?? null,
    titre: c.title,
    titreArabe: c.titleArabic,
    kourel: c.kourel,
    dadj: c.dadj ?? null,
    vers: c.verseCount,
    duree: c.audio.duration,
    mots: motsChantes(c),
  };
}

/** Nombre de mots des lignes chantées (chaque ligne comptée une fois, même reprise). */
export function motsChantes(c: Calage) {
  const vues = new Set<string>();
  let n = 0;
  for (const r of c.cues) {
    const cle = `${r.page}:${r.row}`;
    const page = c.pages[r.page];
    if (r.page < 0 || !page?.rows[r.row] || vues.has(cle)) continue;
    vues.add(cle);
    n += nombreDeMots(page.rows[r.row], page);
  }
  return n;
}

/** Lignes imprimées d'un rang (un vers peut s'étendre sur plusieurs lignes). */
export function lignesDuRang(rang: RangCalage): LigneCalage[] {
  return rang.parts?.length ? rang.parts : [rang];
}

/** Bords d'une ligne, avec repli sur la largeur de la page. */
export function bords(ligne: LigneCalage, page: PageCalage) {
  const gauche = ligne.left ?? Math.min(...(ligne.words ?? [[0, 0]]).map((m) => m[0]));
  const droite = ligne.right ?? Math.max(...(ligne.words ?? [[page.width, page.width]]).map((m) => m[1]));
  return {
    gauche,
    droite: droite > gauche ? droite : page.width,
    haut: ligne.inkTop ?? ligne.top,
    bas: ligne.inkBottom ?? ligne.bottom,
  };
}

/** Mots d'une ligne ; une ligne sans mots découpés compte pour un seul mot. */
export function motsDeLaLigne(ligne: LigneCalage, page: PageCalage): [number, number][] {
  if (ligne.words?.length) return ligne.words;
  const { gauche, droite } = bords(ligne, page);
  return [[gauche, droite]];
}

export function nombreDeMots(rang: RangCalage, page: PageCalage) {
  return lignesDuRang(rang).reduce((n, l) => n + motsDeLaLigne(l, page).length, 0);
}

/** Durée habituelle d'un vers, pour le dernier repère (qui n'a pas de suivant). */
export function dureeHabituelle(c: Calage) {
  const d = c.cues
    .slice(1)
    .map((r, i) => r.t - c.cues[i].t)
    .filter((x) => x > 1)
    .sort((a, b) => a - b);
  return d[Math.floor(d.length / 2)] ?? 10;
}

/** Fin du repère `i` : le suivant, ou la durée habituelle d'un vers pour le dernier. */
export function finDuRepere(c: Calage, i: number) {
  const r = c.cues[i];
  return c.cues[i + 1]?.t ?? Math.min(c.audio.duration, r.t + dureeHabituelle(c));
}

/** Indice du repère en cours au temps t (-1 avant le premier). */
export function repereA(c: Calage, t: number) {
  let i = -1;
  for (let k = 0; k < c.cues.length && c.cues[k].t <= t; k++) i = k;
  return i;
}

/** Numéro (1…n) de chaque vers, par page puis par rang ; null pour les lignes de texte. */
export function numerosDesVers(c: Calage): (number | null)[][] {
  let n = (c.firstVerse ?? 1) - 1;
  return c.pages.map((p) => p.rows.map((r) => (r.kind === "vers" ? ++n : null)));
}

/** Le repère `i` est-il une reprise (vers déjà chanté plus tôt) ? */
export function estReprise(c: Calage, i: number) {
  const r = c.cues[i];
  if (!r || r.page < 0) return false;
  return c.cues.slice(0, i).some((x) => x.page === r.page && x.row === r.row);
}

/**
 * Début et fin de chaque mot pendant le repère `i`.
 * Le premier mot part avec le vers ; les mots calés à la main servent de points d'appui ;
 * les autres sont répartis entre eux. Une reprise sans mots calés reprend le rythme d'un autre
 * passage du même vers. Sans aucun mot calé, les mots se partagent la durée du vers.
 */
export function tempsDesMots(c: Calage, i: number): { debuts: number[]; fins: number[] } {
  const r = c.cues[i];
  const page = c.pages[r?.page];
  const rang = page?.rows[r.row];
  if (!r || !page || !rang) return { debuts: [], fins: [] };
  const n = nombreDeMots(rang, page);
  const debut = r.t;
  const fin = finDuRepere(c, i);

  const passage = (k: number) => {
    const cue = c.cues[k];
    const f = finDuRepere(c, k);
    const mots = (c.wordCues ?? []).filter(
      (m) => m.page === cue.page && m.row === cue.row && m.t >= cue.t && m.t < f,
    );
    return { debut: cue.t, fin: f, mots };
  };
  let connus = passage(i).mots.map((m) => ({ mot: m.word, t: m.t }));
  if (!connus.length) {
    const autre = c.cues
      .map((cue, k) => (k !== i && cue.page === r.page && cue.row === r.row ? passage(k) : null))
      .find((p) => p && p.mots.length);
    if (autre) {
      const echelle = (fin - debut) / (autre.fin - autre.debut || 1);
      connus = autre.mots.map((m) => ({ mot: m.word, t: debut + (m.t - autre.debut) * echelle }));
    }
  }

  // Points d'appui : le mot 0 au début du vers, les mots calés, puis la fin du vers.
  const appuis = [{ mot: 0, t: debut }, ...connus.filter((a) => a.mot > 0 && a.mot < n)]
    .sort((a, b) => a.mot - b.mot)
    .filter((a, k, liste) => k === 0 || a.mot !== liste[k - 1].mot);
  const finChant = Math.max(appuis[appuis.length - 1].t + 0.3, fin - 0.25);
  appuis.push({ mot: n, t: finChant });

  const debuts: number[] = [];
  for (let a = 0; a + 1 < appuis.length; a++) {
    const de = appuis[a],
      vers = appuis[a + 1];
    for (let m = de.mot; m < vers.mot; m++)
      debuts[m] = de.t + ((vers.t - de.t) * (m - de.mot)) / (vers.mot - de.mot);
  }
  const fins = debuts.map((d, m) => Math.min(fin, m + 1 < n ? debuts[m + 1] : finChant));
  return { debuts, fins };
}

/** Avancement (0 → 1) de chaque mot au temps t pendant le repère `i`. */
export function avancementDesMots(temps: { debuts: number[]; fins: number[] }, t: number) {
  return temps.debuts.map((d, m) => {
    const f = temps.fins[m];
    if (t <= d) return 0;
    if (t >= f) return 1;
    return (t - d) / (f - d || 1);
  });
}

export function formatDuree(secondes: number) {
  const s = Math.max(0, Math.floor(secondes));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}
