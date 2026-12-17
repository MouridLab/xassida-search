import { Clapperboard, Smartphone } from "lucide-react";
import { formatDuration, lyricVideoSources, type LyricVideo } from "@/lib/lyric-videos";

/** Vidéos « vers par vers » d'une œuvre : le texte s'éclaire au rythme du kourel. */
export function LyricVideos({ videos }: { videos: LyricVideo[] }) {
  if (!videos.length) return null;
  return (
    <section
      id="videos"
      aria-labelledby="videos-title"
      className="mx-auto max-w-[1400px] px-5 py-14 lg:px-8"
    >
      <header className="flex items-end justify-between border-b border-line pb-4">
        <div>
          <span className="folio-label">
            <Clapperboard size={13} />
            Vers par vers
          </span>
          <h2 id="videos-title" className="mt-2 text-2xl font-semibold tracking-[-.035em]">
            Écouter en lisant
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
            Le vers chanté s’affiche et s’éclaire mot par mot, au rythme du kourel.
          </p>
        </div>
        <span className="text-xs text-muted">
          {videos.length} vidéo{videos.length > 1 ? "s" : ""}
        </span>
      </header>
      <div className="grid gap-8 pt-6 lg:grid-cols-2">
        {videos.map((video) => {
          const sources = lyricVideoSources(video);
          const duration = formatDuration(video.duration_seconds);
          return (
            <article key={video.id} className="border border-line bg-surface">
              <div className="aspect-video bg-black">
                {sources.embed ? (
                  <iframe
                    src={sources.embed}
                    title={video.title}
                    loading="lazy"
                    allow="encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    className="size-full"
                  />
                ) : (
                  <video
                    controls
                    preload="none"
                    playsInline
                    poster={sources.poster ?? undefined}
                    src={sources.file ?? undefined}
                    className="size-full"
                  >
                    Votre navigateur ne lit pas cette vidéo.
                  </video>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <h3 className="font-semibold leading-7">{video.kourel}</h3>
                  <p className="text-xs text-muted">
                    {video.title}
                    {duration && <> · {duration}</>}
                  </p>
                </div>
                {sources.short && (
                  <a
                    href={sources.short}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 border border-line px-3 py-2 text-[10px] font-bold uppercase tracking-[.12em] text-muted hover:border-gold hover:text-brand"
                  >
                    <Smartphone size={14} />
                    Extrait court
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
