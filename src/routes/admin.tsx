import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2, Upload, Star, Crown, BarChart3, Download as DownloadIcon, Eye, Pin, PinOff, Link2, WandSparkles, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchYouTubeMovieDetails, autofillMovieDetails } from "@/lib/api/movie-metadata.functions";
import { canonicalYouTubeUrl } from "@/lib/youtube";
const db = supabase as any;
import { useAuth } from "@/lib/auth";
import { resumableUpload } from "@/lib/resumable-upload";
import { captureVideoThumbnail } from "@/lib/video-thumbnail";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Console — WatchBox7" },
      { name: "description", content: "Manage WatchBox7 movie uploads, YouTube imports, series, parts, and comments." },
      { property: "og:title", content: "Admin Console — WatchBox7" },
      { property: "og:description", content: "Manage the WatchBox7 movie library." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminPage,
});

type Movie = {
  id: string;
  title: string;
  poster_url: string;
  thumbnail_url: string | null;
  video_url: string | null;
  youtube_url: string | null;
  part_label: string | null;
  year: number;
  genre: string;
  language: string;
  is_translated: boolean;
  is_trending: boolean;
  director: string;
  translator: string | null;
};

function AdminPage() {
  const { user, isAdmin, loading, refreshRole } = useAuth();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [stats, setStats] = useState({ downloads: 0, views: 0 });

  const load = async () => {
    const [m, d, v] = await Promise.all([
      db.from("movies").select("*").order("created_at", { ascending: false }),
      db.from("downloads").select("id", { count: "exact", head: true }),
      db.from("views").select("id", { count: "exact", head: true }),
    ]);
    setMovies((m.data as Movie[]) ?? []);
    setStats({ downloads: d.count ?? 0, views: v.count ?? 0 });
  };

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);

  if (loading) return <div className="grid min-h-screen place-items-center pt-24">Loading…</div>;

  if (!user) {
    return (
      <div className="grid min-h-screen place-items-center px-4 pt-24">
        <div className="max-w-md space-y-4 rounded-xl border border-border bg-surface p-8 text-center">
          <Crown className="mx-auto size-10 text-primary" />
          <h1 className="font-display text-2xl font-black">Admin access</h1>
          <p className="text-sm text-muted-foreground">You need to sign in to manage WatchBox7.</p>
          <Link to="/login" className="inline-block rounded-md bg-primary px-6 py-2 font-bold text-primary-foreground">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="grid min-h-screen place-items-center px-4 pt-24">
        <div className="max-w-md space-y-4 rounded-xl border border-border bg-surface p-8 text-center">
          <Crown className="mx-auto size-10 text-primary" />
          <h1 className="font-display text-2xl font-black">Admin only</h1>
          <p className="text-sm text-muted-foreground">
            This area is reserved for WatchBox7 administrators.
          </p>
          <Link to="/" className="inline-block rounded-md border border-border px-6 py-2 font-bold hover:border-primary hover:text-primary">
            Back home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24">
      <div className="mx-auto max-w-[1400px] space-y-12 px-4 pb-20 md:px-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-4xl font-black tracking-tighter">Admin Console</h1>
            <p className="text-sm text-muted-foreground">Upload, trend, and curate the WatchBox7 library.</p>
          </div>
          <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-primary">
            <Crown className="-mt-0.5 mr-1 inline size-3" /> Admin
          </span>
        </header>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard icon={<BarChart3 className="size-5" />} label="Movies" value={movies.length} />
          <StatCard icon={<Eye className="size-5" />} label="Total views" value={stats.views} />
          <StatCard icon={<DownloadIcon className="size-5" />} label="Total downloads" value={stats.downloads} />
        </div>

        <UploadMovieForm onDone={load} />
        <MovieList movies={movies} reload={load} />
        <CommentsAdmin movies={movies} />

      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
        {icon} {label}
      </div>
      <p className="mt-2 font-display text-3xl font-black tracking-tighter">{value}</p>
    </div>
  );
}

// Long-lived signed URL (10 years) — buckets are private, so getPublicUrl 404s.
const SIGNED_TTL = 60 * 60 * 24 * 365 * 10;

