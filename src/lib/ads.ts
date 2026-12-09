export const AD_CHANNELS = [
  { value: "home", label: "Home page" },
  { value: "movies", label: "Movies page" },
  { value: "rwandan", label: "Rwandan Movies page" },
  { value: "offers", label: "Ads & Offers only" },
] as const;

export type AdChannel = (typeof AD_CHANNELS)[number]["value"];

export type AdCampaign = {
  id: string;
  title: string;
  description: string;
  image_url: string | null;
  destination_url: string;
  channel: AdChannel;
  is_active: boolean;
  created_at: string;
};

export function mapAdCampaign(row: any): AdCampaign {
  const channel = AD_CHANNELS.some((item) => item.value === row.channel)
    ? (row.channel as AdChannel)
    : "offers";

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    image_url: row.image_url ?? null,
    destination_url: row.destination_url,
    channel,
    is_active: !!row.is_active,
    created_at: row.created_at,
  };
}

/** Only ordinary web links can be opened as sponsor destinations or artwork. */
export function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function adChannelLabel(channel: AdChannel): string {
  return AD_CHANNELS.find((item) => item.value === channel)?.label ?? "Ads & Offers";
}
