import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { canonicalYouTubeUrl, extractYouTubeId, formatVideoDuration } from "@/lib/youtube";

const clean = (value: unknown, max = 5000) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const validYear = (value: unknown) => {
  const year = Number.parseInt(String(value ?? "").slice(0, 4), 10);
  return year >= 1880 && year <= 2100 ? year : null;
};

function playerResponseFromHtml(html: string): any | null {
  const marker = html.search(/ytInitialPlayerResponse\s*=\s*/);
  if (marker < 0) return null;
  const start = html.indexOf("{", marker);
  if (start < 0) return null;

  let depth = 0;
  let quoted = false;
  let escaped = false;
  for (let i = start; i < html.length; i += 1) {
    const char = html[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (char === "\\" && quoted) {
      escaped = true;
      continue;
    }
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (quoted) continue;
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0) {
      try {
        return JSON.parse(html.slice(start, i + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

async function getJson(url: string) {
  const response = await fetch(url, {
    headers: { Accept: "application/json", "Accept-Language": "en" },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Metadata request failed (${response.status})`);
  return response.json();
}

export const fetchYouTubeMovieDetails = createServerFn({ method: "POST" })
  .validator((input: unknown) => z.object({ url: z.string().trim().min(10).max(500) }).parse(input))
  .handler(async ({ data }) => {
    const videoId = extractYouTubeId(data.url);
    const youtubeUrl = canonicalYouTubeUrl(data.url);
    if (!videoId || !youtubeUrl) throw new Error("Paste a valid YouTube video link.");

    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(youtubeUrl)}&format=json`;
    const [oembedResult, watchResult] = await Promise.allSettled([
      getJson(oembedUrl),
      fetch(youtubeUrl, {
        headers: { Accept: "text/html", "Accept-Language": "en" },
        signal: AbortSignal.timeout(12000),
      }),
    ]);

    const oembed = oembedResult.status === "fulfilled" ? (oembedResult.value as any) : null;
    let player: any = null;
    if (watchResult.status === "fulfilled" && watchResult.value.ok) {
      player = playerResponseFromHtml(await watchResult.value.text());
    }

    const details = player?.videoDetails ?? {};
    const microformat = player?.microformat?.playerMicroformatRenderer ?? {};
    const title = clean(details.title, 200) || clean(oembed?.title, 200);
    if (!title && !oembed) throw new Error("YouTube details could not be loaded. Check that the video is public.");

    const seconds = Number(details.lengthSeconds ?? 0);
    return {
      youtube_url: youtubeUrl,
      title: title || "YouTube movie",
      description: clean(details.shortDescription),
      production_company: clean(details.author, 160) || clean(oembed?.author_name, 160),
      year: validYear(microformat.publishDate) ?? validYear(microformat.uploadDate),
      genre: clean(microformat.category, 80) || "Drama",
      duration: seconds > 0 ? formatVideoDuration(seconds) : "",
      poster_url: clean(oembed?.thumbnail_url, 1000) || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      thumbnail_url: clean(oembed?.thumbnail_url, 1000) || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  });

function inferGenre(text: string): string | null {
  const genres = ["Action", "Drama", "Romance", "Science fiction", "Thriller", "Comedy", "Horror", "Animation", "Crime", "Fantasy", "Historical", "Documentary", "Adventure"];
  const lower = text.toLowerCase();
  return genres.find((genre) => lower.includes(genre.toLowerCase())) ?? null;
}

function safeImageUrl(value: unknown): string {
  const image = clean(value, 1000);
  if (!image) return "";
  try {
    const url = new URL(image);
    return url.protocol === "https:" && url.hostname === "upload.wikimedia.org" ? url.toString() : "";
  } catch {
    return "";
  }
}

export const autofillMovieDetails = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ title: z.string().trim().min(2).max(160) }).parse(input))
  .handler(async ({ data }) => {
    const params = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: `${data.title} film`,
      gsrlimit: "1",
      prop: "extracts|pageimages",
      exintro: "1",
      explaintext: "1",
      piprop: "thumbnail|original",
      format: "json",
      origin: "*",
    });
    const result = await getJson(`https://en.wikipedia.org/w/api.php?${params.toString()}`) as any;
    const pages = Object.values(result?.query?.pages ?? {}) as any[];
    const page = pages.sort((a, b) => Number(a.index ?? 0) - Number(b.index ?? 0))[0];
    if (!page) throw new Error("No automatic details found. You can still enter them manually.");

    const description = clean(page.extract);
    const image = safeImageUrl(page.original?.source) || safeImageUrl(page.thumbnail?.source);
    const yearMatch = description.match(/\b(?:18|19|20)\d{2}\b/);
    return {
      title: clean(page.title, 200).replace(/\s+\((?:\d{4}\s+)?film\)$/i, "") || data.title,
      description,
      year: validYear(yearMatch?.[0]),
      genre: inferGenre(description),
      poster_url: image,
      thumbnail_url: image,
    };
  });
