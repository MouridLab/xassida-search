"use client";
// Le vers du jour, en haut de l'accueil : la vraie ligne de la page, qui s'éclaire mot par mot.
// En silence dès l'arrivée ; avec la voix du kourel quand on appuie sur « Écouter ».
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";
import { LigneDeVers, REPOS } from "@/components/LigneDeVers";
import type { VersDuJour as Vers } from "@/lib/vers-du-jour";
import styles from "./accueil.module.css";

export function VersDuJour({ vers }: { vers: Vers }) {
  const { debut, fin } = vers;
  const audio = useRef<HTMLAudioElement>(null);
  const t = useRef(debut);
  const [voix, setVoix] = useState(false);
  const [sansSon, setSansSon] = useState(false);
  const voixRef = useRef(false);
  voixRef.current = voix;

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
      id = requestAnimationFrame(tour);
    };
    id = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(id);
  }, [debut, fin, sansSon]);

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
      <LigneDeVers vers={vers} temps={t} className={styles.versCarteJour} />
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
