import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Xassida Search — Accueil">
      <span className="grid size-8 place-items-center rounded-lg bg-brand font-arabic text-xl leading-none text-surface">
        خ
      </span>
      <strong className="hidden text-[16px] font-semibold tracking-[-.01em] text-ink sm:block">
        Xassida Search
      </strong>
    </Link>
  );
}
