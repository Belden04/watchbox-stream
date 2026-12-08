import { describe, expect, it } from "bun:test";
import { canonicalYouTubeUrl, extractYouTubeId, formatVideoDuration, youTubeEmbedUrl } from "./youtube";

describe("YouTube links", () => {
  it("accepts watch, share, shorts and embed links", () => {
    const id = "dQw4w9WgXcQ";
    expect(extractYouTubeId(`https://www.youtube.com/watch?v=${id}`)).toBe(id);
    expect(extractYouTubeId(`https://youtu.be/${id}?t=30`)).toBe(id);
    expect(extractYouTubeId(`https://www.youtube.com/shorts/${id}`)).toBe(id);
    expect(extractYouTubeId(`https://www.youtube-nocookie.com/embed/${id}`)).toBe(id);
  });

  it("rejects non-YouTube hosts and malformed IDs", () => {
    expect(extractYouTubeId("https://example.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(extractYouTubeId("https://youtube.com/watch?v=short")).toBeNull();
  });

  it("builds a canonical link and privacy-enhanced in-site player", () => {
    const id = "dQw4w9WgXcQ";
    expect(canonicalYouTubeUrl(id)).toBe(`https://www.youtube.com/watch?v=${id}`);
    expect(youTubeEmbedUrl(id)).toContain(`https://www.youtube-nocookie.com/embed/${id}?`);
  });

  it("formats imported durations", () => {
    expect(formatVideoDuration(125)).toBe("2 min");
    expect(formatVideoDuration(3725)).toBe("1h 02m");
  });
});
