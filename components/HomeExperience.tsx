"use client";
// Accueil = une seule porte : chercher, puis la liste des xassidas. Un clic ouvre leur page.
import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play, Search } from "lucide-react";
import { lireDerniereEcoute, type DerniereEcoute } from "@/lib/derniere-ecoute";
import { normalizeSearch } from "@/lib/normalize";
import {
  hasUsefulReadingProgress,
  readLatestReadingProgress,
  type ReadingProgress,
} from "@/lib/reading-progress";
import type { EntreeXassida } from "@/lib/xassidas";
import styles from "./accueil.module.css";

export function HomeExperience({ xassidas }: { xassidas: EntreeXassida[] }) {
  const router = useRouter();
  const [requete, setRequete] = useState("");
  const [aEcouter, setAEcouter] = useState(false);
  const [lecture, setLecture] = useState<ReadingProgress | null>(null);
  const [ecoute, setEcoute] = useState<DerniereEcoute | null>(null);

  useEffect(() => {
    const saved = readLatestReadingProgress(window.localStorage);
    setLecture(hasUsefulReadingProgress(saved) ? saved : null);
    setEcoute(lireDerniereEcoute(window.localStorage));
  }, []);

  const visibles = useMemo(() => {
    const q = normalizeSearch(requete.trim());
    return xassidas.filter(
      (x) => (!aEcouter || x.ecoute !== null || x.contenu === "Audio") && (!q || x.recherche.includes(q)),
    );
  }, [xassidas, requete, aEcouter]);

  // Entrée : chercher aussi dans les textes, au-delà des titres.
  function chercher(e: FormEvent) {
    e.preventDefault();
    const q = requete.trim();
    if (q.length >= 2) router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  const reprise =
    ecoute && (!lecture || ecoute.date > lecture.updatedAt)
      ? { href: `/lecture/${ecoute.slug}#t=${Math.floor(ecoute.t)}`, titre: ecoute.titre, detail: ecoute.vers ? `vers ${ecoute.vers}` : null }
      : lecture
        ? { href: `/khassidas/${lecture.slug}`, titre: lecture.title, detail: lecture.page ? `page ${lecture.page}` : null }
        : null;
  const nbEcoute = xassidas.filter((x) => x.ecoute !== null).length;

  return (
    <main className={styles.cadre}>
      <section className={styles.intro}>
        <h1>Les xassidas de Cheikh Ahmadou Bamba</h1>
        <p>Lire la page, écouter un kourel, comprendre le texte.</p>
        <form className={styles.recherche} onSubmit={chercher} role="search">
          <Search size={18} aria-hidden />
          <input
            value={requete}
            onChange={(e) => setRequete(e.target.value)}
            placeholder="Chercher une xassida, un vers, un mot…"
            aria-label="Chercher une xassida"
            maxLength={120}
          />
        </form>
        <div className={styles.filtres} role="group" aria-label="Filtrer">
          <button aria-pressed={!aEcouter} onClick={() => setAEcouter(false)}>
            Toutes
          </button>
          <button aria-pressed={aEcouter} onClick={() => setAEcouter(true)}>
            À écouter
          </button>
        </div>
      </section>

      {reprise && (
        <Link href={reprise.href} className={styles.reprendre}>
          <span className={styles.rond}>
            <Play size={15} fill="currentColor" aria-hidden />
          </span>
          <span>
            {reprise.titre}
            {reprise.detail && <small> · {reprise.detail}</small>}
          </span>
          <span className={styles.aller}>Reprendre</span>
        </Link>
      )}

      <ul className={styles.liste}>
        {visibles.map((x) => (
          <li key={x.slug}>
            <Link href={`/khassidas/${x.slug}${x.ecoute !== null ? "#ecouter" : ""}`}>
              <span className={styles.t}>
                <b>{x.titre}</b>
                {x.titreArabe && (
                  <span dir="rtl" className={styles.ar}>
                    {x.titreArabe}
                  </span>
                )}
                {x.detail && <small>{x.detail}</small>}
              </span>
              <span className={styles.etat}>
                {x.ecoute !== null ? (
                  <span className={styles.ecoute}>
                    <Play size={12} fill="currentColor" aria-hidden />
                    Écouter · {Math.max(1, Math.round(x.ecoute / 60))} min
                  </span>
                ) : (
                  x.contenu
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!visibles.length && (
        <p className={styles.rien}>
          Aucun titre ne correspond.{" "}
          {requete.trim().length >= 2 && (
            <Link href={`/search?q=${encodeURIComponent(requete.trim())}`}>Chercher « {requete.trim()} » dans les textes</Link>
          )}
        </p>
      )}
      <p className={styles.compte}>
        {xassidas.length} xassidas · {nbEcoute} à écouter vers par vers
      </p>
    </main>
  );
}
