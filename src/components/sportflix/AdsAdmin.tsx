import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ExternalLink, Megaphone, MousePointerClick, Pause, Play, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AD_CHANNELS, adChannelLabel, mapAdCampaign, safeHttpUrl, type AdCampaign, type AdChannel } from "@/lib/ads";

const db = supabase as any;

type AdminAd = AdCampaign & { clicks: number };

const EMPTY_FORM = {
  title: "",
  description: "",
  image_url: "",
  destination_url: "",
  channel: "offers" as AdChannel,
};

export function AdsAdmin() {
  const [ads, setAds] = useState<AdminAd[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data, error } = await db
      .from("ad_campaigns")
      .select("*, ad_clicks(count)")
      .order("created_at", { ascending: false });
    if (error) return toast.error(error.message);
    setAds((data ?? []).map((row: any) => ({
      ...mapAdCampaign(row),
      clicks: Number(row.ad_clicks?.[0]?.count ?? 0),
    })));
  };

  useEffect(() => { void load(); }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const destinationUrl = safeHttpUrl(form.destination_url);
    const imageUrl = form.image_url.trim() ? safeHttpUrl(form.image_url) : null;
    if (!form.title.trim()) return toast.error("Add an ad title.");
    if (!destinationUrl) return toast.error("Add a valid http:// or https:// sponsor link.");
    if (form.image_url.trim() && !imageUrl) return toast.error("The artwork must be an http:// or https:// image link.");

    setBusy(true);
    const { error } = await db.from("ad_campaigns").insert({
      title: form.title.trim(),
      description: form.description.trim(),
      image_url: imageUrl,
      destination_url: destinationUrl,
      channel: form.channel,
      is_active: true,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    setForm(EMPTY_FORM);
    toast.success("Ad published");
    await load();
  };

  const toggle = async (ad: AdminAd) => {
    const { error } = await db.from("ad_campaigns").update({ is_active: !ad.is_active }).eq("id", ad.id);
    if (error) return toast.error(error.message);
    toast.success(ad.is_active ? "Ad paused" : "Ad activated");
    await load();
  };

  const remove = async (ad: AdminAd) => {
    if (!confirm(`Delete “${ad.title}” and its click history?`)) return;
    const { error } = await db.from("ad_campaigns").delete().eq("id", ad.id);
    if (error) return toast.error(error.message);
    toast.success("Ad deleted");
    await load();
  };

  return (
    <section id="ads" className="rounded-xl border border-border bg-surface p-6">
      <div className="mb-5">
        <h2 className="font-display text-xl font-black">
          <Megaphone className="-mt-1 mr-2 inline size-5 text-primary" /> Ad channels
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Create sponsor ads, choose where they appear, and count every click.</p>
      </div>

      <form onSubmit={submit} className="mb-6 grid gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4 md:grid-cols-2">
        <input required placeholder="Ad or sponsor title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" />
        <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value as AdChannel })} className="input" aria-label="Ad channel">
          {AD_CHANNELS.map((channel) => <option key={channel.value} value={channel.value}>{channel.label}</option>)}
        </select>
        <input required type="url" placeholder="Sponsor website link (https://…)" value={form.destination_url} onChange={(e) => setForm({ ...form, destination_url: e.target.value })} className="input md:col-span-2" />
        <input type="url" placeholder="Artwork image link (optional, https://…)" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="input md:col-span-2" />
        <textarea placeholder="Short ad message" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input md:col-span-2" rows={2} />
        <button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50 md:col-span-2">
          <Plus className="size-4" /> {busy ? "Publishing…" : "Publish ad"}
        </button>
      </form>

      {ads.length === 0 ? (
        <p className="text-sm text-muted-foreground">No ads yet. Add your first sponsor above.</p>
      ) : (
        <div className="grid gap-3">
          {ads.map((ad) => (
            <article key={ad.id} className="flex flex-col gap-4 rounded-lg border border-border bg-surface-2/50 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold">{ad.title}</h3>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${ad.is_active ? "bg-accent/15 text-accent" : "bg-muted text-muted-foreground"}`}>
                    {ad.is_active ? "Active" : "Paused"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{adChannelLabel(ad.channel)}</p>
                <a href={safeHttpUrl(ad.destination_url) ?? undefined} target="_blank" rel="sponsored noopener noreferrer" className="mt-2 inline-flex max-w-full items-center gap-1 truncate text-xs text-primary">
                  <ExternalLink className="size-3 shrink-0" /> <span className="truncate">{ad.destination_url}</span>
                </a>
              </div>
              <div className="flex items-center gap-2 text-sm font-bold"><MousePointerClick className="size-4 text-primary" /> {ad.clicks} clicks</div>
              <div className="flex gap-2">
                <button type="button" onClick={() => toggle(ad)} className="grid size-9 place-items-center rounded-md border border-border hover:border-primary" aria-label={ad.is_active ? `Pause ${ad.title}` : `Activate ${ad.title}`}>
                  {ad.is_active ? <Pause className="size-4" /> : <Play className="size-4" />}
                </button>
                <button type="button" onClick={() => remove(ad)} className="grid size-9 place-items-center rounded-md border border-destructive/40 text-destructive hover:bg-destructive hover:text-destructive-foreground" aria-label={`Delete ${ad.title}`}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
