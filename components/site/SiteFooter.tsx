import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-8 text-xs text-muted sm:px-8">
        <span>Xassida Search · MouridLab</span>
        <span className="hidden sm:inline">Ce site ne remplace pas l’enseignement d’un maître.</span>
        <nav className="ml-auto flex gap-5">
          <Link href="/communaute" className="hover:text-ink">
            Contribuer
          </Link>
          <a href="https://github.com/MouridLab/xassida-search" target="_blank" rel="noreferrer" className="hover:text-ink">
            Code source
          </a>
        </nav>
      </div>
    </footer>
  );
}
