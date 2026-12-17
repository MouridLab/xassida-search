import { describe, expect, it } from "vitest";
import {
  avancementDesMots,
  estReprise,
  finDuRepere,
  formatDuree,
  numerosDesVers,
  repereA,
  tempsDesMots,
  type Calage,
} from "../lib/calage";
import muqadimat from "../data/calages/muqadimatul-amdah.json";

const mots = (n: number) => Array.from({ length: n }, (_, k) => [1000 - (k + 1) * 100, 1000 - k * 100 - 10] as [number, number]);

const calage: Calage = {
  format: "xassida-calage/1",
  slug: "essai",
  title: "Essai",
  titleArabic: "",
  author: "",
  kourel: "",
  audio: { duration: 60 },
  verseCount: 2,
  pages: [
    {
      file: "page-1.png",
      width: 1000,
      height: 1400,
      rows: [
        { kind: "texte", top: 0, bottom: 100, left: 0, right: 1000 },
        { kind: "vers", top: 100, bottom: 200, left: 0, right: 1000, words: mots(4) },
        { kind: "vers", top: 200, bottom: 300, left: 0, right: 1000, words: mots(2) },
      ],
    },
  ],
  cues: [
    { t: 0, page: -1, row: -1 },
    { t: 2, page: 0, row: 1 },
    { t: 10, page: 0, row: 2 },
    { t: 14, page: 0, row: 1 },
  ],
  wordCues: [{ t: 8, page: 0, row: 1, word: 3 }],
};

describe("calage", () => {
  it("trouve le repère en cours et sa fin", () => {
    expect(repereA(calage, 1)).toBe(0);
    expect(repereA(calage, 2)).toBe(1);
    expect(repereA(calage, 11)).toBe(2);
    expect(finDuRepere(calage, 1)).toBe(10);
    // Le dernier repère dure le temps habituel d'un vers, sans dépasser l'enregistrement.
    expect(finDuRepere(calage, 3)).toBeGreaterThan(14);
    expect(finDuRepere(calage, 3)).toBeLessThanOrEqual(60);
  });

  it("numérote les vers sans compter les lignes de texte", () => {
    expect(numerosDesVers(calage)).toEqual([[null, 1, 2]]);
  });

  it("reconnaît une reprise", () => {
    expect(estReprise(calage, 1)).toBe(false);
    expect(estReprise(calage, 3)).toBe(true);
  });

  it("répartit les mots entre les mots calés", () => {
    const { debuts, fins } = tempsDesMots(calage, 1);
    expect(debuts).toEqual([2, 4, 6, 8]);
    expect(fins[0]).toBe(4);
    expect(fins[3]).toBeLessThanOrEqual(10);
  });

  it("partage la durée du vers quand aucun mot n'est calé", () => {
    const { debuts } = tempsDesMots(calage, 2);
    expect(debuts[0]).toBe(10);
    expect(debuts[1]).toBeGreaterThan(10);
    expect(debuts[1]).toBeLessThan(14);
  });

  it("donne à une reprise le rythme d'un autre passage du même vers", () => {
    const { debuts } = tempsDesMots(calage, 3);
    expect(debuts[0]).toBe(14);
    expect(debuts).toHaveLength(4);
    expect(debuts.every((d, k) => k === 0 || d > debuts[k - 1])).toBe(true);
  });

  it("fait avancer chaque mot de 0 à 1", () => {
    const temps = tempsDesMots(calage, 1);
    expect(avancementDesMots(temps, 5)).toEqual([1, 0.5, 0, 0]);
  });

  it("suit le vrai calage de Muqadimatul Amdah", () => {
    const m = muqadimat as Calage;
    for (let i = 1; i < m.cues.length; i++) {
      const { debuts, fins } = tempsDesMots(m, i);
      expect(debuts.length).toBeGreaterThan(0);
      expect(debuts.every((d, k) => Number.isFinite(d) && fins[k] >= d)).toBe(true);
    }
  });

  it("écrit les durées", () => {
    expect(formatDuree(75)).toBe("1:15");
    expect(formatDuree(2508)).toBe("41:48");
    expect(formatDuree(3725)).toBe("1:02:05");
  });
});

describe("mots chantés", () => {
  it("compte chaque ligne chantée une fois", async () => {
    const { motsChantes } = await import("../lib/calage");
    // Vers 1 (4 mots) chanté deux fois, vers 2 (2 mots) une fois.
    expect(motsChantes(calage)).toBe(6);
  });
});
