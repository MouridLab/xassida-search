"use client";
// Le vers du jour, en haut de l'accueil : la vraie ligne de la page, qui s'éclaire mot par mot.
// En silence dès l'arrivée ; avec la voix du kourel quand on appuie sur « Écouter ».
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";
import { Feuille } from "@/components/lecteur/Feuille";
import { avancementDesMots, bords, lignesDuRang } from "@/lib/calage";
import type { VersDuJour as Vers } from "@/lib/vers-du-jour";
import lecteur from "@/components/lecteur/lecteur.module.css";
import styles from "./accueil.module.css";

/** Pause, tout éclairé, avant que la démonstration silencieuse reprenne. */
const REPOS = 2.5;

export function VersDuJour({ vers }: { vers: Vers }) {
  const { page, debut, fin } = vers;
  const boite = useRef<HTMLDivElement>(null);
  const feuille = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const t = useRef(debut);
  const [largeur, setLargeur] = useState(0);
  const [image, setImage] = useState<boolean | null>(null);
  const [voix, setVoix] = useState(false);
  const [sansSon, setSansSon] = useState(false);
  const voixRef = useRef(false);
  voixRef.current = voix;

  useEffect(() => {
    const el = boite.current;
    if (!el) return;
    const o = new ResizeObserver(([e]) => setLargeur(e.contentRect.width));
    o.observe(el);
    return () => o.disconnect();
  }, []);

  // Découpe : la ligne du vers, à la largeur de la carte.
  const lignes = lignesDuRang(page.rows[0]).map((l) => bords(l, page));
  const g = Math.min(...lignes.map((l) => l.gauche)),
    d = Math.max(...lignes.map((l) => l.droite));
  const haut = Math.min(...lignes.map((l) => l.haut)),
    bas = Math.max(...lignes.map((l) => l.bas));
  const L = largeur ? (largeur * 0.92 * page.width) / (d - g) : 0;
  const hauteur = Math.max(56, ((bas - haut) / page.width) * L + 28);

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
          voile.style.clipPath = v > 0 && v < 1 ? `inset(0 ${v * 100}% 0 0)` : "";
          voile.classList.toggle(lecteur.chante, v >= 1);
          if (v > 0) point = Math.min(point, Number(voile.dataset.b) - v * (Number(voile.dataset.b) - Number(voile.dataset.a)));
        });
        ligne.classList.add(lecteur.courante);
        const trait = ligne.querySelector<HTMLElement>(`.${lecteur.souligne}`);
        if (trait) trait.style.width = `${((dl - point) / (dl - gl)) * 100}%`;
      });
    },
    [vers.debuts, vers.fins],
  );

  // Horloge : la voix si on l'écoute, sinon une démonstration silencieuse qui tourne en boucle.
  useEffect(() => {
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let avant = performance.now();
    let id = 0;
    const tour = (maintenant: number) => {
      const a = audio.current;
      if (voixRef.current && a && !sansSon) {
        t.current = a.currentTime;
        if (t.current >= fin) {
          a.pause();
          setVoix(false);
        }
      } else if (calme && !voixRef.current) {
        t.current = fin;
      } else {
        t.current += (maintenant - avant) / 1000;
        if (t.current >= fin + REPOS) {
          t.current = debut;
          if (voixRef.current) setVoix(false);
        }
      }
      avant = maintenant;
      peindre(t.current);
      id = requestAnimationFrame(tour);
    };
    id = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(id);
  }, [debut, fin, peindre, sansSon]);

  const ecouter = () => {
    const a = audio.current;
    if (voix) {
      a?.pause();
      setVoix(false);
      return;
    }
    t.current = debut;
    setVoix(true);
    if (!a || sansSon) return;
    a.currentTime = debut;
    void a.play().catch(() => setSansSon(true));
  };

  return (
    <div className={styles.versJour}>
      <p className={styles.versJourTitre}>Vers du jour</p>
      <div ref={boite} className={`${styles.versCarte} ${lecteur.modeEcouter}`} style={{ height: hauteur }}>
        {/* L'image n'est montrée que si elle est en ligne ; sinon, la silhouette des mots. */}
        {image === null && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            hidden
            alt=""
            src={`/api/calages/${vers.slug}/${page.file}`}
            onLoad={() => setImage(true)}
            onError={() => setImage(false)}
          />
        )}
        {L > 0 && (
          <Feuille
            ref={feuille}
            page={page}
            indexPage={0}
            numeros={[null]}
            image={image ? `/api/calages/${vers.slug}/${page.file}` : null}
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
        )}
      </div>
      <p className={styles.versJourInfo}>
        <span dir="rtl" className={styles.versJourAr}>
          {vers.titreArabe}
        </span>
        <span>
          {vers.titre} · vers {vers.numero}
        </span>
        <span className={styles.versJourKourel}>
          {vers.kourel}
          {vers.dadj ? ` · dadj ${vers.dadj}` : ""}
        </span>
      </p>
      <div className={styles.versJourActions}>
        <button type="button" onClick={ecouter} className={styles.versJourEcouter}>
          {voix && !sansSon ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
          {voix && !sansSon ? "Pause" : "Écouter ce vers"}
        </button>
        <Link href={vers.href} className={styles.versJourLien}>
          Toute la xassida <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
      {sansSon && <p className={styles.versJourNote}>L’enregistrement n’est pas encore en ligne.</p>}
      <p className={styles.versJourDemain}>Demain, un autre vers.</p>
      <audio ref={audio} src={`/api/calages/${vers.slug}/audio.mp3`} preload="none" onError={() => setSansSon(true)} />
    </div>
  );
}
