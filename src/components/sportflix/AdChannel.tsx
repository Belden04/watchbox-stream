import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { mapAdCampaign, type AdCampaign, type AdChannel as AdChannelName } from "@/lib/ads";
import { AdCard } from "./AdCard";

const db = supabase as any;

export function AdChannel({ channel }: { channel: AdChannelName }) {
  const [ads, setAds] = useState<AdCampaign[]>([]);

  useEffect(() => {
    db.from("ad_campaigns")
      .select("*")
      .eq("channel", channel)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(3)
      .then(({ data }: { data: any[] | null }) => {
        setAds((data ?? []).map(mapAdCampaign));
      });
  }, [channel]);

  if (ads.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1600px] px-4 py-8 md:px-8" aria-label="Sponsored offers">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">Advertising</p>
          <h2 className="mt-1 font-display text-2xl font-black tracking-tight">Offers for you</h2>
        </div>
        <Link to="/ads" className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary">
          All offers <ChevronRight className="size-3" />
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ads.map((ad) => <AdCard key={ad.id} ad={ad} />)}
      </div>
    </section>
  );
}
