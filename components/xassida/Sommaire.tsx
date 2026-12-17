"use client";
// Le sommaire : toutes les xassidas, comme la table des matières d'un livre.
import { useMemo, useState } from "react";
import Link from "next/link";
import { Headphones, Search } from "lucide-react";
import { normalizeSearch } from "@/lib/normalize";
import type { EntreeXassida } from "@/lib/xassidas";
import styles from "./sommaire.module.css";

export function Sommaire({ xassidas }: { xassidas: EntreeXassida[] }) {
  const [requete, setRequete] = useState("");
  const visibles = useMemo(() => {
    const q = normalizeSearch(requete.trim());
    return [...xassidas]
      .sort((a, b) => a.titre.localeCompare(b.titre, "fr"))
      .filter((x) => !q || x.recherche.includes(q));
  }, [xassidas, requete]);

  return (
    <main className={styles.cadre}>
      <header className={styles.tete}>
        <span className="folio-label">Sommaire · {xassidas.length} xassidas</span>
        <h1>Les xassidas</h1>
        <label className={styles.filtre}>
          <Search size={17} aria-hidden />
          <input
            value={requete}
            onChange={(e) => setRequete(e.target.value)}
            placeholder="Filtrer par titre…"
            aria-label="Filtrer par titre"
            maxLength={120}
          />
        </label>
        <p className={styles.legende}>
          <Headphones size={14} aria-hidden /> à écouter mot par mot
        </p>
      </header>

      <ol className={styles.sommaire}>
        {visibles.map((x, i) => (
          <li key={x.slug}>
            <Link href={`/khassidas/${x.slug}${x.ecoute !== null ? "#ecouter" : ""}`}>
              <span className={styles.numero}>{String(i + 1).padStart(2, "0")}</span>
              <b>{x.titre}</b>
              {x.ecoute !== null && <Headphones size={14} className={styles.casque} aria-label="à écouter" />}
              <span className={styles.points} aria-hidden />
              {x.titreArabe && (
                <span dir="rtl" className={styles.ar}>
                  {x.titreArabe}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ol>
      {!visibles.length && (
        <p className={styles.rien}>
          Aucun titre ne correspond.{" "}
          {requete.trim().length >= 2 && (
            <Link href={`/search?q=${encodeURIComponent(requete.trim())}`}>Chercher « {requete.trim()} » dans les textes</Link>
          )}
        </p>
      )}
    </main>
  );
}
