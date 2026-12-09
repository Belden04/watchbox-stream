import { canonicalYouTubeUrl } from "./youtube";

export function validateMovieSource({
  youtubeUrl,
  hasVideoFile,
  isRwandan,
}: {
  youtubeUrl: string;
  hasVideoFile: boolean;
  isRwandan: boolean;
}): string | null {
  const trimmed = youtubeUrl.trim();
  const canonical = trimmed ? canonicalYouTubeUrl(trimmed) : null;

  if (trimmed && !canonical) return "Enter a valid YouTube video link.";
  if (hasVideoFile && canonical) return "Choose either a video file or a YouTube link, not both.";
  if (isRwandan && !canonical) return "Rwandan movies must be added with a YouTube link.";
  if (isRwandan && hasVideoFile) return "Rwandan movies use YouTube links instead of video file uploads.";

  return null;
}
