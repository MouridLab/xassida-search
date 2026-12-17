import Link from "next/link";
import { Headphones, Moon } from "lucide-react";
import { formatDuree, type ResumeCalage } from "@/lib/calage";

/** En tête de fiche : l'œuvre est calée sur un chant, on peut la lire en l'écoutant. */
export function BandeauEcoute({ calage }: { calage: ResumeCalage }) {
  // La fiche (ReaderView) remonte de 72 px : la marge basse lui laisse la place.
  return (
    <div className="relative z-[61] mb-[72px] border-b border-line bg-[rgb(var(--brand)/0.1)] px-5 py-3 lg:px-8">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span className="font-semibold text-brand">Calée sur le chant, mot par mot</span>
        <span className="text-muted">
          {calage.kourel} · {calage.vers} vers · {formatDuree(calage.duree)}
        </span>
        <span className="ml-auto flex gap-2">
          <Link
            href={`/lecture/${calage.slug}#ecouter`}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-brand px-4 text-xs font-semibold text-surface"
          >
            <Headphones size={15} aria-hidden /> Lire et écouter
          </Link>
          <Link
            href={`/lecture/${calage.slug}#veillee`}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink"
          >
            <Moon size={15} aria-hidden /> Veillée
          </Link>
        </span>
      </div>
    </div>
  );
}
