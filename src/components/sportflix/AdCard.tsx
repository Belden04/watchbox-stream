import { ExternalLink, Megaphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { adChannelLabel, safeHttpUrl, type AdCampaign } from "@/lib/ads";

const db = supabase as any;

export function AdCard({ ad }: { ad: AdCampaign }) {
  const destination = safeHttpUrl(ad.destination_url);
  const image = ad.image_url ? safeHttpUrl(ad.image_url) : null;
  if (!destination) return null;

  const recordClick = () => {
    void db.from("ad_clicks").insert({ campaign_id: ad.id }).then(({ error }: { error: Error | null }) => {
      if (error) console.error("Could not record ad click", error.message);
    });
  };

  return (
    <a
      href={destination}
      target="_blank"
      rel="sponsored noopener noreferrer"
      onClick={recordClick}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      aria-label={`${ad.title} — sponsored, opens in a new tab`}
    >
      {image ? (
        <div className="aspect-[16/7] overflow-hidden bg-surface-2">
          <img
            src={image}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>
      ) : (
        <div className="grid aspect-[16/7] place-items-center bg-surface-2">
          <Megaphone className="size-10 text-primary" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex items-center justify-between gap-3 text-[10px] font-bold uppercase tracking-widest">
          <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-1 text-primary">Sponsored</span>
          <span className="text-muted-foreground">{adChannelLabel(ad.channel)}</span>
        </div>
        <h3 className="font-display text-xl font-black tracking-tight">{ad.title}</h3>
        {ad.description && <p className="mt-2 flex-1 text-sm text-muted-foreground">{ad.description}</p>}
        <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary">
          View offer <ExternalLink className="size-4" />
        </span>
      </div>
    </a>
  );
}
