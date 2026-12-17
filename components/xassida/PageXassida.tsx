"use client";
// La page d'une xassida : une seule porte, quatre onglets (Lire, Écouter, Veillée, Comprendre).
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, ExternalLink, FileText, Headphones, Info, Mic2, Moon } from "lucide-react";
import { Lecteur, type ModeLecteur } from "@/components/lecteur/Lecteur";
import { formatDuree } from "@/lib/calage";
import type { Xassida } from "@/lib/xassidas";
import styles from "./xassida.module.css";

type Onglet = "lire" | "ecouter" | "veillee" | "comprendre";

export function PageXassida({ x, ongletDemande }: { x: Xassida; ongletDemande?: string }) {
  const calage = x.calage;
  const peutEcouter = Boolean(calage || x.audio || x.youtube);
  const onglets: [Onglet, string, typeof BookOpen][] = [
    ["lire", "Lire", BookOpen],
    ...(peutEcouter
      ? ([["ecouter", "Écouter", Headphones]] as [Onglet, string, typeof BookOpen][])
      : []),
    ...(calage ? ([["veillee", "Veillée", Moon]] as [Onglet, string, typeof BookOpen][]) : []),
    ["comprendre", "Comprendre", Info],
  ];
  const valide = (o: string | undefined): o is Onglet => onglets.some(([id]) => id === o);
  const [onglet, setOnglet] = useState<Onglet>(valide(ongletDemande) ? ongletDemande : "lire");
  const [debut, setDebut] = useState<number | null>(null);

  // Adresse directe : #ecouter, #veillee, #comprendre, ou #t=45 pour écouter à partir de 45 s.
  useEffect(() => {
    const h = location.hash.slice(1);
    const t = /^t=(\d+(?:\.\d+)?)$/.exec(h);
    if (t && calage) {
      setDebut(Number(t[1]));
      setOnglet("ecouter");
    } else if (valide(h)) setOnglet(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choisir = useCallback((o: Onglet) => {
    setOnglet(o);
    history.replaceState(null, "", o === "lire" ? location.pathname : `#${o}`);
  }, []);

  const sousTitre = [
    x.auteur,
    x.vers ? `${x.vers} vers` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <main className={styles.page}>
      <section className={styles.entete}>
        <div className={styles.cadre}>
          <Link href="/khassidas" className={styles.fil}>
            <ArrowLeft size={14} aria-hidden /> Xassidas
          </Link>
          <div className={styles.titre}>
            <span className="folio-label">{calage ? "Œuvre calée sur le chant" : "Œuvre"}</span>
            {x.titreArabe && (
              <p dir="rtl" className={styles.arabe}>
                {x.titreArabe}
              </p>
            )}
            <h1>{x.titre}</h1>
            <p className={styles.sous}>{sousTitre}</p>
          </div>
          {x.versions.length > 0 && calage && (
            <Versions versions={x.versions} actuelle={calage.slug} onglet={onglet} />
          )}
          <nav className={styles.onglets} aria-label="Façon de lire">
            {onglets.map(([id, nom, Icone]) => (
              <button
                key={id}
                aria-current={onglet === id ? "page" : undefined}
                onClick={() => choisir(id)}
              >
                <Icone size={17} aria-hidden />
                {nom}
              </button>
            ))}
          </nav>
        </div>
      </section>

      {calage ? (
        <Lecteur
          key={calage.slug}
          calage={calage}
          mode={onglet === "comprendre" ? "lire" : (onglet as ModeLecteur)}
          onMode={(m) => choisir(m)}
          masque={onglet === "comprendre"}
          debut={debut}
        />
      ) : (
        onglet !== "comprendre" && <SansCalage x={x} ecouter={onglet === "ecouter"} />
      )}

      {onglet === "comprendre" && <Comprendre x={x} />}
    </main>
  );
}

/** Œuvre sans calage : son enregistrement (s'il y en a un) au-dessus de son texte ou de son PDF. */
function SansCalage({ x, ecouter }: { x: Xassida; ecouter: boolean }) {
  return (
    <div className={styles.fond}>
      <div className={styles.cadre}>
        {ecouter && x.youtube && (
          <div className={styles.video}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${x.youtube}?rel=0`}
              title={`Enregistrement de ${x.titre}`}
              allow="encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}
        {ecouter && x.audio && (
          <audio className={styles.audio} src={x.audio} controls preload="metadata">
            Votre navigateur ne lit pas l’audio.
          </audio>
        )}
        {x.texte.length ? (
          <ol className={styles.texte}>
            {x.texte.map((v) => (
              <li key={v.id}>
                {v.verse_start && <span className={styles.num}>{v.verse_start}</span>}
                {v.arabic_text && (
                  <p dir="rtl" className={styles.ar}>
                    {v.arabic_text}
                  </p>
                )}
                {v.transcription && <p className={styles.translit}>{v.transcription}</p>}
                {v.french_translation && <p className={styles.trad}>{v.french_translation}</p>}
              </li>
            ))}
          </ol>
        ) : x.pdf ? (
          <div className={styles.pdf}>
            <iframe src={x.pdf} title={`Document de ${x.titre}`} />
            <a href={x.pdf} target="_blank" rel="noreferrer" className={styles.lien}>
              Ouvrir le document <ExternalLink size={14} aria-hidden />
            </a>
          </div>
        ) : (
          <p className={styles.vide}>
            Le texte de cette xassida n’est pas encore en ligne.{" "}
            <Link href="/communaute" className={styles.lien}>
              Proposer une source
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

/** Choisir la version : quel kourel, sur quel dadj. Une même xassida peut être chantée par plusieurs kourels,
 *  et sur plusieurs dadj. */
function Versions({ versions, actuelle, onglet }: { versions: Xassida["versions"]; actuelle: string; onglet: Onglet }) {
  const ancre = onglet === "lire" ? "" : `#${onglet}`;
  return (
    <div className={styles.versions}>
      <span className={styles.versionsTitre}>
        {versions.length > 1 ? `${versions.length} versions chantées` : "Version chantée"}
      </span>
      <ul>
        {versions.map((v) => (
          <li key={v.slug}>
            <Link
              href={`?version=${v.slug}${ancre}`}
              scroll={false}
              replace
              aria-current={v.slug === actuelle ? "true" : undefined}
            >
              <Mic2 size={15} aria-hidden />
              <span>
                <strong>{v.kourel}</strong>
                <small>
                  {v.dadj ? `Dadj ${v.dadj}` : "Dadj non renseigné"} · {formatDuree(v.duree)}
                </small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Comprendre({ x }: { x: Xassida }) {
  const c = x.calage;
  const lignes: [string, React.ReactNode][] = [
    ["Auteur", x.auteur],
    ...(x.vers ? ([["Vers", x.vers]] as [string, React.ReactNode][]) : []),
    ...(x.themes.length ? ([["Thèmes", x.themes.join(", ")]] as [string, React.ReactNode][]) : []),
    ...(x.autresNoms.length
      ? ([["Autres noms", x.autresNoms.join(", ")]] as [string, React.ReactNode][])
      : []),
    ...(x.source ? ([["Source du texte", x.source]] as [string, React.ReactNode][]) : []),
    ["Relecture", x.reluPar ? `Relu par ${x.reluPar}` : "Pas encore relu par un connaisseur"],
  ];
  return (
    <div className={styles.cadre}>
      <div className={styles.comprendre}>
        <section>
          <h2>Présentation</h2>
          {x.description ? (
            <p className={styles.description}>{x.description}</p>
          ) : (
            <p className={styles.attente}>
              La présentation de cette xassida n’est pas encore rédigée. Elle citera ses sources et
              sera relue avant publication.
            </p>
          )}
          <dl className={styles.fiche}>
            {lignes.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {c && (
          <section>
            <h2>Enregistrement</h2>
            <dl className={styles.fiche}>
              <div>
                <dt>Kourel</dt>
                <dd>{c.kourel}</dd>
              </div>
              {c.dadj && (
                <div>
                  <dt>Dadj</dt>
                  <dd>{c.dadj}</dd>
                </div>
              )}
              <div>
                <dt>Durée</dt>
                <dd>{formatDuree(c.audio.duration)}</dd>
              </div>
              {c.source && (
                <div>
                  <dt>Source</dt>
                  <dd>
                    <a href={c.source} target="_blank" rel="noreferrer" className={styles.lien}>
                      Enregistrement original <ExternalLink size={13} aria-hidden />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </section>
        )}

        {(x.documents.length > 0 || x.pdf) && (
          <section>
            <h2>Documents</h2>
            <ul className={styles.documents}>
              {x.pdf && (
                <li>
                  <a href={x.pdf} target="_blank" rel="noreferrer">
                    <FileText size={17} aria-hidden />
                    <span>
                      <b>Document de référence</b>
                      <small>PDF</small>
                    </span>
                  </a>
                </li>
              )}
              {x.documents.map((d) => (
                <li key={d.url}>
                  <a href={d.url} target="_blank" rel="noreferrer">
                    <FileText size={17} aria-hidden />
                    <span>
                      <b>{d.titre}</b>
                      <small>{d.detail}</small>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {x.voisines.length > 0 && (
          <section>
            <h2>Sur les mêmes thèmes</h2>
            <ul className={styles.voisines}>
              {x.voisines.map((v) => (
                <li key={v.slug}>
                  <Link href={`/khassidas/${v.slug}`}>
                    <b>{v.titre}</b>
                    {v.titreArabe && (
                      <span dir="rtl" className={styles.ar}>
                        {v.titreArabe}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className={styles.signaler}>
          Une erreur, une source à ajouter ?{" "}
          <Link href="/communaute" className={styles.lien}>
            Nous l’écrire
          </Link>
        </p>
      </div>
    </div>
  );
}
