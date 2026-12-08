import { describe, expect, it } from "bun:test";
import { groupMovieParts, type Movie } from "./sportflix-data";

function movie(id: string, title: string, partLabel: string | null): Movie {
  return {
    id,
    title,
    poster: "",
    year: 2026,
    genre: "Drama",
    rating: 0,
    duration: "",
    language: "EN",
    country: "",
    director: "",
    description: "",
    downloads: 0,
    is_translated: false,
    is_trending: false,
    part_label: partLabel,
  };
}

describe("movie part grouping", () => {
  it("shows Part A, B and C as one card and starts with Part A", () => {
    const grouped = groupMovieParts([
      movie("c", "Example Movie Part C", "C"),
      movie("b", "Example Movie Part B", "B"),
      movie("a", "Example Movie Part A", "A"),
    ]);
    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.id).toBe("a");
    expect(grouped[0]?.parts?.map((part) => part.part_label)).toEqual(["A", "B", "C"]);
  });

  it("keeps standalone movies and ordinary series episodes as separate cards", () => {
    const grouped = groupMovieParts([
      movie("1", "Standalone", null),
      movie("2", "Episode 1", null),
      movie("3", "Episode 2", null),
    ]);
    expect(grouped.map((item) => item.id)).toEqual(["1", "2", "3"]);
  });

  it("marks the shared card trending when any part is trending", () => {
    const a = movie("a", "Example", "A");
    const b = { ...movie("b", "Example", "B"), is_trending: true };
    expect(groupMovieParts([a, b])[0]?.is_trending).toBe(true);
  });
});
