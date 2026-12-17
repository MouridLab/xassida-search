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
import type { Chiffres, EntreeXassida } from "@/lib/xassidas";
import styles from "./accueil.module.css";

export function HomeExperience({ xassidas, chiffres }: { xassidas: EntreeXassida[]; chiffres: Chiffres }) {
  const router = useRouter();
  const [requete, setRequete] = useState("");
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
      (x) => !q || x.recherche.includes(q),
    );
  }, [xassidas, requete]);
  const aEcouterVisibles = visibles.filter((x) => x.ecoute !== null);
  const sommaire = visibles.filter((x) => x.ecoute === null);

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

  return (
    <main className={styles.accueil}>
      <section className={styles.hero}>
        <div className={`${styles.cadre} ${styles.heroIn}`}>
          <div>
            <p className={styles.surtitre}>Pas une vidéo de paroles</p>
            <h1>
              Chaque mot s’éclaire
              <br />
              quand le kourel le <em>chante</em>.
            </h1>
            <p className={styles.chapeau}>
              Les xassidas de Cheikh Ahmadou Bamba sur leur page d’origine, synchronisées mot par mot avec la voix d’un
              kourel, et toujours avec leurs sources.
            </p>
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

      <section className={styles.difference} aria-labelledby="difference">
        <div className={styles.cadre}>
          <h2 id="difference" className="folio-label">
            Ce qui change ici
          </h2>
          <div className={styles.trois}>
            <div className={styles.point}>
              <span className={`${styles.visuel} ${styles.vPage}`} aria-hidden>
                <i style={{ width: "72%" }} />
                <i style={{ width: "92%" }} />
                <i style={{ width: "84%" }} />
                <i style={{ width: "60%" }} />
              </span>
              <h3>La page d’origine</h3>
              <p>Le texte tel qu’il est imprimé dans l’édition : ni recopié, ni retapé, ni mis en forme par une vidéo.</p>
            </div>
            <div className={styles.point}>
              <span className={`${styles.visuel} ${styles.vVoix}`} aria-hidden>
                <i />
                <i className={styles.enCours} />
                <i />
              </span>
              <h3>Mot par mot, sur la voix</h3>
              <p>Chaque vers est calé sur l’enregistrement du kourel : le mot s’éclaire au moment où il est chanté.</p>
            </div>
            <div className={styles.point}>
              <span className={`${styles.visuel} ${styles.vSource}`} aria-hidden>
                <b>Édition</b>
                <b>Kourel</b>
                <b>Relecture</b>
              </span>
              <h3>Rien sans source</h3>
              <p>L’édition et le kourel sont cités, et chaque page dit si un connaisseur l’a relue, ou pas encore.</p>
            </div>
          </div>
          <dl className={styles.chiffres}>
            <div>
              <dt>vers synchronisés</dt>
              <dd>{chiffres.vers.toLocaleString("fr-FR")}</dd>
            </div>
            <div>
              <dt>mots, chacun sur la voix</dt>
              <dd>{chiffres.mots.toLocaleString("fr-FR")}</dd>
            </div>
            <div>
              <dt>de chant</dt>
              <dd>{dureeLisible(chiffres.secondes)}</dd>
            </div>
            <div>
              <dt>kourels</dt>
              <dd>{chiffres.kourels}</dd>
            </div>
          </dl>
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

        {aEcouterVisibles.length > 0 && (
          <section aria-labelledby="a-ecouter">
            <div className={styles.teteListe}>
              <div>
                <span className="folio-label">Lire et écouter</span>
                <h2 id="a-ecouter">À écouter, mot par mot</h2>
              </div>
            </div>
            <ul className={styles.cartes}>
              {aEcouterVisibles.map((x) => (
                <li key={x.slug}>
                  <Link href={`/khassidas/${x.slug}#ecouter`} className={styles.carte}>
                    <span dir="rtl" className={styles.carteAr}>
                      {x.titreArabe ?? x.titre}
                    </span>
                    <b>{x.titre}</b>
                    <small>{x.detail}</small>
                    <span className={styles.carteBas}>
                      <span className={styles.rondEcoute}>
                        <Play size={12} fill="currentColor" aria-hidden />
                      </span>
                      {Math.max(1, Math.round((x.ecoute ?? 0) / 60))} min
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {sommaire.length > 0 && (
          <section aria-labelledby="sommaire">
            <div className={styles.teteListe}>
              <div>
                <span className="folio-label">Sommaire · {xassidas.length} xassidas</span>
                <h2 id="sommaire">Toutes les xassidas</h2>
              </div>
            </div>
            <ol className={styles.sommaire}>
              {sommaire.map((x, i) => (
                <li key={x.slug}>
                  <Link href={`/khassidas/${x.slug}`}>
                    <span className={styles.numero}>{String(i + 1).padStart(2, "0")}</span>
                    <b>{x.titre}</b>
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
          </section>
        )}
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

function dureeLisible(secondes: number) {
  const m = Math.round(secondes / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`;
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
