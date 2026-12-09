import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Hero } from "@/components/sportflix/Hero";
import { Rail } from "@/components/sportflix/Rail";
import { MovieCard } from "@/components/sportflix/MovieCard";
import { groupMovieParts, mapMovieRow, type Movie } from "@/lib/sportflix-data";
import { supabase } from "@/integrations/supabase/client";

const db = supabase as any;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WatchBox7 | Translated & Non-Translated Movies and Series" },
      { name: "description", content: "Watch translated and non-translated movies, full series, and multi-part films on WatchBox7." },
      { property: "og:title", content: "WatchBox7 | Movies and Series" },
      { property: "og:description", content: "The home of translated and non-translated movies, full series, and multi-part films." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const [movies, setMovies] = useState<Movie[]>([]);

  useEffect(() => {
    db.from("movies")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }: { data: any[] | null }) => {
        setMovies(groupMovieParts((data ?? []).map(mapMovieRow)));
      });
  }, []);

  const hero = movies.slice(0, Math.max(3, Math.min(movies.length, 5)));
  const trending = movies.filter((m) => (m as any).is_trending) ?? [];
  const newUploads = movies.slice(0, 12);

  return (
    <>
      <Hero movies={hero} />

      {trending.length > 0 && (
        <Rail title="Trending Now" accent="primary" viewAllHref="/movies">
          {trending.map((m) => (
            <MovieCard key={m.id} movie={m} />
          ))}
        </Rail>
      )}

      <Rail title="New Uploads" accent="primary" viewAllHref="/movies">
        {newUploads.length === 0 ? (
          <p className="px-4 text-sm text-muted-foreground">No movies yet — the admin will upload soon.</p>
        ) : (
          newUploads.map((m) => <MovieCard key={m.id} movie={m} />)
        )}
      </Rail>

    </>
  );
}
