const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** Extract a video ID only from known YouTube hosts; never fetch arbitrary user URLs. */
export function extractYouTubeId(value: string | null | undefined): string | null {
  const input = value?.trim();
  if (!input) return null;
  if (YOUTUBE_ID.test(input)) return input;

  try {
    const url = new URL(input);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const path = url.pathname.split("/").filter(Boolean);

    if (host === "youtu.be") {
      const id = path[0] ?? "";
      return YOUTUBE_ID.test(id) ? id : null;
    }

    if (host !== "youtube.com" && host !== "m.youtube.com" && host !== "youtube-nocookie.com") return null;

    if (url.pathname === "/watch") {
      const id = url.searchParams.get("v") ?? "";
      return YOUTUBE_ID.test(id) ? id : null;
    }

    if (["embed", "shorts", "live", "v"].includes(path[0] ?? "")) {
      const id = path[1] ?? "";
      return YOUTUBE_ID.test(id) ? id : null;
    }
  } catch {
    return null;
  }

  return null;
}

export function canonicalYouTubeUrl(value: string): string | null {
  const id = extractYouTubeId(value);
  return id ? `https://www.youtube.com/watch?v=${id}` : null;
}

export function youTubeEmbedUrl(value: string, autoplay = true): string | null {
  const id = extractYouTubeId(value);
  if (!id) return null;
  const params = new URLSearchParams({
    autoplay: autoplay ? "1" : "0",
    rel: "0",
    modestbranding: "1",
    playsinline: "1",
  });
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

export function formatVideoDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0
    ? `${h}h ${String(m).padStart(2, "0")}m`
    : `${Math.max(1, Math.round(seconds / 60))} min`;
}
