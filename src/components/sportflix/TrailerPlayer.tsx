import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { findTrailer } from "@/lib/api/trailer.functions";
import { TRAILER_EVENT } from "@/lib/trailer";

type State = { title: string; query: string; videoId: string | null; loading: boolean } | null;

export function TrailerPlayer() {
  const [s, setS] = useState<State>(null);

  useEffect(() => {
    const onOpen = async (e: Event) => {
      const { title, query } = (e as CustomEvent<{ title: string; query: string }>).detail;
      setS({ title, query, videoId: null, loading: true });
      try {
        const r = await findTrailer({ data: { query } });
        setS((p) => (p && p.query === query ? { ...p, videoId: r.videoId, loading: false } : p));
      } catch {
        setS((p) => (p && p.query === query ? { ...p, loading: false } : p));
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setS(null);
    window.addEventListener(TRAILER_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(TRAILER_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!s) return null;
  return (
    <div className="fixed inset-0 z-[200] grid place-items-center bg-black/85 p-4 backdrop-blur-sm" onClick={() => setS(null)}>
      <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="min-w-0 truncate font-display text-lg font-black">
            <span className="text-[#ff3b3b]">Trailer</span> · {s.title}
          </p>
          <button onClick={() => setS(null)} aria-label="Close trailer" className="shrink-0 rounded-full border border-white/20 p-2 hover:border-white">
            <X className="size-4" />
          </button>
        </div>
        <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-black">
          {s.loading ? (
            <div className="grid h-full place-items-center text-sm text-white/70">Finding trailer…</div>
          ) : s.videoId ? (
            <iframe
              className="absolute inset-0 h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${s.videoId}?autoplay=1&rel=0&modestbranding=1`}
              title={`${s.title} trailer`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : (
            <div className="grid h-full place-items-center p-6 text-center text-sm text-white/70">
              No trailer found for this title yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
