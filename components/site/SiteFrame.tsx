import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

// Un seul cadre pour tout le site : le même en-tête et le même pied de page partout.
export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="min-h-[calc(100vh-64px)]">{children}</div>
      <SiteFooter />
    </>
  );
}
