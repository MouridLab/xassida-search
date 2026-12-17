// Dernière écoute dans le lecteur, gardée dans le navigateur pour « Reprendre où vous en étiez ».
export const CLE_DERNIERE_ECOUTE = "xassida-search:derniere-ecoute";

export type DerniereEcoute = { slug: string; titre: string; vers: number | null; t: number; date: string };

type Stockage = Pick<Storage, "getItem" | "setItem">;

export function lireDerniereEcoute(stockage: Stockage): DerniereEcoute | null {
  try {
    const v = JSON.parse(stockage.getItem(CLE_DERNIERE_ECOUTE) ?? "null");
    if (!v || typeof v.slug !== "string" || typeof v.titre !== "string" || typeof v.t !== "number") return null;
    if (!/^[a-z0-9-]+$/.test(v.slug) || v.t < 5) return null;
    return { slug: v.slug, titre: v.titre, vers: typeof v.vers === "number" ? v.vers : null, t: v.t, date: String(v.date ?? "") };
  } catch {
    return null;
  }
}

export function enregistrerDerniereEcoute(stockage: Stockage, ecoute: Omit<DerniereEcoute, "date">) {
  try {
    stockage.setItem(CLE_DERNIERE_ECOUTE, JSON.stringify({ ...ecoute, date: new Date().toISOString() }));
  } catch {
    /* stockage plein ou refusé : tant pis */
  }
}
