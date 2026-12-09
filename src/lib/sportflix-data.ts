// Type definitions and static lists. All movies & highlights now come from the database.

export type Movie = {
  id: string;
  title: string;
  poster: string;
  thumbnail?: string | null;
  year: number;
  genre: string;
  rating: number;
  duration: string;
  language: string;
  country: string;
  translator?: string;
  director: string;
  production_company?: string;
  description: string;
  downloads: number;
  is_translated: boolean;
  is_trending: boolean;
  is_rwandan: boolean;
  video_url?: string | null;
  youtube_url?: string | null;
  part_label?: string | null;
  /** All A/B/C parts when this card represents a grouped movie. */
  parts?: Movie[];
  series_title?: string | null;
  season_number?: number | null;
  episode_number?: number | null;
};

export type Highlight = {
  id: string;
  title: string;
  thumbnail: string;
  category: string;
  duration: string;
  description: string;
  views: number;
  video_url?: string | null;
};

export const CATEGORIES = [
  "Action", "Drama", "Romance", "Sci-Fi", "Thriller", "Comedy", "Horror", "Animation",
  "Crime", "Fantasy", "Historical", "Documentary", "Cyberpunk", "Adventure",
];

export const SPORT_CATEGORIES = [
  "Football", "Basketball", "Volleyball", "World Cup", "Champions League", "AFCON", "Rwanda League",
];

export const PREMIUM_PLANS = [
  { name: "Guest", price: 0, period: "Free forever", features: ["Watch any movie", "Download in SD", "Browse highlights", "Ads supported"], cta: "Start Watching", highlight: false },
  { name: "Gold", price: 4.99, period: "per month", features: ["Zero ads", "Full HD streaming", "Faster downloads", "Watchlist & history", "Early access drops"], cta: "Go Gold", highlight: true },
  { name: "Platinum", price: 9.99, period: "per month", features: ["Everything in Gold", "4K Ultra HD", "Exclusive originals", "8 device profiles", "Offline download bank"], cta: "Go Platinum", highlight: false },
];

/** Map a raw DB row → Movie. */
export function mapMovieRow(m: any): Movie {
  return {
    id: m.id,
    title: m.title,
    poster: m.poster_url,
    thumbnail: m.thumbnail_url ?? null,
    year: m.year ?? new Date().getFullYear(),
    genre: m.genre ?? "",
    rating: Number(m.rating ?? 0),
    duration: m.duration ?? "",
    language: m.language ?? "EN",
    country: m.country ?? "",
    translator: m.translator ?? undefined,
    director: m.director ?? "",
    production_company: m.production_company ?? "",
    description: m.description ?? "",
    downloads: m.downloads ?? 0,
    is_translated: !!m.is_translated,
    is_trending: !!m.is_trending,
    video_url: m.video_url,
    youtube_url: m.youtube_url ?? null,
    part_label: m.part_label ?? null,
    series_title: m.series_title ?? null,
    season_number: m.season_number ?? null,
    episode_number: m.episode_number ?? null,
  };
}

/** A shared key for A/B/C uploads; ordinary movies and episodes are not grouped. */
export function moviePartGroupKey(movie: Movie): string | null {
  if (!movie.part_label?.trim()) return null;
  const series = movie.series_title?.trim();
  const title = movie.title
    .replace(/\s*(?:[-–—:]\s*)?(?:part|pt\.?)\s*(?:[a-z]|\d+)\s*$/i, "")
    .trim();
  return (series || title).toLowerCase();
}

function comparePartLabels(a: Movie, b: Movie): number {
  return (a.part_label ?? "").localeCompare(b.part_label ?? "", undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

/** Collapse Part A/B/C rows into one card while preserving every playable part. */
export function groupMovieParts(movies: Movie[]): Movie[] {
  const groups = new Map<string, Movie[]>();
  for (const movie of movies) {
    const key = moviePartGroupKey(movie);
    if (!key) continue;
    const parts = groups.get(key) ?? [];
    parts.push(movie);
    groups.set(key, parts);
  }

  const emitted = new Set<string>();
  const result: Movie[] = [];
  for (const movie of movies) {
    const key = moviePartGroupKey(movie);
    if (!key) {
      result.push(movie);
      continue;
    }
    if (emitted.has(key)) continue;
    emitted.add(key);
    const parts = [...(groups.get(key) ?? [movie])].sort(comparePartLabels);
    const first = parts[0] ?? movie;
    result.push({
      ...first,
      parts,
      is_trending: parts.some((part) => part.is_trending),
    });
  }
  return result;
}

/** Map a raw DB row → Highlight. */
export function mapHighlightRow(h: any): Highlight {
  return {
    id: h.id,
    title: h.title,
    thumbnail: h.thumbnail_url,
    category: h.category ?? "Football",
    duration: h.duration ?? "",
    description: h.description ?? "",
    views: h.views ?? 0,
    video_url: h.video_url,
  };
}
