import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageXassida } from "@/components/xassida/PageXassida";
import { chargerXassida } from "@/lib/xassidas";

// Anciennes adresses (?tab=information…) → onglets de la page.
const ONGLETS: Record<string, string> = { information: "comprendre", audio: "ecouter", lecture: "lire" };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const x = await chargerXassida((await params).slug);
  if (!x) return {};
  return {
    title: x.titre,
    description: x.description ?? `${x.titre}${x.titreArabe ? ` (${x.titreArabe})` : ""}, de ${x.auteur} : lire, écouter, comprendre.`,
  };
}

export default async function PageOeuvre({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string; version?: string }>;
}) {
  const [{ slug }, { tab, version }] = await Promise.all([params, searchParams]);
  const x = await chargerXassida(slug, version);
  if (!x) notFound();
  return <PageXassida x={x} ongletDemande={tab ? (ONGLETS[tab] ?? tab) : undefined} />;
}
