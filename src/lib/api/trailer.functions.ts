import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Finds the top YouTube result for a trailer search, so it can be embedded in-app.
export const findTrailer = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ query: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    try {
      const res = await fetch(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(data.query)}`,
        { headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "en" } },
      );
      if (!res.ok) return { videoId: null as string | null };
      const html = await res.text();
      const m = html.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
      return { videoId: m?.[1] ?? null };
    } catch (e) {
      console.error("findTrailer failed", e);
      return { videoId: null as string | null };
    }
  });