async function uploadTo(
  bucket: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  // Always use the resumable (TUS) protocol — supports multi-GB files,
  // resumes after disconnects, and never trips the 50 MB single-request cap.
  const path = await resumableUpload(bucket, file, onProgress);
  const { data: s, error: sErr } = await supabase.storage.from(bucket).createSignedUrl(path, SIGNED_TTL);
  if (sErr || !s) throw sErr ?? new Error("Could not create signed URL");
  onProgress?.(100);
  return s.signedUrl;
}

function ProgressBar({ value, label }: { value: number; label: string }) {
  if (value <= 0) return null;
  return (
    <div className="md:col-span-2">
      <div className="mb-1 flex justify-between text-xs text-muted-foreground">
        <span>{label}</span><span>{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full bg-primary transition-[width] duration-150" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function UploadMovieForm({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ label: "", pct: 0 });
  const [poster, setPoster] = useState<File | null>(null);
  const [thumb, setThumb] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [importedPoster, setImportedPoster] = useState("");
  const [metadataBusy, setMetadataBusy] = useState<"youtube" | "title" | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [form, setForm] = useState({
    title: "",
    year: new Date().getFullYear(),
    genre: "Drama",
    language: "EN",
    country: "",
    director: "",
    production_company: "",
    translator: "",
    duration: "",
    rating: 0,
    description: "",
    is_translated: false,
    is_trending: false,
    youtube_url: "",
    part_label: "",
    series_title: "",
    season_number: "" as string | number,
    episode_number: "" as string | number,
  });

  const importYoutube = async () => {
    if (!form.youtube_url.trim()) return toast.error("Paste a YouTube link first.");
    setMetadataBusy("youtube");
    try {
      const details = await fetchYouTubeMovieDetails({ data: { url: form.youtube_url } });
      setForm((current) => ({
        ...current,
        youtube_url: details.youtube_url,
        title: details.title,
        description: details.description,
        production_company: details.production_company,
        year: details.year ?? current.year,
        genre: details.genre,
        duration: details.duration,
      }));
      setImportedPoster(details.poster_url);
      toast.success("YouTube details loaded — review them, then publish.");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setMetadataBusy(null);
    }
  };

  const fillFromTitle = async () => {
    if (form.title.trim().length < 2) return toast.error("Enter a movie title first.");
    setMetadataBusy("title");
    try {
      const details = await autofillMovieDetails({ data: { title: form.title } });
      setForm((current) => ({
        ...current,
        title: details.title,
        description: details.description || current.description,
        year: details.year ?? current.year,
        genre: details.genre || current.genre,
      }));
      if (details.poster_url) setImportedPoster(details.poster_url);
      toast.success("Movie details loaded — check them before publishing.");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setMetadataBusy(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const youtubeUrl = form.youtube_url.trim() ? canonicalYouTubeUrl(form.youtube_url) : null;
    if (form.youtube_url.trim() && !youtubeUrl) return toast.error("Enter a valid YouTube video link.");
    if (video && youtubeUrl) return toast.error("Choose either a video file or a YouTube link, not both.");
    if (!poster && !importedPoster) return toast.error("Add a poster or load artwork from a link/title.");

    setBusy(true);
    try {
      setProgress({ label: video ? "Uploading video and images…" : "Uploading images…", pct: 0 });

      // Start all transfers together. Images no longer delay the large video upload.
      const videoPromise = video
        ? uploadTo("videos", video, (p) => setProgress({ label: "Uploading video and images…", pct: p }))
        : Promise.resolve<string | null>(null);
      const posterPromise = poster
        ? uploadTo("posters", poster, video ? undefined : (p) => setProgress({ label: "Uploading images…", pct: p }))
        : Promise.resolve(importedPoster);
      const thumbnailPromise = (async () => {
        const thumbFile = thumb ?? (video ? await captureVideoThumbnail(video) : null);
        if (thumbFile) return uploadTo("thumbnails", thumbFile);
        return importedPoster || null;
      })();

      const [poster_url, thumbnail_url, video_url] = await Promise.all([
        posterPromise,
        thumbnailPromise,
        videoPromise,
      ]);
      if (!poster_url) throw new Error("A poster image is required.");

      const payload: any = { ...form, poster_url, thumbnail_url, video_url, youtube_url: youtubeUrl };
      if (!form.is_translated) payload.translator = "";
      payload.series_title = form.series_title?.trim() || null;
      payload.part_label = form.part_label?.trim().toUpperCase() || null;
      payload.season_number = form.season_number === "" ? null : Number(form.season_number);
      payload.episode_number = form.episode_number === "" ? null : Number(form.episode_number);
      const { error } = await db.from("movies").insert(payload);
      if (error) throw error;
      toast.success("Movie published");
      setPoster(null);
      setThumb(null);
      setVideo(null);
      setImportedPoster("");
      setForm({ ...form, title: "", description: "", translator: "", youtube_url: "", part_label: "", series_title: "", season_number: "", episode_number: "" });
      setFormKey((key) => key + 1);
      onDone();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
      setProgress({ label: "", pct: 0 });
    }
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <h2 className="mb-4 font-display text-xl font-black">
        <Upload className="-mt-1 mr-2 inline size-5 text-primary" />
        Upload Movie
      </h2>
      <form key={formKey} onSubmit={submit} className="grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 md:col-span-2">
          <label className="mb-2 block text-xs font-black uppercase tracking-widest text-primary">
            <Link2 className="mr-1 inline size-4" /> Import from YouTube
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              placeholder="Paste a YouTube movie link (watch, share, or shorts URL)"
              value={form.youtube_url}
              onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
              className="input flex-1"
            />
            <button
              type="button"
              onClick={importYoutube}
              disabled={metadataBusy !== null}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50"
            >
              {metadataBusy === "youtube" ? <Loader2 className="size-4 animate-spin" /> : <WandSparkles className="size-4" />}
              Fetch details
            </button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Loads the title, description, channel, year, category, duration, and artwork. Visitors watch it here without leaving WatchBox7.
          </p>
        </div>

        <div className="flex gap-2">
          <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input min-w-0 flex-1" />
          <button
            type="button"
            onClick={fillFromTitle}
            disabled={metadataBusy !== null}
            title="Auto-fill movie details from the title"
            aria-label="Auto-fill movie details from the title"
            className="grid w-11 shrink-0 place-items-center rounded-md border border-primary/40 text-primary hover:bg-primary/10 disabled:opacity-50"
          >
            {metadataBusy === "title" ? <Loader2 className="size-4 animate-spin" /> : <WandSparkles className="size-4" />}
          </button>
        </div>
        <input placeholder="Production company (e.g. Warner Bros)" value={form.production_company} onChange={(e) => setForm({ ...form, production_company: e.target.value })} className="input" />
        <input placeholder="Director" value={form.director} onChange={(e) => setForm({ ...form, director: e.target.value })} className="input" />
        <input placeholder="Genre" value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })} className="input" />
        <input placeholder="Language (EN, KIN, EN/KIN...)" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} className="input" />
        <input placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="input" />
        <input placeholder="Duration (e.g. 1h 48m)" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} className="input" />
        <input type="number" placeholder="Year" value={form.year} onChange={(e) => setForm({ ...form, year: +e.target.value })} className="input" />
        <input type="number" step="0.1" placeholder="Rating" value={form.rating} onChange={(e) => setForm({ ...form, rating: +e.target.value })} className="input" />
        <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input md:col-span-2" rows={3} />

        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input type="checkbox" checked={form.is_translated} onChange={(e) => setForm({ ...form, is_translated: e.target.checked, translator: e.target.checked ? form.translator : "" })} />
          Translated (Umusobanuwe)
        </label>
        {form.is_translated && (
          <input
            required
            placeholder="Umusobanuzi (Translator name)"
            value={form.translator}
            onChange={(e) => setForm({ ...form, translator: e.target.value })}
            className="input md:col-span-2 border-primary/50 ring-1 ring-primary/30"
          />
        )}
        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input type="checkbox" checked={form.is_trending} onChange={(e) => setForm({ ...form, is_trending: e.target.checked })} />
          Add to Trending playlist
        </label>

        <div className="rounded-lg border border-dashed border-border p-3 md:col-span-2">
          <p className="mb-2 text-[10px] font-black uppercase tracking-[0.3em] text-primary">
            Series / movie parts (optional)
          </p>
          <div className="grid gap-3 md:grid-cols-4">
            <input
              placeholder="Series title (e.g. Money Heist)"
              value={form.series_title}
              onChange={(e) => setForm({ ...form, series_title: e.target.value })}
              className="input md:col-span-4"
            />
            <input
              type="number"
              min={1}
              placeholder="Season #"
              value={form.season_number}
              onChange={(e) => setForm({ ...form, season_number: e.target.value })}
              className="input"
            />
            <input
              type="number"
              min={1}
              placeholder="Episode #"
              value={form.episode_number}
              onChange={(e) => setForm({ ...form, episode_number: e.target.value })}
              className="input"
            />
            <input
              placeholder="Part (A, B, C…)"
              value={form.part_label}
              onChange={(e) => setForm({ ...form, part_label: e.target.value })}
              maxLength={12}
              className="input"
            />
            <p className="self-center text-[11px] text-muted-foreground">
              Use the same title for Parts A, B, C to show one card. Season and episode arrange series in the player.
            </p>
          </div>
        </div>

        <label className="text-xs text-muted-foreground">
          Poster image (vertical, 2:3) {importedPoster ? "— imported artwork ready" : "*"}
          <input type="file" accept="image/*" onChange={(e) => setPoster(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-foreground" />
          {importedPoster && <span className="mt-1 block break-all text-[10px] text-primary">Artwork loaded automatically; choose a file to replace it.</span>}
        </label>
        <label className="text-xs text-muted-foreground">
          Thumbnail / banner image (16:9) — optional
          <input type="file" accept="image/*" onChange={(e) => setThumb(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-foreground" />
        </label>
        <label className="text-xs text-muted-foreground md:col-span-2">
          Video file (mp4) — from your PC
          <input type="file" accept="video/*" onChange={(e) => setVideo(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-foreground" />
        </label>
        <ProgressBar value={progress.pct} label={progress.label} />
        <button disabled={busy || metadataBusy !== null} className="rounded-md bg-primary py-3 font-bold text-primary-foreground hover:scale-[1.01] disabled:opacity-50 md:col-span-2">
          {busy ? progress.label || "Uploading…" : "Publish movie"}
        </button>
      </form>
    </section>
  );
}

function MovieList({ movies, reload }: { movies: Movie[]; reload: () => void }) {
  const toggleTrending = async (m: Movie) => {
    const { error } = await db.from("movies").update({ is_trending: !m.is_trending }).eq("id", m.id);
    if (error) return toast.error(error.message);
    toast.success(m.is_trending ? "Removed from trending" : "Added to trending");
    reload();
  };
  const del = async (id: string) => {
    if (!confirm("Delete this movie?")) return;
    const { error } = await db.from("movies").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    reload();
  };
  return (
    <section>
      <h2 className="mb-4 font-display text-xl font-black">Movies library ({movies.length})</h2>
      {movies.length === 0 ? (
        <p className="text-sm text-muted-foreground">No movies uploaded yet.</p>
      ) : (
        <div className="grid gap-3">
          {movies.map((m) => (
            <div key={m.id} className="flex items-center gap-4 rounded-lg border border-border bg-surface p-3">
              <img src={m.thumbnail_url || m.poster_url} alt={m.title} className="h-20 w-14 rounded object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{m.title}</p>
                <p className="text-xs text-muted-foreground">
                  {m.year} · {m.genre} · {m.language} · {m.is_translated ? `Umusobanuwe${m.translator ? ` — ${m.translator}` : ""}` : "Non-translated"}
                  {m.part_label && <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-[10px] text-accent-foreground">PART {m.part_label}</span>}
                  {m.youtube_url && <span className="ml-2 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] text-primary">YOUTUBE</span>}
                  {m.is_trending && <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">TRENDING</span>}
                </p>
              </div>
              <button onClick={() => toggleTrending(m)} className="rounded-md border border-border px-3 py-2 text-xs hover:border-primary" title="Toggle trending">
                <Star className={`size-4 ${m.is_trending ? "fill-primary text-primary" : ""}`} />
              </button>
              <button onClick={() => del(m.id)} className="rounded-md border border-destructive/40 px-3 py-2 text-xs text-destructive hover:bg-destructive hover:text-destructive-foreground">
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}


type CommentRow = {
  id: string;
  movie_id: string | null;
  name: string;
  body: string;
  is_pinned: boolean;
  created_at: string;
};

function CommentsAdmin({ movies }: { movies: Movie[] }) {
  const [rows, setRows] = useState<CommentRow[]>([]);
  const [name, setName] = useState("WatchBox7");
  const [body, setBody] = useState("");
  const titles = new Map(movies.map((m) => [m.id, m.title]));

  const load = async () => {
    const { data } = await db
      .from("comments")
      .select("*")
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(300);
    setRows((data as CommentRow[]) ?? []);
  };

  useEffect(() => { void load(); }, []);

  const pinToAll = async (c: CommentRow) => {
    const { error } = await db.from("comments").update({ is_pinned: true, movie_id: null }).eq("id", c.id);
    if (error) return toast.error(error.message);
    toast.success("Pinned to every movie");
    load();
  };

  const unpin = async (c: CommentRow) => {
    const { error } = await db.from("comments").update({ is_pinned: false }).eq("id", c.id);
    if (error) return toast.error(error.message);
    toast.success("Unpinned");
    load();
  };

  const del = async (id: string) => {
    if (!confirm("Delete this comment?")) return;
    const { error } = await db.from("comments").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    load();
  };

  const addPinned = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !body.trim()) return toast.error("Add a name and a message.");
    const { error } = await db.from("comments").insert({ name: name.trim(), body: body.trim(), is_pinned: true, movie_id: null });
    if (error) return toast.error(error.message);
    setBody("");
    toast.success("Pinned message added to all movies");
    load();
  };

  return (
    <section>
      <h2 className="mb-4 font-display text-xl font-black">Comments ({rows.length})</h2>

      <form onSubmit={addPinned} className="mb-6 grid gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 md:grid-cols-[220px_1fr_auto]">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Display name" className="rounded-md border border-border bg-surface px-3 py-2 text-sm" />
        <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Pinned message shown on every movie…" className="rounded-md border border-border bg-surface px-3 py-2 text-sm" />
        <button className="rounded-md bg-primary px-5 py-2 text-sm font-bold text-primary-foreground">Pin to all</button>
      </form>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No comments yet.</p>
      ) : (
        <div className="grid gap-3">
          {rows.map((c) => (
            <div key={c.id} className={`flex items-start gap-4 rounded-lg border p-3 ${c.is_pinned ? "border-primary/50 bg-primary/5" : "border-border bg-surface"}`}>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">
                  {c.name}
                  {c.is_pinned && <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">PINNED — ALL MOVIES</span>}
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{c.body}</p>
                <p className="mt-1 text-xs text-muted-foreground/70">
                  {c.movie_id ? titles.get(c.movie_id) ?? "Movie" : "Global"} · {new Date(c.created_at).toLocaleString()}
                </p>
              </div>
              {c.is_pinned ? (
                <button onClick={() => unpin(c)} className="rounded-md border border-border px-3 py-2 text-xs hover:border-primary" title="Unpin">
                  <PinOff className="size-4" />
                </button>
              ) : (
                <button onClick={() => pinToAll(c)} className="rounded-md border border-border px-3 py-2 text-xs hover:border-primary" title="Pin to all movies">
                  <Pin className="size-4" />
                </button>
              )}
              <button onClick={() => del(c.id)} className="rounded-md border border-destructive/40 px-3 py-2 text-xs text-destructive hover:bg-destructive hover:text-destructive-foreground">
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
