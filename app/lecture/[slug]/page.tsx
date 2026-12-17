import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lecteur } from "@/components/lecteur/Lecteur";
import { chargerCalage, listerCalages } from "@/lib/calages-serveur";
import { isConfigured, publicServerClient } from "@/lib/supabase";

export async function generateStaticParams() {
  return (await listerCalages()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const calage = await chargerCalage((await params).slug);
  if (!calage) return {};
  return {
    title: `${calage.title} — lire et écouter`,
    description: `${calage.title} (${calage.titleArabic}), ${calage.verseCount} vers, chanté par ${calage.kourel} : le texte s’éclaire au rythme du chant.`,
  };
}

export default async function PageLecture({ params }: { params: Promise<{ slug: string }> }) {
  const calage = await chargerCalage((await params).slug);
  if (!calage) notFound();
  // Lien vers la fiche, seulement si l'œuvre est publiée dans le catalogue.
  let oeuvre: { slug: string; title: string } | null = null;
  if (calage.oeuvre && isConfigured) {
    const { data } = await publicServerClient()
      .from("khassidas")
      .select("slug,title")
      .eq("slug", calage.oeuvre)
      .eq("is_verified", true)
      .maybeSingle();
    oeuvre = data;
  }
  return <Lecteur calage={calage} oeuvre={oeuvre} />;
}
