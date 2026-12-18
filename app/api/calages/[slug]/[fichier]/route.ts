import { NextResponse } from "next/server";
import { signedMediaUrl } from "@/lib/minio";
import { chargerCalage, cleMedia, fichiersAutorises } from "@/lib/calages-serveur";

// Pages et enregistrement d'un calage, rangés dans le stockage des médias sous calages/<slug>/.
// Seuls les fichiers que le calage déclare sont servis, par une adresse signée de courte durée.
export async function GET(_: Request, { params }: { params: Promise<{ slug: string; fichier: string }> }) {
  const { slug, fichier } = await params;
  const calage = await chargerCalage(slug);
  if (!calage || !fichiersAutorises(calage).has(fichier))
    return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
  try {
    return NextResponse.redirect(await signedMediaUrl(cleMedia(slug, fichier), 900));
  } catch {
    return NextResponse.json({ error: "Stockage indisponible" }, { status: 503 });
  }
}
