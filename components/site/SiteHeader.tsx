"use client";
// Le même en-tête sur toutes les pages : trois liens, rien de plus.
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";

const liens = [
  ["Xassidas", "/", (p: string) => p === "/" || p.startsWith("/khassidas") || p.startsWith("/lecture") || p.startsWith("/search")],
  ["Kourels", "/kourels", (p: string) => p.startsWith("/kourels")],
  ["À propos", "/a-propos", (p: string) => p.startsWith("/a-propos")],
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [sombre, setSombre] = useState(false);
  useEffect(() => {
    const actif =
      localStorage.getItem("xassida-theme") === "dark" ||
      (!localStorage.getItem("xassida-theme") && matchMedia("(prefers-color-scheme: dark)").matches);
    setSombre(actif);
    document.documentElement.classList.toggle("dark", actif);
  }, []);
  function basculer() {
    const v = !sombre;
    setSombre(v);
    document.documentElement.classList.toggle("dark", v);
    localStorage.setItem("xassida-theme", v ? "dark" : "light");
  }
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-6 px-5 sm:px-8">
        <Logo />
        <nav className="ml-auto flex h-full items-center" aria-label="Menu">
          {liens.map(([nom, href, actif]) => (
            <Link
              key={href}
              href={href}
              aria-current={actif(pathname) ? "page" : undefined}
              className={cn(
                "relative grid h-full place-items-center whitespace-nowrap px-2.5 text-[10px] font-semibold uppercase tracking-[.12em] text-muted transition hover:text-ink sm:px-4 sm:text-[11px]",
                actif(pathname) && "text-ink after:absolute after:bottom-0 after:h-px after:w-full after:bg-gold",
              )}
            >
              {nom}
            </Link>
          ))}
        </nav>
        <button
          onClick={basculer}
          className="grid size-9 place-items-center rounded-lg text-muted transition hover:text-ink"
          aria-label={sombre ? "Mode clair" : "Mode sombre"}
        >
          {sombre ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>
    </header>
  );
}
