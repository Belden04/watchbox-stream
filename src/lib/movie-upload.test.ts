import { describe, expect, it } from "bun:test";
import { validateMovieSource } from "./movie-upload";

const YOUTUBE = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

describe("movie source rules", () => {
  it("requires a YouTube link for every Rwandan movie", () => {
    expect(validateMovieSource({ youtubeUrl: "", hasVideoFile: false, isRwandan: true })).toBe("Rwandan movies must be added with a YouTube link.");
    expect(validateMovieSource({ youtubeUrl: YOUTUBE, hasVideoFile: false, isRwandan: true })).toBeNull();
  });

  it("does not allow a Rwandan movie to use an uploaded video file", () => {
    expect(validateMovieSource({ youtubeUrl: "", hasVideoFile: true, isRwandan: true })).not.toBeNull();
  });

  it("keeps YouTube links optional for ordinary movies", () => {
    expect(validateMovieSource({ youtubeUrl: "", hasVideoFile: true, isRwandan: false })).toBeNull();
  });
});
