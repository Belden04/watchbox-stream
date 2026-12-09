import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, Youtube } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { groupMovieParts, mapMovieRow, type Movie } from "@/lib/sportflix-data";
import { MovieCard } from "@/components/sportflix/MovieCard";
import { AdChannel } from "@/components/sportflix/AdChannel";

const db = supabase as any;

type RwandanSearch = { q: string };

export const Route = createFileRoute("/rwandan-movies")({
  validateSearch: (search: Record<string, unknown>): RwandanSearch => ({
    q: typeof search.q === "string" ? search.q : "",
  }),
  head: () => ({
    meta: [
      { title: "Rwandan Movies — WatchBox7" },
      { name: "description", content: "Watch Rwandan movies from YouTube directly on WatchBox7, in a dedicated Rwandan collection." },
      { property: "og:title", content: "Rwandan Movies — WatchBox7" },
      { property: "og:description", content: "Discover and watch Rwandan movies without leaving WatchBox7." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RwandanMoviesPage,
});

function RwandanMoviesPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.from("movies")
      .select("*")
      .eq("is_rwandan", true)
      .order("created_at", { ascending: false })
      .then(({ data }: { data: any[] | null }) => {
        setMovies(groupMovieParts((data ?? []).map(mapMovieRow)));
        setLoading(false);
      });
  }, []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return movies;
    return movies.filter((movie) =>
      movie.title.toLowerCase().includes(query) ||
      movie.genre.toLowerCase().includes(query) ||
      (movie.production_company ?? "").toLowerCase().includes(query) ||
      (movie.parts ?? []).some((part) => `part ${part.part_label}`.toLowerCase().includes(query)),
    );
  }, [movies, q]);

  return (
    <div className="pt-24">
      <div className="mx-auto max-w-[1600px] px-4 md:px-8">
        <header className="mb-8 max-w-3xl">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em] text-primary">
            <Youtube className="size-3.5" /> YouTube collection
          </p>
          <h1 className="font-display text-5xl font-black tracking-tighter md:text-6xl">Rwandan Movies</h1>
          <p className="mt-3 text-muted-foreground">A dedicated home for Rwandan films. Watch every YouTube movie right here on WatchBox7.</p>
        </header>

        <div className="relative mb-8 max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(event) => navigate({ search: { q: event.target.value }, replace: true })}
            placeholder="Search Rwandan movies…"
            className="w-full rounded-full border border-border bg-surface-2 py-3 pl-11 pr-5 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        {loading ? (
          <div className="grid place-items-center py-24 text-muted-foreground">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="grid place-items-center rounded-2xl border border-dashed border-border bg-surface/40 px-4 py-24 text-center">
            <div>
              <Youtube className="mx-auto mb-4 size-10 text-primary" />
              <h2 className="font-display text-xl font-black">{movies.length === 0 ? "No Rwandan movies yet" : "No movies match your search"}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{movies.length === 0 ? "New YouTube films added to this collection will appear here." : "Try another title, company, genre, or part."}</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 pb-12 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filtered.map((movie) => <div key={movie.id} className="flex justify-center"><MovieCard movie={movie} /></div>)}
          </div>
        )}
      </div>
      <AdChannel channel="rwandan" />
    </div>
  );
}
