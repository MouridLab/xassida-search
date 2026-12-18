"use client";
// Un vers découpé dans sa page (la page scannée si elle est en ligne, sinon la silhouette des mots),
// qui s'éclaire mot par mot au temps que donne `temps` (secondes dans l'enregistrement).
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import { Feuille } from "@/components/lecteur/Feuille";
import { avancementDesMots, bords, lignesDuRang } from "@/lib/calage";
import type { VersDuJour as Vers } from "@/lib/vers-du-jour";
import lecteur from "@/components/lecteur/lecteur.module.css";
import styles from "./accueil.module.css";

/** Pause, tout éclairé, avant que la démonstration silencieuse reprenne. */
export const REPOS = 2.5;

/** Horloge silencieuse : le vers s'éclaire en boucle, sans le son. */
export function useHorlogeMuette(debut: number, fin: number, decalage = 0) {
  const t = useRef(debut - decalage);
  useEffect(() => {
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let avant = performance.now();
    let id = 0;
    const tour = (maintenant: number) => {
      if (calme) t.current = fin;
      else {
        t.current += (maintenant - avant) / 1000;
        if (t.current >= fin + REPOS) t.current = debut;
      }
      avant = maintenant;
      id = requestAnimationFrame(tour);
    };
    id = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(id);
  }, [debut, fin]);
  return t;
}

export function LigneDeVers({
  vers,
  temps,
  className,
}: {
  vers: Vers;
  temps: MutableRefObject<number>;
  className?: string;
}) {
  const { page } = vers;
  const boite = useRef<HTMLDivElement>(null);
  const feuille = useRef<HTMLDivElement>(null);
  const [largeur, setLargeur] = useState(0);
  const [image, setImage] = useState<boolean | null>(null);

  useEffect(() => {
    const el = boite.current;
    if (!el) return;
    const o = new ResizeObserver(([e]) => setLargeur(e.contentRect.width));
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const lignes = lignesDuRang(page.rows[0]).map((l) => bords(l, page));
  const g = Math.min(...lignes.map((l) => l.gauche)),
    d = Math.max(...lignes.map((l) => l.droite));
  const haut = Math.min(...lignes.map((l) => l.haut)),
    bas = Math.max(...lignes.map((l) => l.bas));
  const L = largeur ? (largeur * 0.92 * page.width) / (d - g) : 0;
  // Une demi-ligne de marge en haut et en bas : les lignes voisines s'y effacent en fondu.
  const hLigne = ((bas - haut) / page.width) * L;
  const hauteur = Math.max(64, hLigne * 2.1 + 12);
  const marge = ((hauteur - hLigne) / 2 / hauteur) * 100;
  const masque = `linear-gradient(transparent ${marge * 0.75}%, #000 ${marge + 2}%, #000 ${100 - marge - 2}%, transparent ${100 - marge * 0.75}%)`;

  const peindre = useCallback(
    (maintenant: number) => {
      const el = feuille.current;
      if (!el) return;
      const avancement = avancementDesMots({ debuts: vers.debuts, fins: vers.fins }, maintenant);
      el.querySelectorAll<HTMLElement>("[data-rang]").forEach((ligne) => {
        const gl = Number(ligne.dataset.g),
          dl = Number(ligne.dataset.d);
        let point = dl;
        ligne.querySelectorAll<HTMLElement>("[data-mot]").forEach((voile) => {
          const v = avancement[Number(voile.dataset.mot)] ?? 0;
          const cle = v >= 1 ? "1" : v <= 0 ? "0" : v.toFixed(3);
          if (voile.dataset.v !== cle) {
            voile.dataset.v = cle;
            voile.style.clipPath = v > 0 && v < 1 ? `inset(0 ${v * 100}% 0 0)` : "";
            voile.classList.toggle(lecteur.chante, v >= 1);
          }
          const a = Number(voile.dataset.a),
            b = Number(voile.dataset.b);
          if (v > 0) point = Math.min(point, b - v * (b - a));
        });
        ligne.classList.add(lecteur.courante);
        const trait = ligne.querySelector<HTMLElement>(`.${lecteur.souligne}`);
        if (trait) trait.style.width = `${((dl - point) / (dl - gl)) * 100}%`;
      });
    },
    [vers.debuts, vers.fins],
  );

  useEffect(() => {
    let id = 0;
    const tour = () => {
      peindre(temps.current);
      id = requestAnimationFrame(tour);
    };
    id = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(id);
  }, [peindre, temps]);

  const src = `/api/calages/${vers.slug}/${page.file}`;
  return (
    <div
      ref={boite}
      className={`${styles.versCarte} ${lecteur.modeEcouter} ${className ?? ""}`}
      style={{ height: hauteur }}
    >
      {image === null && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          hidden
          alt=""
          src={src}
          onLoad={() => setImage(true)}
          onError={() => setImage(false)}
        />
      )}
      {L > 0 && (
        <div
          className={styles.fondu}
          style={{
            maskImage: masque,
          }}
        >
          <Feuille
            ref={feuille}
            page={page}
            indexPage={0}
            numeros={[null]}
            image={image ? src : null}
            style={{
              position: "absolute",
              width: L,
              maxWidth: "none",
              left: largeur * 0.04 - (g / page.width) * L,
              top: hauteur / 2 - ((haut + bas) / 2 / page.width) * L,
              boxShadow: "none",
              borderRadius: 0,
              background: "transparent",
            }}
          />
        </div>
      )}
    </div>
  );
}
