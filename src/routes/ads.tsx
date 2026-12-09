import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Megaphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AD_CHANNELS, adChannelLabel, mapAdCampaign, type AdCampaign, type AdChannel } from "@/lib/ads";
import { AdCard } from "@/components/sportflix/AdCard";

const db = supabase as any;

export const Route = createFileRoute("/ads")({
  head: () => ({
    meta: [
      { title: "Ads & Offers — WatchBox7" },
      { name: "description", content: "See current sponsor messages, promotions, and offers from WatchBox7 advertising partners." },
      { property: "og:title", content: "Ads & Offers — WatchBox7" },
      { property: "og:description", content: "Explore current offers from WatchBox7 sponsors and advertising partners." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdsPage,
});

function AdsPage() {
  const [ads, setAds] = useState<AdCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [channel, setChannel] = useState<"all" | AdChannel>("all");

  useEffect(() => {
    db.from("ad_campaigns")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .then(({ data }: { data: any[] | null }) => {
        setAds((data ?? []).map(mapAdCampaign));
        setLoading(false);
      });
  }, []);

  const filtered = useMemo(() => channel === "all" ? ads : ads.filter((ad) => ad.channel === channel), [ads, channel]);
  const availableChannels = AD_CHANNELS.filter((item) => ads.some((ad) => ad.channel === item.value));

  return (
    <div className="pt-24">
      <div className="mx-auto max-w-[1400px] px-4 pb-20 md:px-8">
        <header className="mb-8 max-w-3xl">
          <p className="mb-3 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-primary"><Megaphone className="size-4" /> Sponsored</p>
          <h1 className="font-display text-5xl font-black tracking-tighter md:text-6xl">Ads &amp; Offers</h1>
          <p className="mt-3 text-muted-foreground">Choose an offer to open the sponsor’s website in a new tab. Every card below is advertising.</p>
        </header>

        {availableChannels.length > 0 && (
          <div className="scrollbar-hide mb-8 flex gap-2 overflow-x-auto border-b border-border pb-3">
            <button onClick={() => setChannel("all")} className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold ${channel === "all" ? "bg-primary text-primary-foreground" : "bg-surface-2 text-muted-foreground"}`}>All ads ({ads.length})</button>
            {availableChannels.map((item) => (
              <button key={item.value} onClick={() => setChannel(item.value)} className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold ${channel === item.value ? "bg-primary text-primary-foreground" : "bg-surface-2 text-muted-foreground"}`}>
                {adChannelLabel(item.value)}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="grid place-items-center py-24 text-muted-foreground">Loading offers…</div>
        ) : filtered.length === 0 ? (
          <div className="grid place-items-center rounded-2xl border border-dashed border-border bg-surface/40 px-4 py-24 text-center">
            <div className="max-w-md">
              <Megaphone className="mx-auto mb-4 size-10 text-primary" />
              <h2 className="font-display text-2xl font-black">No ads in this channel yet</h2>
              <p className="mt-2 text-sm text-muted-foreground">New sponsor offers will appear here when they are published.</p>
              <Link to="/contact" className="mt-6 inline-block rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">Advertise with WatchBox7</Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((ad) => <AdCard key={ad.id} ad={ad} />)}
          </div>
        )}
      </div>
    </div>
  );
}
