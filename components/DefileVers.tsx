"use client";
// « Ce qui change ici » : de vrais vers, un par xassida calée, qui défilent et s'éclairent mot par mot.
import Link from "next/link";
import { LigneDeVers, useHorlogeMuette } from "@/components/LigneDeVers";
import type { VersDuJour as Vers } from "@/lib/vers-du-jour";
import styles from "./accueil.module.css";

function Carte({ vers, decalage, cache }: { vers: Vers; decalage: number; cache?: boolean }) {
  const t = useHorlogeMuette(vers.debut, vers.fin, decalage);
  return (
    <li aria-hidden={cache || undefined}>
      <Link href={vers.href} tabIndex={cache ? -1 : undefined} className={styles.defileCarte}>
        <LigneDeVers vers={vers} temps={t} />
        <span dir="rtl" className={styles.defileAr}>
          {vers.titreArabe}
        </span>
        <span className={styles.defileTitre}>
          {vers.titre} · vers {vers.numero}
        </span>
        <span className={styles.defileKourel}>{vers.kourel}</span>
      </Link>
    </li>
  );
}

export function DefileVers({ vers }: { vers: Vers[] }) {
  if (!vers.length) return null;
  // La liste deux fois de suite : quand la première est passée, la seconde prend sa place sans saut.
  return (
    <div className={styles.defile} aria-label="Des vers, chacun sur la voix de son kourel">
      <ul className={styles.defileRail} style={{ animationDuration: `${vers.length * 9}s` }}>
        {[...vers, ...vers].map((v, k) => (
          <Carte key={`${v.slug}-${k}`} vers={v} decalage={(k % vers.length) * 1.7} cache={k >= vers.length} />
        ))}
      </ul>
    </div>
  );
}
