"use client";
// Accueil : le texte s'éclaire au rythme du chant. Trois façons de vivre une xassida,
// les xassidas déjà calées sur leur chant, puis le catalogue.
import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CircleCheck,
  Clock,
  Code2,
  FileText,
  Headphones,
  ListOrdered,
  Mic,
  Moon,
  Play,
  Search,
} from "lucide-react";
import type { Khassida } from "@/types/database";
import type { WorkStats } from "@/components/khassidas/WorkCard";
import type { ResumeCalage } from "@/lib/calage";
import { lireDerniereEcoute, type DerniereEcoute } from "@/lib/derniere-ecoute";
import {
  hasUsefulReadingProgress,
  readLatestReadingProgress,
  type ReadingProgress,
} from "@/lib/reading-progress";
import styles from "./accueil.module.css";

type Result = { kind: "khassida" | "chunk"; khassida: Khassida; stats?: WorkStats };

export function HomeExperience({ pretes }: { pretes: ResumeCalage[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [lecture, setLecture] = useState<ReadingProgress | null>(null);
  const [ecoute, setEcoute] = useState<DerniereEcoute | null>(null);

  function chercher(event: FormEvent) {
    event.preventDefault();
    const value = query.trim();
    if (value.length >= 2) router.push(`/search?q=${encodeURIComponent(value)}`);
  }

  useEffect(() => {
    let annule = false;
    fetch("/api/search?scope=featured")
      .then((r) => (r.ok ? r.json() : { results: [] }))
      .then((body) => !annule && setResults(body.results ?? []))
      .catch(() => undefined);
    const saved = readLatestReadingProgress(window.localStorage);
    setLecture(hasUsefulReadingProgress(saved) ? saved : null);
    setEcoute(lireDerniereEcoute(window.localStorage));
    return () => {
      annule = true;
    };
  }, []);

  const oeuvres = useMemo(() => {
    const uniques = new Map<string, Khassida>();
    results.forEach((r) => uniques.set(r.khassida.id, r.khassida));
    return [...uniques.values()].slice(0, 6);
  }, [results]);

  // La reprise la plus récente : une écoute dans le lecteur, ou une lecture de fiche.
  const reprise =
    ecoute && (!lecture || ecoute.date > lecture.updatedAt)
      ? {
          href: `/lecture/${ecoute.slug}#t=${Math.floor(ecoute.t)}`,
          titre: ecoute.titre,
          detail: ecoute.vers ? `vers ${ecoute.vers}` : "reprendre l’écoute",
        }
      : lecture
        ? {
            href: `/khassidas/${lecture.slug}?resume=1`,
            titre: lecture.title,
            detail: lecture.page ? `page ${lecture.page}` : "reprendre la lecture",
          }
        : null;
  const exemple = pretes.find((p) => p.slug === "muqadimatul-amdah") ?? pretes[0];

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
            <p className={styles.chapeau}>
              Lisez les xassidas sur la page d’origine, écoutez-les vers par vers avec un kourel, et
              retrouvez pour chaque œuvre ses sources.
            </p>
            <form className={styles.cherche} onSubmit={chercher} role="search">
              <Search size={18} aria-hidden />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Un titre, un vers, un mot…"
                aria-label="Rechercher"
                maxLength={120}
              />
              <button type="submit">Rechercher</button>
            </form>
            {pretes.length > 0 && (
              <p className={styles.suggestions}>
                <span>Écouter :</span>
                {pretes.slice(0, 3).map((p) => (
                  <Link key={p.slug} href={`/lecture/${p.slug}#ecouter`}>
                    {p.titre}
                  </Link>
                ))}
              </p>
            )}
          </div>
          <Basmala />
        </div>
      </section>

      {reprise && (
        <div className={styles.cadre}>
          <Link href={reprise.href} className={styles.reprise}>
            <span className={styles.rond}>
              <Play size={18} fill="currentColor" aria-hidden />
            </span>
            <span>
              <small>Reprendre où vous en étiez</small>
              <b>
                {reprise.titre} · {reprise.detail}
              </b>
            </span>
            <span className={styles.lien}>
              Reprendre <ArrowRight size={15} aria-hidden />
            </span>
          </Link>
        </div>
      )}

      {exemple && (
        <section className={`${styles.cadre} ${styles.section}`}>
          <div className={styles.teteSection}>
            <div>
              <h2>Trois façons de vivre une xassida</h2>
              <p>On passe de l’une à l’autre à tout moment, sur chaque xassida calée.</p>
            </div>
          </div>
          <div className={styles.trois}>
            <Link className={styles.facon} href={`/lecture/${exemple.slug}`}>
              <div className={`${styles.apercu} ${styles.apercuLire}`}>
                <span className={styles.pg}>
                  {[70, 92, 84, 90, 60].map((w) => (
                    <i key={w} style={{ width: `${w}%` }} />
                  ))}
                </span>
              </div>
              <h3>
                <BookOpen size={20} aria-hidden />
                Lire
              </h3>
              <p>La page d’origine, à votre rythme. Touchez un vers pour le voir seul et le partager.</p>
            </Link>
            <Link className={styles.facon} href={`/lecture/${exemple.slug}#ecouter`}>
              <div className={`${styles.apercu} ${styles.apercuEcouter}`}>
                <span className={styles.pg}>
                  {[70, 92, 84, 90, 60].map((w, k) => (
                    <i key={w} className={k === 0 ? styles.lu : k === 1 ? styles.enCours : ""} style={{ width: `${w}%` }} />
                  ))}
                </span>
                <span className={styles.miniLecteur}>
                  <b />
                </span>
              </div>
              <h3>
                <Headphones size={20} aria-hidden />
                Lire et écouter
              </h3>
              <p>Le chant joue et le vers chanté s’éclaire mot par mot. Répétez un vers, ralentissez.</p>
            </Link>
            <Link className={styles.facon} href={`/lecture/${exemple.slug}#veillee`}>
              <div className={`${styles.apercu} ${styles.apercuVeillee}`}>
                <svg viewBox="0 0 200 120" aria-hidden>
                  <path d="M30 120 V60 C30 30 70 10 100 6 C130 10 170 30 170 60 V120" fill="none" stroke="#E9CF95" strokeOpacity=".5" />
                </svg>
                <span className={styles.grand}>
                  <i />
                </span>
              </div>
              <h3>
                <Moon size={20} aria-hidden />
                Veillée
              </h3>
              <p>Plein écran, un vers à la fois, comme dans les vidéos MouridLab Kourel.</p>
            </Link>
          </div>
        </section>
      )}

      {pretes.length > 0 && (
        <section className={`${styles.cadre} ${styles.section}`}>
          <div className={styles.teteSection}>
            <div>
              <h2>Prêtes à écouter</h2>
              <p>Les xassidas déjà calées sur leur chant, mot par mot.</p>
            </div>
          </div>
          <div className={styles.grille}>
            {pretes.map((p) => (
              <Link key={p.slug} className={styles.carte} href={`/lecture/${p.slug}#ecouter`}>
                <p dir="rtl" className={styles.ar}>
                  {p.titreArabe}
                </p>
                <h3>{p.titre}</h3>
                <span className={styles.kourel}>
                  <Mic size={14} aria-hidden />
                  {p.kourel}
                </span>
                <div className={styles.bas}>
                  <span>
                    <ListOrdered size={14} aria-hidden />
                    {p.vers} vers
                  </span>
                  <span>
                    <Clock size={14} aria-hidden />
                    {Math.max(1, Math.round(p.duree / 60))} min
                  </span>
                  <span className={styles.ecouter} aria-hidden>
                    <Play size={14} fill="currentColor" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {oeuvres.length > 0 && (
        <section className={`${styles.cadre} ${styles.section}`}>
          <div className={styles.teteSection}>
            <div>
              <h2>Dans le catalogue</h2>
              <p>Fiches, éditions et documents des œuvres.</p>
            </div>
            <Link className={styles.lien} href="/khassidas">
              Toutes les œuvres <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          <ul className={styles.liste}>
            {oeuvres.map((k) => (
              <li key={k.id}>
                <Link href={`/khassidas/${k.slug}?tab=information`}>
                  <span className={styles.liTitre}>
                    {k.arabic_title && (
                      <span dir="rtl" className={styles.ar}>
                        {k.arabic_title}
                      </span>
                    )}
                    <b>{k.title}</b>
                  </span>
                  <span className={styles.theme}>{k.themes?.[0] ?? "Œuvre"}</span>
                  <ArrowRight size={16} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.confiance}>
        <div className={styles.cadre}>
          <div>
            <h2>Une transmission fidèle</h2>
            <Link className={styles.lienClair} href="/communaute">
              Notre méthode <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          <div className={styles.point}>
            <FileText size={22} aria-hidden />
            <div>
              <b>Sources citées</b>
              <p>Chaque texte renvoie à son édition, chaque chant à son enregistrement et à son kourel.</p>
            </div>
          </div>
          <div className={styles.point}>
            <CircleCheck size={22} aria-hidden />
            <div>
              <b>Relu avant publication</b>
              <p>Proposition, relecture, validation, puis publication : rien n’est publié sans relecture.</p>
            </div>
          </div>
          <div className={styles.point}>
            <Code2 size={22} aria-hidden />
            <div>
              <b>Code ouvert</b>
              <p>Le site est libre et indépendant : chacun peut voir comment il fonctionne.</p>
            </div>
          </div>
        </div>
      </section>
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
