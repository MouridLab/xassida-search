import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  formatDuration,
  lyricVideoObjectKey,
  lyricVideoRow,
  lyricVideoSources,
  mp4MoovDuration,
  youtubeId,
  type LyricVideo,
} from "../lib/lyric-videos";

const video: LyricVideo = {
  id: "v1",
  slug: "muqadimatul-amdah",
  title: "Muqadimatul amdah",
  kourel: "Kourel1 Nationale - HTDKH",
  duration_seconds: 2516.5,
  youtube_url: null,
  short_youtube_url: null,
  short_object_key: "videos/k/muqadimatul-amdah/short.mp4",
  poster_object_key: "videos/k/muqadimatul-amdah/miniature.png",
};

describe("vidéos vers par vers", () => {
  it("range le kit sous videos/{œuvre}/{slug}/", () => {
    expect(lyricVideoObjectKey("k1", "muqadimatul-amdah", "video")).toBe(
      "videos/k1/muqadimatul-amdah/video.mp4",
    );
    expect(lyricVideoObjectKey("k1", "../Ra Iyya", "poster")).toBe(
      "videos/k1/-ra-iyya/miniature.png",
    );
    expect(() => lyricVideoObjectKey("k1", "../", "video")).toThrow();
  });

  it("reconnaît les adresses YouTube", () => {
    expect(youtubeId("https://youtu.be/N5SGH1eOaPs?si=abc")).toBe("N5SGH1eOaPs");
    expect(youtubeId("https://www.youtube.com/watch?v=N5SGH1eOaPs")).toBe("N5SGH1eOaPs");
    expect(youtubeId("https://youtube.com/shorts/N5SGH1eOaPs")).toBe("N5SGH1eOaPs");
    expect(youtubeId("https://evil.example/watch?v=N5SGH1eOaPs")).toBeNull();
    expect(youtubeId("pas une adresse")).toBeNull();
  });

  it("préfère YouTube quand la vidéo y est publiée, sinon le bucket", () => {
    expect(lyricVideoSources(video)).toEqual({
      embed: null,
      file: "/api/lyric-videos/v1/video",
      poster: "/api/lyric-videos/v1/poster",
      short: "/api/lyric-videos/v1/short",
    });
    const published = lyricVideoSources({
      ...video,
      youtube_url: "https://youtu.be/N5SGH1eOaPs",
      short_youtube_url: "https://youtube.com/shorts/abcdefgh",
    });
    expect(published.embed).toBe("https://www.youtube-nocookie.com/embed/N5SGH1eOaPs");
    expect(published.file).toBeNull();
    expect(published.short).toBe("https://www.youtube.com/shorts/abcdefgh");
  });

  it("écrit des durées lisibles", () => {
    expect(formatDuration(2516.5)).toBe("41 min 57 s");
    expect(formatDuration(157.2)).toBe("2 min 37 s");
    expect(formatDuration(54)).toBe("54 s");
    expect(formatDuration(4 * 3600 + 27 * 60)).toBe("4 h 27");
    expect(formatDuration(null)).toBeNull();
  });

  it("prépare la ligne depuis le project.json du kit", () => {
    const row = lyricVideoRow(
      {
        format: "xassida-calage/1",
        slug: "muqadimatul-amdah",
        title: "Muqadimatul amdah",
        kourel: " Kourel1 Nationale - HTDKH ",
        sources: { audio: "https://youtu.be/N5SGH1eOaPs" },
      },
      "k1",
      { video: 1000, poster: true },
      2516.501,
    );
    expect(row).toMatchObject({
      kourel: "Kourel1 Nationale - HTDKH",
      video_object_key: "videos/k1/muqadimatul-amdah/video.mp4",
      short_object_key: null,
      poster_object_key: "videos/k1/muqadimatul-amdah/miniature.png",
      duration_seconds: 2516.5,
      audio_source_url: "https://youtu.be/N5SGH1eOaPs",
    });
    expect(() => lyricVideoRow({ slug: "x", title: "X" }, "k1", { video: 1 }, null)).toThrow(
      /kourel/,
    );
    expect(() =>
      lyricVideoRow(
        { format: "autre", slug: "x", title: "X", kourel: "K" },
        "k1",
        { video: 1 },
        null,
      ),
    ).toThrow(/Format/);
  });

  it("lit la durée dans la boîte mvhd", () => {
    const moov = Buffer.alloc(8 + 108);
    moov.writeUInt32BE(moov.length, 0);
    moov.write("moov", 4, "latin1");
    moov.writeUInt32BE(108, 8);
    moov.write("mvhd", 12, "latin1");
    moov.writeUInt32BE(1000, 8 + 20); // timescale
    moov.writeUInt32BE(2516501, 8 + 24); // durée
    expect(mp4MoovDuration(moov)).toBeCloseTo(2516.501);
    expect(mp4MoovDuration(Buffer.alloc(16))).toBeNull();
  });

  it("n'autorise la publication qu'avec l'accord du kourel", () => {
    const sql = readFileSync("supabase/migrations/017_lyric_videos.sql", "utf8");
    expect(sql).toContain("check (not is_verified or kourel_consent)");
    expect(sql).toContain("enable row level security");
    expect(sql).toMatch(/is_verified and exists\(select 1 from public\.khassidas/);
  });
});
