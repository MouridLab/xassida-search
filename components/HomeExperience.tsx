"use client";
// Accueil = une seule porte : le bandeau (chercher), puis la liste des xassidas. Un clic ouvre leur page.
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

  // Le bouton cherche aussi dans les textes, au-delà des titres.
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
    <main className={styles.accueil}>
      <section className={styles.hero}>
        <div className={`${styles.cadre} ${styles.heroIn}`}>
          <div>
            <p className={styles.surtitre}>Lire · Écouter · Comprendre</p>
            <h1>
              Le texte s’éclaire
              <br />
              au rythme du <em>chant</em>.
            </h1>
            <p className={styles.chapeau}>Les xassidas de Cheikh Ahmadou Bamba, sur la page d’origine, vers par vers avec un kourel.</p>
            <form className={styles.cherche} onSubmit={chercher} role="search">
              <Search size={18} aria-hidden />
              <input
                value={requete}
                onChange={(e) => setRequete(e.target.value)}
                placeholder="Chercher une xassida, un vers, un mot…"
                aria-label="Chercher une xassida"
                maxLength={120}
              />
              <button type="submit">Rechercher</button>
            </form>
          </div>
          <Basmala />
        </div>
      </section>

      <div className={styles.cadre}>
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

        <div className={styles.teteListe}>
          <div>
            <span className="folio-label">Sommaire · {xassidas.length} xassidas</span>
            <h2>{aEcouter ? `${nbEcoute} xassidas à écouter` : "Les xassidas"}</h2>
          </div>
          <div className={styles.filtres} role="group" aria-label="Filtrer">
            <button aria-pressed={!aEcouter} onClick={() => setAEcouter(false)}>
              Toutes
            </button>
            <button aria-pressed={aEcouter} onClick={() => setAEcouter(true)}>
              À écouter
            </button>
          </div>
        </div>

        <ul className={styles.liste}>
          {visibles.map((x, i) => (
            <li key={x.slug}>
              <Link href={`/khassidas/${x.slug}${x.ecoute !== null ? "#ecouter" : ""}`}>
                <span className={styles.numero}>{String(i + 1).padStart(2, "0")}</span>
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
                      <Play size={11} fill="currentColor" aria-hidden />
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
      </div>
    </main>
  );
}

const BASMALA = ["بِسْمِ", "ٱللَّهِ", "ٱلرَّحْمَٰنِ", "ٱلرَّحِيمِ"];

/** La basmala s'éclaire mot par mot, de droite à gauche, avec le trait doré des vidéos. */
function Basmala() {
  const [etape, setEtape] = useState(-1);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setEtape(BASMALA.length - 1);
      return;
    }
    const id = setInterval(() => setEtape((e) => (e + 1) % (BASMALA.length + 2)), 900);
    return () => clearInterval(id);
  }, []);
  const allumes = etape < BASMALA.length + 1 ? Math.min(etape, BASMALA.length - 1) + 1 : 0;
  return (
    <div className={styles.scene} aria-label="La basmala s’éclaire mot par mot" role="img">
      <svg className={styles.arc} viewBox="0 0 400 480" preserveAspectRatio="none" aria-hidden>
        <path d="M20 480 V200 C20 100 120 30 200 12 C280 30 380 100 380 200 V480" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M40 480 V205 C40 112 130 50 200 34 C270 50 360 112 360 205 V480" fill="none" stroke="currentColor" strokeWidth=".8" opacity=".5" />
      </svg>
      <p dir="rtl" className={styles.basmala}>
        {BASMALA.map((m, k) => (
          <span key={m} className={k < allumes ? styles.allume : ""}>
            {m}
            {k < BASMALA.length - 1 ? " " : ""}
          </span>
        ))}
      </p>
      <span className={styles.trait} style={{ width: `${(allumes / BASMALA.length) * 62}%` }} />
      <div className={styles.sceneBas}>
        <span className={styles.rondPetit}>
          <Play size={13} fill="currentColor" />
        </span>
        <span>Kourel · vers 1</span>
        <span className={styles.onde}>
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}
