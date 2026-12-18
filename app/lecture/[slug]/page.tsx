import { notFound, permanentRedirect } from "next/navigation";
import { chargerCalage } from "@/lib/calages-serveur";

// Ancienne adresse du lecteur : tout est maintenant sur la page de la xassida (le #ecouter est conservé).
export default async function AncienLecteur({ params }: { params: Promise<{ slug: string }> }) {
  const calage = await chargerCalage((await params).slug);
  if (!calage) notFound();
  permanentRedirect(`/khassidas/${calage.oeuvre ?? calage.slug}`);
}
