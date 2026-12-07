/** Build a YouTube search query / URL for a movie/series trailer. */
export function trailerQuery(title: string, year?: number | null, seriesTitle?: string | null) {
  const base = seriesTitle ? `${seriesTitle} ${title}` : title;
  return `${base}${year ? ` ${year}` : ""} official trailer`;
}

export function youtubeTrailerUrl(title: string, year?: number | null, seriesTitle?: string | null) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(trailerQuery(title, year, seriesTitle))}`;
}

export const TRAILER_EVENT = "wb7:trailer";

/** Open the trailer inside the app (handled by <TrailerPlayer /> in the root layout). */
export function openTrailer(title: string, year?: number | null, seriesTitle?: string | null) {
  window.dispatchEvent(
    new CustomEvent(TRAILER_EVENT, { detail: { title, query: trailerQuery(title, year, seriesTitle) } }),
  );
}
