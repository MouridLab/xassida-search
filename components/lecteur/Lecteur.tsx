"use client";
// Lecteur d'une xassida calée : trois façons de la vivre.
// Lire : la page, à son rythme ; un clic sur un vers ouvre « Comprendre ».
// Lire et écouter : le texte s'éclaire mot à mot au rythme du kourel.
// Veillée : plein écran sombre, le vers chanté en grand, comme les vidéos MouridLab Kourel.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Headphones,
  Link2,
  Moon,
  Pause,
  Play,
  Repeat,
  X,
} from "lucide-react";
import {
  avancementDesMots,
  bords,
  estReprise,
  finDuRepere,
  formatDuree,
  lignesDuRang,
  numerosDesVers,
  repereA,
  tempsDesMots,
  type Calage,
} from "@/lib/calage";
import { enregistrerDerniereEcoute } from "@/lib/derniere-ecoute";
import { Feuille } from "./Feuille";
import styles from "./lecteur.module.css";

type Mode = "lire" | "ecouter" | "veillee";
const VITESSES = [1, 0.75, 1.25];
const LARGEURS = [480, 560, 640, 720, 800, 880, 960];

export function Lecteur({ calage, oeuvre }: { calage: Calage; oeuvre: { slug: string; title: string } | null }) {
  const { slug, cues, pages } = calage;
  const duree = calage.audio.duration;
  const numeros = useMemo(() => numerosDesVers(calage), [calage]);
  const dernierVers = (calage.firstVerse ?? 1) + calage.verseCount - 1;
  // Premier repère de chaque ligne (-1 : jamais chantée), pour savoir ce qui est déjà passé.
  const premiers = useMemo(
    () => pages.map((p, pi) => p.rows.map((_, r) => cues.findIndex((c) => c.page === pi && c.row === r))),
    [pages, cues],
  );
  const premierePage = Math.max(0, cues.find((c) => c.page >= 0)?.page ?? 0);

  const [mode, setMode] = useState<Mode>("lire");
  const [indexPage, setIndexPage] = useState(premierePage);
  const [courant, setCourant] = useState(-1);
  const [enLecture, setEnLecture] = useState(false);
  const [vitesse, setVitesse] = useState(1);
  const [repeter, setRepeter] = useState(false);
  const [largeur, setLargeur] = useState(720);
  const [tiroir, setTiroir] = useState<number | null>(null);
  const [sonDispo, setSonDispo] = useState(false);
  const [sonVerifie, setSonVerifie] = useState(false);
  const [images, setImages] = useState<Record<number, boolean>>({});
  const [copie, setCopie] = useState(false);

  const audio = useRef<HTMLAudioElement>(null);
  const feuille = useRef<HTMLDivElement>(null);
  const feuilleSombre = useRef<HTMLDivElement>(null);
  const fenetre = useRef<HTMLDivElement>(null);
  const affichages = useRef<HTMLElement[]>([]);
  const barre = useRef<HTMLInputElement>(null);
  const progression = useRef<HTMLSpanElement>(null);
  const t = useRef(0);
  const etat = useRef({ enLecture: false, vitesse: 1, repeter: false, son: false, mode: "lire" as Mode, page: premierePage, courant: -1 });
  etat.current = { ...etat.current, enLecture, vitesse, repeter, son: sonDispo, mode, page: indexPage };

  const temps = useMemo(() => new Map<number, ReturnType<typeof tempsDesMots>>(), []);
  const tempsDuRepere = useCallback(
    (i: number) => {
      if (!temps.has(i)) temps.set(i, tempsDesMots(calage, i));
      return temps.get(i)!;
    },
    [calage, temps],
  );

  const imagePage = (i: number) => `/api/calages/${slug}/${pages[i].file}`;

  // ---- Horloge : le son s'il est en ligne, sinon le texte avance seul ----
  const jouer = useCallback((v?: boolean) => {
    const suivant = v ?? !etat.current.enLecture;
    const a = audio.current;
    if (etat.current.son && a) {
      if (Math.abs(a.currentTime - t.current) > 0.3) a.currentTime = t.current;
      a.playbackRate = etat.current.vitesse;
      if (suivant) void a.play().catch(() => setEnLecture(false));
      else a.pause();
    }
    setEnLecture(suivant);
  }, []);
  const aller = useCallback(
    (v: number) => {
      t.current = Math.max(0, Math.min(duree, v));
      if (etat.current.son && audio.current) audio.current.currentTime = t.current;
    },
    [duree],
  );

  // ---- Peinture d'une feuille au temps t (hors React : 60 fois par seconde) ----
  const peindre = useCallback(
    (conteneur: HTMLElement | null, i: number, maintenant: number) => {
      if (!conteneur) return;
      const p = Number(conteneur.dataset.page);
      const cue = cues[i];
      const rangCourant = cue && cue.page === p ? cue.row : -1;
      const avancement = rangCourant >= 0 ? avancementDesMots(tempsDuRepere(i), maintenant) : null;
      conteneur.querySelectorAll<HTMLElement>("[data-rang]").forEach((ligne) => {
        const r = Number(ligne.dataset.rang);
        const premier = premiers[p]?.[r] ?? -1;
        const estCourant = r === rangCourant;
        const fond = premier < 0 || premier <= i ? 1 : 0;
        const g = Number(ligne.dataset.g),
          d = Number(ligne.dataset.d);
        let point = d;
        ligne.querySelectorAll<HTMLElement>("[data-mot]").forEach((voile) => {
          const v = estCourant && avancement ? (avancement[Number(voile.dataset.mot)] ?? 0) : fond;
          const cle = v >= 1 ? "1" : v <= 0 ? "0" : v.toFixed(3);
          if (voile.dataset.v !== cle) {
            voile.dataset.v = cle;
            voile.style.clipPath = v > 0 && v < 1 ? `inset(0 ${v * 100}% 0 0)` : "";
            voile.classList.toggle(styles.chante, v >= 1);
          }
          if (estCourant && v > 0) {
            const a = Number(voile.dataset.a),
              b = Number(voile.dataset.b);
            point = Math.min(point, b - v * (b - a));
          }
        });
        ligne.classList.toggle(styles.courante, estCourant);
        const trait = ligne.querySelector<HTMLElement>(`.${styles.souligne}`);
        if (trait) trait.style.width = estCourant ? `${((d - point) / (d - g)) * 100}%` : "0";
      });
    },
    [cues, premiers, tempsDuRepere],
  );

  // ---- Boucle d'animation ----
  useEffect(() => {
    let avant = performance.now();
    let id = 0;
    const tour = (maintenant: number) => {
      const e = etat.current;
      if (e.enLecture) {
        if (e.son && audio.current) t.current = audio.current.currentTime;
        else t.current = Math.min(duree, t.current + ((maintenant - avant) / 1000) * e.vitesse);
        const i = repereA(calage, t.current);
        if (e.repeter && i >= 0 && cues[i].page >= 0 && t.current >= finDuRepere(calage, i) - 0.05) aller(cues[i].t);
        if (t.current >= duree) jouer(false);
      }
      avant = maintenant;
      const i = repereA(calage, t.current);
      if (i !== e.courant) {
        e.courant = i;
        setCourant(i);
      }
      if (e.mode !== "lire") {
        peindre(feuille.current, i, t.current);
        peindre(feuilleSombre.current, i, t.current);
      }
      const texte = formatDuree(t.current);
      affichages.current.forEach((el) => {
        if (el.textContent !== texte) el.textContent = texte;
      });
      if (barre.current && document.activeElement !== barre.current) barre.current.value = String(t.current);
      if (progression.current) progression.current.style.width = `${(t.current / duree) * 100}%`;
      id = requestAnimationFrame(tour);
    };
    id = requestAnimationFrame(tour);
    return () => cancelAnimationFrame(id);
  }, [aller, calage, cues, duree, jouer, peindre]);

  const cue = courant >= 0 ? cues[courant] : null;
  const rangActif = cue && cue.page >= 0 ? cue.row : null;
  const pageActive = cue && cue.page >= 0 ? cue.page : null;
  const versActif = pageActive !== null && rangActif !== null ? numeros[pageActive][rangActif] : null;

  // À chaque vers, on garde la position pour « Reprendre où vous en étiez » sur l'accueil.
  useEffect(() => {
    if (mode === "lire" || courant < 0 || t.current < 5) return;
    enregistrerDerniereEcoute(window.localStorage, { slug, titre: calage.title, vers: versActif, t: t.current });
  }, [courant, mode, slug, calage.title, versActif]);

  // En écoute, la page suit le chant et le vers chanté reste au milieu de l'écran.
  useEffect(() => {
    if (mode === "lire" || pageActive === null) return;
    if (pageActive !== indexPage) setIndexPage(pageActive);
  }, [mode, pageActive, indexPage]);
  useEffect(() => {
    if (mode !== "ecouter" || !enLecture || rangActif === null) return;
    feuille.current
      ?.querySelector(`[data-rang="${rangActif}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [mode, enLecture, rangActif, indexPage]);

  // Veillée : la fenêtre cadre le vers chanté, en grand.
  const cadrer = useCallback(() => {
    const f = fenetre.current,
      el = feuilleSombre.current;
    if (!f || !el || pageActive === null || rangActif === null) return;
    const page = pages[pageActive];
    const lignes = lignesDuRang(page.rows[rangActif]).map((l) => bords(l, page));
    const g = Math.min(...lignes.map((l) => l.gauche)),
      d = Math.max(...lignes.map((l) => l.droite));
    const haut = Math.min(...lignes.map((l) => l.haut)),
      bas = Math.max(...lignes.map((l) => l.bas));
    const milieu = (haut + bas) / 2;
    const fw = f.clientWidth,
      fh = f.clientHeight;
    // Le vers occupe presque toute la largeur, sans dépasser la moitié de la hauteur.
    const L = Math.min((fw * 0.94 * page.width) / (d - g), (fh * 0.45 * page.width) / Math.max(1, bas - haut));
    const x = fw / 2 - (((g + d) / 2) / page.width) * L;
    const y = fh / 2 - (milieu / page.width) * L;
    el.style.width = `${L}px`;
    el.style.transform = `translate(${x}px, ${y}px)`;
  }, [pages, pageActive, rangActif]);
  useEffect(() => {
    if (mode !== "veillee") return;
    cadrer();
    window.addEventListener("resize", cadrer);
    return () => window.removeEventListener("resize", cadrer);
  }, [mode, cadrer]);

  // ---- Modes ----
  const changerMode = useCallback(
    (m: Mode) => {
      setMode(m);
      if (m !== "lire") setTiroir(null);
      if (m === "lire") jouer(false);
      if (m === "veillee") jouer(true);
      history.replaceState(null, "", m === "lire" ? location.pathname : `#${m}`);
    },
    [jouer],
  );
  useEffect(() => {
    const h = location.hash.slice(1);
    if (h === "ecouter" || h === "veillee") setMode(h);
    const debut = /^t=(\d+(?:\.\d+)?)$/.exec(h);
    if (debut) {
      aller(Number(debut[1]));
      setMode("ecouter");
    }
  }, [aller]);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (etat.current.mode === "veillee") changerMode("ecouter");
        else setTiroir(null);
      }
      const cible = e.target as HTMLElement;
      if (e.key === " " && etat.current.mode !== "lire" && !["INPUT", "BUTTON"].includes(cible.tagName)) {
        e.preventDefault();
        jouer();
      }
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [changerMode, jouer]);

  // Clic sur un vers : en lecture, on l'explique ; en écoute, on va l'écouter.
  const surVers = (rang: number, page = indexPage) => {
    const i = cues.findIndex((c) => c.page === page && c.row === rang);
    if (mode === "lire") return setTiroir(rang);
    if (i >= 0) {
      aller(cues[i].t);
      jouer(true);
    }
  };
  const ecouterVers = (rang: number) => {
    const i = cues.findIndex((c) => c.page === indexPage && c.row === rang);
    setTiroir(null);
    setMode("ecouter");
    if (i >= 0) {
      aller(cues[i].t);
      jouer(true);
    }
  };
  const copierLien = async (rang: number) => {
    const i = cues.findIndex((c) => c.page === indexPage && c.row === rang);
    const adresse = `${location.origin}${location.pathname}${i >= 0 ? `#t=${cues[i].t}` : ""}`;
    try {
      await navigator.clipboard.writeText(adresse);
      setCopie(true);
      setTimeout(() => setCopie(false), 1800);
    } catch {
      /* presse-papiers refusé : rien à faire */
    }
  };

  const versDeLaPage = pages[indexPage].rows
    .map((r, rang) => ({ rang, numero: numeros[indexPage][rang] }))
    .filter((v): v is { rang: number; numero: number } => v.numero !== null);
  const imageOk = images[indexPage];
  const sonAbsent = sonVerifie && !sonDispo;
  const garder = (el: HTMLElement | null) => {
    if (el && !affichages.current.includes(el)) affichages.current.push(el);
  };

  return (
    <div className={`${styles.lecteur} ${mode === "lire" ? styles.modeLire : styles.modeEcouter}`}>
      {/* Pré-chargement des pages : si l'image n'est pas en ligne, la silhouette des mots la remplace. */}
      <div hidden>
        {[indexPage, indexPage + 1].filter((i) => i < pages.length && images[i] === undefined).map((i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={imagePage(i)}
            alt=""
            onLoad={() => setImages((v) => ({ ...v, [i]: true }))}
            onError={() => setImages((v) => ({ ...v, [i]: false }))}
          />
        ))}
      </div>

      <section className={styles.tete}>
        <div className={styles.cadre}>
          <div className={styles.titre}>
            <p dir="rtl" className={styles.arabe}>
              {calage.titleArabic}
            </p>
            <div>
              <h1>{calage.title}</h1>
              <p className={styles.sous}>
                <span>{calage.author}</span>
                <span>{calage.verseCount} vers</span>
                <span>
                  <Headphones size={14} aria-hidden /> {calage.kourel} · {formatDuree(duree)}
                </span>
                {oeuvre && (
                  <Link href={`/khassidas/${oeuvre.slug}?tab=information`} className={styles.lien}>
                    Fiche de l’œuvre <ArrowRight size={14} aria-hidden />
                  </Link>
                )}
              </p>
            </div>
          </div>
          <div className={styles.modes} role="radiogroup" aria-label="Façon de lire">
            {(
              [
                ["lire", BookOpen, "Lire", "La page, à votre rythme"],
                ["ecouter", Headphones, "Lire et écouter", "Le texte suit le chant"],
                ["veillee", Moon, "Veillée", "Plein écran, vers par vers"],
              ] as const
            ).map(([m, Icone, titre, aide]) => (
              <button key={m} role="radio" aria-checked={mode === m} onClick={() => changerMode(m)}>
                <Icone size={20} aria-hidden />
                <span>
                  <b>{titre}</b>
                  <small>{aide}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className={`${styles.cadre} ${styles.zone}`}>
        <aside className={styles.colonne}>
          <div className={styles.pagination}>
            <button onClick={() => setIndexPage((p) => Math.max(0, p - 1))} disabled={indexPage === 0} aria-label="Page précédente">
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {indexPage + 1} / {pages.length}
            </span>
            <button
              onClick={() => setIndexPage((p) => Math.min(pages.length - 1, p + 1))}
              disabled={indexPage === pages.length - 1}
              aria-label="Page suivante"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <ol className={styles.listeVers}>
            {versDeLaPage.map(({ rang, numero }) => {
              const i = cues.findIndex((c) => c.page === indexPage && c.row === rang);
              return (
                <li key={rang}>
                  <button
                    className={pageActive === indexPage && rangActif === rang ? styles.actif : ""}
                    onClick={() => surVers(rang)}
                  >
                    <span className={styles.n}>{numero}</span>
                    Vers {numero}
                    <span className={styles.tps}>{i >= 0 ? formatDuree(cues[i].t) : ""}</span>
                  </button>
                </li>
              );
            })}
            {!versDeLaPage.length && <li className={styles.vide}>Pas de vers sur cette page.</li>}
          </ol>
          <div className={styles.taille}>
            <span>Taille</span>
            <button
              onClick={() => setLargeur((l) => LARGEURS[Math.max(0, LARGEURS.indexOf(l) - 1)])}
              aria-label="Réduire la page"
            >
              A−
            </button>
            <button
              onClick={() => setLargeur((l) => LARGEURS[Math.min(LARGEURS.length - 1, LARGEURS.indexOf(l) + 1)])}
              aria-label="Agrandir la page"
            >
              A+
            </button>
          </div>
          {imageOk === false && (
            <p className={styles.avis}>
              La page scannée n’est pas encore en ligne : chaque trait montre un mot, à sa place sur la page.
            </p>
          )}
        </aside>

        <div className={styles.support}>
          <Feuille
            ref={feuille}
            page={pages[indexPage]}
            indexPage={indexPage}
            numeros={numeros[indexPage]}
            image={imageOk ? imagePage(indexPage) : null}
            onRang={(r) => surVers(r)}
            style={{ width: `min(${largeur}px, 100%)` }}
          />
        </div>
      </div>

      {/* Lecteur flottant */}
      <div className={styles.flottant} inert={mode === "lire"}>
        <button className={styles.play} onClick={() => jouer()} aria-label={enLecture ? "Pause" : "Lecture"}>
          {enLecture ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
        </button>
        <div className={styles.info}>
          <b>
            {versActif ? `Vers ${versActif}` : "Ouverture"}
            {courant >= 0 && estReprise(calage, courant) ? " · reprise" : ""}
          </b>
          <small>{sonAbsent ? "Son pas encore en ligne : le texte avance seul" : calage.kourel}</small>
        </div>
        <span className={styles.temps} ref={garder}>
          0:00
        </span>
        <input
          ref={barre}
          type="range"
          min={0}
          max={duree}
          step={0.1}
          defaultValue={0}
          onInput={(e) => aller(Number((e.target as HTMLInputElement).value))}
          aria-label="Position dans l’enregistrement"
        />
        <span className={styles.temps}>{formatDuree(duree)}</span>
        <button
          className={styles.bouton}
          aria-pressed={repeter}
          onClick={() => setRepeter((v) => !v)}
          title="Répéter le vers"
          aria-label="Répéter le vers"
        >
          <Repeat size={18} />
        </button>
        <button
          className={styles.bouton}
          onClick={() => {
            const v = VITESSES[(VITESSES.indexOf(vitesse) + 1) % VITESSES.length];
            setVitesse(v);
            if (audio.current) audio.current.playbackRate = v;
          }}
          title="Vitesse"
        >
          {vitesse}×
        </button>
        <button className={styles.bouton} onClick={() => changerMode("veillee")} title="Veillée" aria-label="Veillée">
          <Moon size={18} />
        </button>
        {calage.source && (
          <a className={styles.bouton} href={calage.source} target="_blank" rel="noreferrer" title="Enregistrement original" aria-label="Enregistrement original">
            <ExternalLink size={17} />
          </a>
        )}
      </div>

      {/* « Comprendre » : le vers choisi, en lecture */}
      <aside className={`${styles.tiroir} ${tiroir !== null ? styles.ouvert : ""}`} inert={tiroir === null}>
        {tiroir !== null && (
          <>
            <button className={styles.fermer} onClick={() => setTiroir(null)} aria-label="Fermer">
              <X size={18} />
            </button>
            <p className={styles.sur}>Comprendre</p>
            <h2>Vers {numeros[indexPage][tiroir]}</h2>
            <Apercu calage={calage} indexPage={indexPage} rang={tiroir} numeros={numeros[indexPage]} image={imageOk ? imagePage(indexPage) : null} />
            {pages[indexPage].rows[tiroir].texte && (
              <>
                <h3>Texte</h3>
                <p dir="rtl" className={styles.texteArabe}>
                  {pages[indexPage].rows[tiroir].texte}
                </p>
                <p className={styles.prudence}>
                  <AlertTriangle size={14} aria-hidden /> Lu automatiquement sur la page, pas encore relu. La page fait foi.
                </p>
              </>
            )}
            <h3>Traduction et explication</h3>
            <p className={styles.attente}>
              Pas encore rédigées. Chaque traduction publiée citera sa source et la personne qui l’a relue.
            </p>
            <Link href="/communaute" className={styles.lien}>
              Proposer une traduction <ArrowRight size={14} aria-hidden />
            </Link>
            <div className={styles.actions}>
              <button className={styles.btnPlein} onClick={() => ecouterVers(tiroir)}>
                <Play size={15} fill="currentColor" aria-hidden /> Écouter ce vers
              </button>
              <button className={styles.btnLigne} onClick={() => copierLien(tiroir)}>
                <Link2 size={15} aria-hidden /> {copie ? "Lien copié" : "Copier le lien"}
              </button>
            </div>
          </>
        )}
      </aside>

      {/* Veillée */}
      {mode === "veillee" && (
        <div className={styles.veillee} role="dialog" aria-label="Veillée">
          <svg className={styles.mihrab} viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden>
            <path d="M60 700 V300 C60 150 300 40 500 20 C700 40 940 150 940 300 V700" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M90 700 V305 C90 170 310 70 500 52 C690 70 910 170 910 305 V700" fill="none" stroke="currentColor" strokeWidth="1" opacity=".5" />
          </svg>
          <div className={styles.vHaut}>
            <span dir="rtl" className={styles.vArabe}>
              {calage.titleArabic}
            </span>
            <span>{versActif ? `Vers ${versActif} / ${dernierVers}` : calage.kourel}</span>
            <button onClick={() => changerMode("ecouter")}>Quitter</button>
          </div>
          <div className={styles.fenetre} ref={fenetre}>
            {rangActif === null ? (
              <p dir="rtl" className={styles.ouverture}>
                {calage.titleArabic}
              </p>
            ) : (
              <Feuille
                ref={feuilleSombre}
                page={pages[indexPage]}
                indexPage={indexPage}
                numeros={numeros[indexPage]}
                image={imageOk ? imagePage(indexPage) : null}
                sombre
              />
            )}
          </div>
          <div className={styles.vBas}>
            <button className={styles.play} onClick={() => jouer()} aria-label={enLecture ? "Pause" : "Lecture"}>
              {enLecture ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </button>
            <div className={styles.vProgression}>
              <span ref={progression} />
            </div>
            <span className={styles.temps} ref={garder}>
              0:00
            </span>
          </div>
        </div>
      )}

      <audio
        ref={audio}
        src={`/api/calages/${slug}/audio.mp3`}
        preload="metadata"
        onLoadedMetadata={() => {
          setSonDispo(true);
          setSonVerifie(true);
          if (audio.current) audio.current.currentTime = t.current;
        }}
        onError={() => {
          setSonDispo(false);
          setSonVerifie(true);
        }}
        onEnded={() => setEnLecture(false)}
      />
    </div>
  );
}

/** Le vers seul, découpé dans sa page. */
function Apercu({
  calage,
  indexPage,
  rang,
  numeros,
  image,
}: {
  calage: Calage;
  indexPage: number;
  rang: number;
  numeros: (number | null)[];
  image: string | null;
}) {
  const page = calage.pages[indexPage];
  const lignes = lignesDuRang(page.rows[rang]).map((l) => bords(l, page));
  const g = Math.min(...lignes.map((l) => l.gauche)),
    d = Math.max(...lignes.map((l) => l.droite));
  const haut = Math.min(...lignes.map((l) => l.haut)),
    bas = Math.max(...lignes.map((l) => l.bas));
  const boite = 364;
  const L = (boite * 0.94 * page.width) / (d - g);
  const hauteur = Math.max(64, ((bas - haut) / page.width) * L + 24);
  return (
    <div className={styles.apercu} style={{ height: hauteur }}>
      <Feuille
        page={page}
        indexPage={indexPage}
        numeros={numeros}
        image={image}
        seul={rang}
        style={{
          position: "absolute",
          width: L,
          maxWidth: "none",
          left: boite * 0.03 - (g / page.width) * L,
          top: hauteur / 2 - (((haut + bas) / 2) / page.width) * L,
          boxShadow: "none",
          borderRadius: 0,
        }}
      />
    </div>
  );
}
