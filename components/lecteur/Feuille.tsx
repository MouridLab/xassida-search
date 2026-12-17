"use client";
// Une page du document : la page scannée si elle est en ligne, sinon la silhouette des mots
// à leurs vraies positions. Chaque mot porte un voile qui se retire quand il est chanté.
import { forwardRef, type CSSProperties } from "react";
import { bords, lignesDuRang, motsDeLaLigne, type PageCalage } from "@/lib/calage";
import styles from "./lecteur.module.css";

type Props = {
  page: PageCalage;
  indexPage: number;
  numeros: (number | null)[];
  image?: string | null;
  sombre?: boolean;
  /** Rang mis en avant (les autres sont estompés), pour l'aperçu d'un vers. */
  seul?: number;
  onRang?: (rang: number) => void;
  className?: string;
  style?: CSSProperties;
};

export const Feuille = forwardRef<HTMLDivElement, Props>(function Feuille(
  { page, indexPage, numeros, image, sombre, seul, onRang, className, style },
  ref,
) {
  const W = page.width,
    H = page.height;
  return (
    <div
      ref={ref}
      data-page={indexPage}
      className={[styles.feuille, image ? styles.avecImage : "", sombre ? styles.sombre : "", className ?? ""].join(" ")}
      style={{ aspectRatio: `${W} / ${H}`, ...style }}
    >
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" draggable={false} />
      )}
      {page.rows.map((rang, r) => {
        let premierMot = 0;
        return lignesDuRang(rang).map((ligne, k) => {
          const { gauche, droite, haut, bas } = bords(ligne, page);
          const largeur = droite - gauche;
          const mots = motsDeLaLigne(ligne, page);
          const depart = premierMot;
          premierMot += mots.length;
          const estVers = rang.kind === "vers";
          return (
            <div
              key={`${r}-${k}`}
              data-rang={r}
              data-g={gauche}
              data-d={droite}
              className={[styles.ligne, estVers ? styles.estVers : styles.texte].join(" ")}
              style={{
                left: `${(gauche / W) * 100}%`,
                width: `${(largeur / W) * 100}%`,
                top: `${(haut / H) * 100}%`,
                height: `${((bas - haut) / H) * 100}%`,
                opacity: seul !== undefined && seul !== r ? 0.12 : undefined,
              }}
              onClick={estVers && onRang ? () => onRang(r) : undefined}
              role={estVers && onRang ? "button" : undefined}
              tabIndex={estVers && onRang ? 0 : undefined}
              aria-label={estVers && numeros[r] ? `Vers ${numeros[r]}` : undefined}
              onKeyDown={
                estVers && onRang
                  ? (e) => {
                      if (e.key === "Enter") onRang(r);
                    }
                  : undefined
              }
            >
              {mots.map(([a, b], m) => (
                <span
                  key={m}
                  className={styles.mot}
                  style={{ left: `${((a - gauche) / largeur) * 100}%`, width: `${((b - a) / largeur) * 100}%` }}
                >
                  <i />
                  <span className={styles.voile} data-mot={depart + m} data-a={a} data-b={b} />
                </span>
              ))}
              <span className={styles.souligne} />
              {estVers && k === 0 && numeros[r] !== null && (
                <span className={styles.numVers}>{numeros[r]}</span>
              )}
            </div>
          );
        });
      })}
    </div>
  );
});
