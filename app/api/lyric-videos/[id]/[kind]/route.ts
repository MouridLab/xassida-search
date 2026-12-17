import { NextResponse } from "next/server";
import { isLyricVideoKind } from "@/lib/lyric-videos";
import { signedMediaUrl } from "@/lib/minio";
import { publicServerClient } from "@/lib/supabase";

const columns = {
  video: "video_object_key",
  short: "short_object_key",
  poster: "poster_object_key",
} as const;

/** Redirige vers une URL signée du fichier ; la RLS ne laisse passer que les vidéos validées. */
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string; kind: string }> },
) {
  const { id, kind } = await params;
  if (!isLyricVideoKind(kind))
    return NextResponse.json({ error: "Fichier inconnu" }, { status: 404 });
  const { data, error } = await publicServerClient()
    .from("lyric_videos")
    .select(columns[kind])
    .eq("id", id)
    .eq("is_verified", true)
    .single();
  const key = (data as Record<string, string | null> | null)?.[columns[kind]];
  if (error || !key) return NextResponse.json({ error: "Vidéo introuvable" }, { status: 404 });
  // Une vidéo de 40 min se regarde longtemps : l'URL reste valable 3 h.
  return NextResponse.redirect(await signedMediaUrl(key, kind === "poster" ? 900 : 3 * 3600));
}
